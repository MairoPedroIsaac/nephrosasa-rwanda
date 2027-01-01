"""
Login sessions.

Tokens live in HttpOnly cookies, so scripts on the page cannot read them. The
website reaches this API through its own address (/api), which keeps the cookies
first-party. Every request that changes something must also carry the
X-NephroSasa-Client header. Another website cannot add that header without a
CORS preflight, which is refused, so it cannot act on a logged-in user's behalf.
"""
from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework import exceptions, views
from rest_framework.permissions import SAFE_METHODS
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.utils import get_md5_hash_password

from .authentication import ACCESS_COOKIE

REFRESH_COOKIE = 'ns_refresh'
ACCESS_PATH = '/api/'
REFRESH_PATH = '/api/auth/'


class ApiView(views.APIView):
    """Base for every endpoint: changes are accepted only from our own website."""

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if request.method not in SAFE_METHODS and not request.headers.get('X-NephroSasa-Client'):
            raise exceptions.PermissionDenied('This request did not come from the NephroSasa website.')

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        # Health data must never be kept by a browser or a server in between
        response['Cache-Control'] = 'no-store, private'
        return response


def start_session(response, user):
    """Log the user in on this device."""
    refresh = RefreshToken.for_user(user)
    options = {'httponly': True, 'secure': settings.SESSION_COOKIE_SECURE, 'samesite': 'Lax'}
    response.set_cookie(
        ACCESS_COOKIE, str(refresh.access_token), path=ACCESS_PATH,
        max_age=int(api_settings.ACCESS_TOKEN_LIFETIME.total_seconds()), **options,
    )
    response.set_cookie(
        REFRESH_COOKIE, str(refresh), path=REFRESH_PATH,
        max_age=int(api_settings.REFRESH_TOKEN_LIFETIME.total_seconds()), **options,
    )
    return response


def clear_session(response):
    response.delete_cookie(ACCESS_COOKIE, path=ACCESS_PATH, samesite='Lax')
    response.delete_cookie(REFRESH_COOKIE, path=REFRESH_PATH, samesite='Lax')
    return response


def end_session(request):
    """Cancel the refresh token of this device."""
    try:
        RefreshToken(request.COOKIES.get(REFRESH_COOKIE, '')).blacklist()
    except TokenError:
        pass


def end_all_sessions(user):
    """Cancel every session of this user, on every device."""
    for token in OutstandingToken.objects.filter(user=user, blacklistedtoken__isnull=True):
        BlacklistedToken.objects.get_or_create(token=token)


def renew_session(request):
    """Swap a valid refresh token for a new one. Returns its user, or None."""
    try:
        token = RefreshToken(request.COOKIES.get(REFRESH_COOKIE, ''))
        user = get_user_model().objects.get(pk=token[api_settings.USER_ID_CLAIM], is_active=True)
        # A password change, in the app or in admin, ends older sessions
        if token.get(api_settings.REVOKE_TOKEN_CLAIM) != get_md5_hash_password(user.password):
            return None
        token.blacklist()
    except (TokenError, KeyError, get_user_model().DoesNotExist):
        return None
    return user
