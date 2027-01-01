from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed

ACCESS_COOKIE = 'ns_access'


class CookieJWTAuthentication(JWTAuthentication):
    """Reads the login from the HttpOnly cookie set in sessions.py."""

    def authenticate(self, request):
        raw_token = request.COOKIES.get(ACCESS_COOKIE)
        if not raw_token:
            return None
        try:
            token = self.get_validated_token(raw_token)
            return self.get_user(token), token
        except AuthenticationFailed:
            # An old cookie must not block public endpoints such as login.
            # Everything else still answers 401, because nobody is logged in.
            return None
