from rest_framework.permissions import BasePermission


class IsVerifiedDoctor(BasePermission):
    """Allows only doctors whose RMDC number has been verified by an admin."""
    message = 'Your doctor account is waiting for verification. Patient records and bookings open once it is approved.'

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or user.role != 'doctor':
            return False
        profile = getattr(user, 'doctor_profile', None)
        return profile is not None and profile.is_verified


class IsPatient(BasePermission):
    message = 'Only patients can use this page.'

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and user.role == 'patient' and hasattr(user, 'patient_profile'))
