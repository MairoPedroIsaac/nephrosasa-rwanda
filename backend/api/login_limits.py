"""Temporary lock after repeated wrong passwords. Covers the app and Django admin."""
import hashlib
from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from .models import LoginAttempt

MAX_FAILURES = 8
LOCK_TIME = timedelta(minutes=15)


def _key(user, identifier):
    # Hashed, so the table never lists the addresses people typed
    value = f'user:{user.pk}' if user else f'unknown:{identifier.strip().lower()}'
    return hashlib.sha256(value.encode()).hexdigest()


def is_locked(user, identifier):
    return LoginAttempt.objects.filter(key=_key(user, identifier), locked_until__gt=timezone.now()).exists()


def record_failure(user, identifier):
    now = timezone.now()
    LoginAttempt.objects.filter(last_failure__lt=now - timedelta(days=1)).delete()
    with transaction.atomic():
        attempt, _ = LoginAttempt.objects.select_for_update().get_or_create(
            key=_key(user, identifier), defaults={'last_failure': now},
        )
        if now - attempt.last_failure > LOCK_TIME:
            attempt.failures = 0
        attempt.failures += 1
        attempt.last_failure = now
        if attempt.failures >= MAX_FAILURES:
            attempt.locked_until = now + LOCK_TIME
            attempt.failures = 0
        attempt.save()


def clear_failures(user):
    LoginAttempt.objects.filter(key=_key(user, '')).delete()
