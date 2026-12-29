from django.core.exceptions import ValidationError

from .exposed_password import is_exposed_password


class NotExposedPasswordValidator:
    """Refuses the default password that was once published with the code."""

    def validate(self, password, user=None):
        if is_exposed_password(password):
            raise ValidationError('This password is not safe to use. Please choose another one.')

    def get_help_text(self):
        return 'Your password cannot be one that has been made public.'
