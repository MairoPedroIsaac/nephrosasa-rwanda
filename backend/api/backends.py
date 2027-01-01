from django.contrib.auth import get_user_model
from django.contrib.auth.backends import ModelBackend
from django.core.exceptions import PermissionDenied

from . import login_limits
from .exposed_password import still_uses_exposed_password


def find_user(identifier):
    """Find one account by email or username, ignoring upper and lower case."""
    identifier = (identifier or '').strip()
    if not identifier:
        return None
    users = get_user_model().objects
    field = 'email' if '@' in identifier else 'username'
    # An exact match wins, in case older accounts differ only by letter case
    return (
        users.filter(**{field: identifier}).first()
        or users.filter(**{f'{field}__iexact': identifier}).order_by('pk').first()
        or users.filter(username__iexact=identifier).order_by('pk').first()
    )


class EmailOrUsernameModelBackend(ModelBackend):
    def authenticate(self, request, username=None, password=None, **kwargs):
        username = username or kwargs.get(get_user_model().USERNAME_FIELD)
        if not username or password is None:
            return None
        user = find_user(username)
        if login_limits.is_locked(user, username):
            raise PermissionDenied
        if user is None:
            # Take as long as a real check, so timing does not reveal who has an account
            get_user_model()().set_password(password)
        elif user.check_password(password) and self.user_can_authenticate(user):
            if still_uses_exposed_password(user, password):
                return None
            login_limits.clear_failures(user)
            return user
        login_limits.record_failure(user, username)
        return None
