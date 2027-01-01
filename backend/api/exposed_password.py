"""
From 9 to 18 June 2026 the patient registration page gave every new account the
same password. It is still in the public Git history, so it must never work.
Only its hash is kept here. Accounts from those days cannot log in with it and are
asked to choose a new password by email.
"""
from datetime import date

from django.contrib.auth.hashers import check_password
from django.utils import timezone

EXPOSED_PASSWORD_HASH = 'pbkdf2_sha256$1000000$XLNPLrhjrFDxn2IuHpqHM7$tcQtAKZ8uvkr1A8zLM1zV42+9RGXUTdXV+PWYd0Yh4k='
CREATED_FROM = date(2026, 6, 9)
CREATED_TO = date(2026, 6, 18)


def is_exposed_password(password):
    return check_password(password, EXPOSED_PASSWORD_HASH)


def still_uses_exposed_password(user, correct_password):
    """correct_password must already have been checked. Other accounts skip the slow comparison."""
    joined = timezone.localdate(user.date_joined)
    return CREATED_FROM <= joined <= CREATED_TO and is_exposed_password(correct_password)
