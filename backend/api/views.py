import secrets

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.http import HttpResponse
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from . import login_limits, risk
from .backends import find_user
from .exposed_password import is_exposed_password
from .mail import send_email
from .models import (
    AccessLog, AccountDeletionRequest, Consultation, DoctorPatient, DoctorProfile, HealthRecordShare, PatientProfile,
    PolicyConsent, ProfilePhoto, VitalLog,
)
from .permissions import IsPatient, IsVerifiedDoctor
from .photos import PhotoError, clean_photo
from .serializers import (
    BookingSerializer, ConsultationUpdateSerializer, ProfileUpdateSerializer, RegisterDoctorSerializer,
    RegisterPatientSerializer, UserSerializer, VitalLogSerializer,
)
from .sessions import ApiView, clear_session, end_all_sessions, end_session, renew_session, start_session
from .throttles import ResetEmailThrottle

User = get_user_model()


def sharing_paused_response():
    return Response(
        {'error': 'Record sharing is paused while we make it safer.', 'code': 'sharing_paused'},
        status=status.HTTP_503_SERVICE_UNAVAILABLE,
    )


# ---------------------------------------------------------------------------
# Accounts and sessions
# ---------------------------------------------------------------------------
def make_username(email):
    base = ''.join(c for c in email.split('@')[0].lower() if c.isalnum() or c in '._-')[:100] or 'user'
    username, counter = base, 1
    while User.objects.filter(username__iexact=username).exists():
        username = f'{base}{counter}'
        counter += 1
    return username


def send_verification(user):
    """
    Email a link that confirms the address. The email repeats nothing the person typed,
    so nobody can use registration to send their own message to a stranger.
    """
    token = signing.dumps({'user': user.pk, 'email': user.email}, salt='verify-email')
    link = f'{settings.FRONTEND_URL}/en/verify-email?token={token}'
    if settings.DEBUG and not settings.SENDGRID_API_KEY:
        print(f'\n[Confirm email] Local link:\n{link}\n')
    send_email(user.email, 'Confirm your email - NephroSasa Rwanda', 'Welcome to NephroSasa Rwanda', [
        'An account was created with this email address. Please confirm that it is yours. The link expires in 3 days.',
        'If you did not create this account, you can ignore this email.',
    ], ('Confirm my email', link))


class RegisterView(ApiView):
    """Shared steps of patient and doctor registration. The server alone decides the role."""
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'register'
    serializer_class = None
    role = None

    def create_profile(self, user, data):
        raise NotImplementedError

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            with transaction.atomic():
                user = User.objects.create_user(
                    username=make_username(data['email']), email=data['email'], password=data['password'],
                    first_name=data['first_name'], last_name=data['last_name'], phone_number=data.get('phone_number', ''),
                    role=self.role, user_type=self.role.upper(),
                )
                self.create_profile(user, data)
                PolicyConsent.objects.create(user=user, policy_version=settings.PRIVACY_POLICY_VERSION)
        except IntegrityError:
            # Someone registered the same details a moment earlier
            return Response({'error': 'An account with these details already exists.'}, status=status.HTTP_400_BAD_REQUEST)
        send_verification(user)
        return start_session(Response({'user': UserSerializer(user).data}, status=status.HTTP_201_CREATED), user)


class RegisterPatientView(RegisterView):
    serializer_class = RegisterPatientSerializer
    role = 'patient'

    def create_profile(self, user, data):
        PatientProfile.objects.create(
            user=user, date_of_birth=data['date_of_birth'],
            emergency_contact_name=data['emergency_contact_name'], emergency_contact_phone=data['emergency_contact_phone'],
        )


class RegisterDoctorView(RegisterView):
    serializer_class = RegisterDoctorSerializer
    role = 'doctor'

    def create_profile(self, user, data):
        DoctorProfile.objects.create(
            user=user, full_name=user.get_full_name(), rmdc_number=data['rmdc_number'],
            specialty=data['specialty'], phone_number=data.get('phone_number', ''),
        )


class LoginView(ApiView):
    """Logs in with an email or username and a password."""
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        identifier = str(request.data.get('email') or request.data.get('username') or '')
        password = str(request.data.get('password') or '')
        if not identifier or not password:
            return Response({'error': 'Enter your email and password.'}, status=status.HTTP_400_BAD_REQUEST)

        user = authenticate(request, username=identifier, password=password)
        if user is None:
            if login_limits.is_locked(find_user(identifier), identifier):
                return Response(
                    {'error': 'Too many wrong passwords. Wait 15 minutes, or reset your password.'},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )
            if is_exposed_password(password):
                return Response(
                    {'error': 'This password no longer works because it is not safe. Use "Forgot password" to choose a new one.'},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            return Response({'error': 'Wrong email or password.'}, status=status.HTTP_401_UNAUTHORIZED)

        is_first_login = user.last_login is None
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])
        return start_session(Response({'user': UserSerializer(user).data, 'is_first_login': is_first_login}), user)


class RefreshView(ApiView):
    """Swaps the refresh cookie for a new pair of cookies."""
    permission_classes = [AllowAny]

    def post(self, request):
        user = renew_session(request)
        if user is None:
            return clear_session(Response({'error': 'Please log in again.'}, status=status.HTTP_401_UNAUTHORIZED))
        return start_session(Response({'user': UserSerializer(user).data}), user)


class LogoutView(ApiView):
    """Cancels this device's session, so a copied token stops working too."""
    permission_classes = [AllowAny]

    def post(self, request):
        end_session(request)
        return clear_session(Response({'message': 'Logged out.'}))


class SendVerificationView(ApiView):
    """Sends the confirmation email again."""
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'verify_email'

    def post(self, request):
        if request.user.email_verified_at is None:
            send_verification(request.user)
        return Response({'message': 'We sent you a new link.'})


class VerifyEmailView(ApiView):
    """Confirms an email address using the link from the email."""
    permission_classes = [AllowAny]

    def post(self, request):
        try:
            data = signing.loads(str(request.data.get('token') or ''), salt='verify-email', max_age=3 * 24 * 60 * 60)
        except signing.BadSignature:
            data = {}
        # The address is checked too, in case it changed after the link was sent
        user = User.objects.filter(pk=data.get('user'), email=data.get('email'), is_active=True).first()
        if user is None:
            return Response({'error': 'This link is invalid or has expired. Log in to get a new one.'}, status=status.HTTP_400_BAD_REQUEST)
        if user.email_verified_at is None:
            user.email_verified_at = timezone.now()
            user.save(update_fields=['email_verified_at'])
        return Response({'message': 'Your email is confirmed.'})


class AccountDeletionView(ApiView):
    """Asks for the account to be deleted, or takes that request back."""
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        if not request.user.check_password(str(request.data.get('password') or '')):
            return Response({'error': 'Incorrect current password'}, status=status.HTTP_400_BAD_REQUEST)
        _, created = AccountDeletionRequest.objects.get_or_create(user=request.user)
        if created:
            send_email(settings.EMAIL_FROM_ADDRESS, 'Account deletion requested', 'Account deletion requested', [
                'Someone asked for their NephroSasa Rwanda account to be deleted. Open "Account deletion requests" in admin.',
            ])
        return Response({'user': UserSerializer(request.user).data})

    def delete(self, request):
        AccountDeletionRequest.objects.filter(user=request.user).delete()
        return Response({'user': UserSerializer(request.user).data})


class ProfilePhotoView(ApiView):
    """The user's own photo. Nobody else can load it."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        photo = ProfilePhoto.objects.filter(user=request.user).first()
        if photo is None:
            return Response({'error': 'No photo'}, status=status.HTTP_404_NOT_FOUND)
        return HttpResponse(bytes(photo.image), content_type='image/jpeg')

    def put(self, request):
        try:
            image = clean_photo(request.FILES.get('photo'))
        except PhotoError as error:
            return Response({'error': str(error)}, status=status.HTTP_400_BAD_REQUEST)
        ProfilePhoto.objects.update_or_create(user=request.user, defaults={'image': image})
        return Response({'user': UserSerializer(request.user).data})

    def delete(self, request):
        ProfilePhoto.objects.filter(user=request.user).delete()
        return Response({'user': UserSerializer(request.user).data})


class ProfileUpdateView(ApiView):
    """Updates the user's own name and phone number."""
    permission_classes = [IsAuthenticated]

    def put(self, request):
        serializer = ProfileUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        for field, value in serializer.validated_data.items():
            setattr(user, field, value)
        user.save()
        if user.role == 'doctor':
            DoctorProfile.objects.filter(user=user).update(full_name=user.get_full_name())
        return Response({'message': 'Profile updated successfully', 'user': UserSerializer(user).data})


class ChangePasswordView(ApiView):
    """Changes the password and logs out every other device."""
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        user = request.user
        current = str(request.data.get('current_password') or '')
        new = str(request.data.get('new_password') or '')
        if not current or not new:
            return Response({'error': 'All fields are required'}, status=status.HTTP_400_BAD_REQUEST)
        if not user.check_password(current):
            return Response({'error': 'Incorrect current password'}, status=status.HTTP_400_BAD_REQUEST)
        if new != request.data.get('confirm_new_password'):
            return Response({'error': 'New passwords do not match'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_password(new, user)
        except ValidationError as error:
            return Response({'error': ' '.join(error.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new)
        user.save(update_fields=['password'])
        end_all_sessions(user)
        return start_session(Response({'message': 'Password updated. Other devices have been logged out.'}), user)


def send_password_reset(user):
    """Email a link that sets a new password. It works once, for up to 3 days."""
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    link = f'{settings.FRONTEND_URL}/en/reset-password?uid={uid}&token={default_token_generator.make_token(user)}'
    if settings.DEBUG and not settings.SENDGRID_API_KEY:
        # Local work only. DEBUG can never be on for the live server.
        print(f'\n[Password reset] Local link:\n{link}\n')
    send_email(user.email, 'Reset your NephroSasa Rwanda password', 'Choose a new password', [
        'Use the button below to choose a new password. The link works once and expires in 3 days.',
        'If you did not ask for this, you can ignore this email.',
    ], ('Choose a new password', link))


class PasswordResetRequestView(ApiView):
    """Always answers the same way, so nobody can find out which emails are registered."""
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle, ResetEmailThrottle]
    throttle_scope = 'password_reset'

    def post(self, request):
        email = str(request.data.get('email') or '').strip()
        if '@' not in email:
            return Response({'error': 'Please enter a valid email address.'}, status=status.HTTP_400_BAD_REQUEST)
        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            send_password_reset(user)
        return Response({'message': 'If an account exists for this email, a reset link has been sent.'})


class PasswordResetConfirmView(ApiView):
    """Sets a new password using the uid and token from the reset link."""
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'password_reset'

    def post(self, request):
        new = str(request.data.get('new_password') or '')
        if not new or new != request.data.get('confirm_password'):
            return Response({'error': 'Passwords do not match.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(str(request.data.get('uid') or ''))), is_active=True)
        except (User.DoesNotExist, ValueError, TypeError, OverflowError):
            user = None
        if user is None or not default_token_generator.check_token(user, str(request.data.get('token') or '')):
            return Response({'error': 'This reset link is invalid or has expired. Please request a new one.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_password(new, user)
        except ValidationError as error:
            return Response({'error': ' '.join(error.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new)
        # Opening the link from the email also proves the address is theirs
        user.email_verified_at = user.email_verified_at or timezone.now()
        user.save(update_fields=['password', 'email_verified_at'])
        end_all_sessions(user)
        login_limits.clear_failures(user)
        return Response({'message': 'Your password has been reset. You can now log in.'})


# ---------------------------------------------------------------------------
# Readings
# ---------------------------------------------------------------------------
class LogVitalsView(ApiView):
    """Saves a patient's reading. The risk score is saved with it but not shown to anyone."""
    permission_classes = [IsAuthenticated, IsPatient]

    def post(self, request):
        serializer = VitalLogSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        # Score first and save once, so a scoring error cannot leave half a record behind
        log = VitalLog(patient=request.user.patient_profile, **serializer.validated_data)
        log.ai_risk_score, log.confidence_percentage = risk.score(log)
        log.save()
        if request.user.email_verified_at:
            send_email(request.user.email, 'Reading saved - NephroSasa Rwanda', 'Reading saved', [
                'A new reading was added to your NephroSasa Rwanda account. Log in to see it.',
            ])
        return Response(VitalLogSerializer(log).data, status=status.HTTP_201_CREATED)


class PatientHistoryView(ApiView):
    """The patient's own readings, newest first."""
    permission_classes = [IsAuthenticated, IsPatient]

    def get(self, request):
        vitals = VitalLog.objects.filter(patient=request.user.patient_profile).order_by('-recorded_at')
        return Response(VitalLogSerializer(vitals, many=True).data)


# ---------------------------------------------------------------------------
# Record sharing
# ---------------------------------------------------------------------------
def share_data(share):
    return {
        'token': share.token,
        'share_url': f'/shared-record/{share.token}',
        'created_at': share.created_at,
        'expires_at': share.expires_at,
    }


class ShareLinkView(ApiView):
    """The patient's current share link: read it, make a new one, or switch it off."""
    permission_classes = [IsAuthenticated, IsPatient]

    def get(self, request):
        if not settings.RECORD_SHARING_ENABLED:
            return sharing_paused_response()
        share = HealthRecordShare.usable().filter(patient=request.user).first()
        return Response(share_data(share) if share else None)

    def post(self, request):
        if not settings.RECORD_SHARING_ENABLED:
            return sharing_paused_response()
        with transaction.atomic():
            HealthRecordShare.objects.filter(patient=request.user, is_active=True).update(is_active=False)
            share = HealthRecordShare.objects.create(
                patient=request.user, token=secrets.token_urlsafe(32),
                expires_at=timezone.now() + settings.SHARE_LINK_LIFETIME,
            )
        return Response(share_data(share))

    def delete(self, request):
        HealthRecordShare.objects.filter(patient=request.user, is_active=True).update(is_active=False)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PatientDoctorsView(ApiView):
    """The doctors who can open this patient's record. The patient can remove any of them."""
    permission_classes = [IsAuthenticated, IsPatient]

    def get(self, request):
        links = DoctorPatient.objects.filter(patient=request.user).select_related('doctor').order_by('-added_at')
        return Response([{
            'id': link.id,
            'doctor_name': link.doctor.full_name,
            'specialty': link.doctor.specialty,
            'added_at': link.added_at,
        } for link in links])

    def delete(self, request, link_id):
        with transaction.atomic():
            link = DoctorPatient.objects.filter(patient=request.user, id=link_id).select_related('doctor').first()
            if link is None:
                return Response({'error': 'This doctor no longer has access.'}, status=status.HTTP_404_NOT_FOUND)
            link.delete()
            AccessLog.record(request.user, link.doctor, 'access_removed')
            # Otherwise the doctor could add themselves again with a link that has not expired yet
            HealthRecordShare.objects.filter(patient=request.user, is_active=True).update(is_active=False)
        return Response(status=status.HTTP_204_NO_CONTENT)


class AccessHistoryView(ApiView):
    """Who opened this patient's record, newest first."""
    permission_classes = [IsAuthenticated, IsPatient]

    def get(self, request):
        return Response(list(AccessLog.objects.filter(patient=request.user).values('id', 'doctor_name', 'action', 'created_at')[:50]))


class AddPatientView(ApiView):
    """Gives a verified doctor access to a patient's record, using a share link the patient made."""
    permission_classes = [IsAuthenticated, IsVerifiedDoctor]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'share_code'

    def post(self, request):
        if not settings.RECORD_SHARING_ENABLED:
            return sharing_paused_response()
        with transaction.atomic():
            share = HealthRecordShare.usable().select_for_update(of=('self',)).filter(token=str(request.data.get('token') or '')).first()
            if share is None:
                return Response(
                    {'error': 'This link has expired or was switched off. Ask the patient for a new one.'},
                    status=status.HTTP_404_NOT_FOUND,
                )
            link, created = DoctorPatient.objects.get_or_create(doctor=request.user.doctor_profile, patient=share.patient)
            if created:
                AccessLog.record(share.patient, link.doctor, 'access_granted')
        return Response({'id': link.id, 'created': created}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class MyPatientsView(ApiView):
    """The patients who gave this doctor access."""
    permission_classes = [IsAuthenticated, IsVerifiedDoctor]

    def get(self, request):
        links = DoctorPatient.objects.filter(doctor=request.user.doctor_profile, patient__is_active=True).select_related('patient').order_by('-added_at')
        return Response([{
            'id': link.id,
            'patient_name': link.patient.get_full_name(),
            'email': link.patient.email,
            'added_at': link.added_at,
        } for link in links])


class PatientRecordView(ApiView):
    """A patient's readings, for a verified doctor the patient has given access to."""
    permission_classes = [IsAuthenticated, IsVerifiedDoctor]

    def get(self, request, link_id):
        if not settings.RECORD_SHARING_ENABLED:
            return sharing_paused_response()
        link = DoctorPatient.objects.filter(
            id=link_id, doctor=request.user.doctor_profile, patient__is_active=True, patient__patient_profile__isnull=False,
        ).select_related('patient__patient_profile').first()
        if link is None:
            return Response({'error': 'You do not have access to this record. Ask the patient for a new link.'}, status=status.HTTP_404_NOT_FOUND)
        AccessLog.record(link.patient, request.user.doctor_profile, 'record_viewed')
        vitals = VitalLog.objects.filter(patient=link.patient.patient_profile).order_by('-recorded_at')
        return Response({
            'patient_name': link.patient.get_full_name(),
            'recent_vitals': [reading_data(v) for v in vitals[:20]],
            'blood_sugar_unit': 'mmol/L',
            'self_reported': True,
            'total_entries': vitals.count(),
        })


def reading_data(v):
    def number(value):
        return None if value is None else float(value)
    labs = {field: number(getattr(v, field)) for field in ('hba1c', 'creatinine', 'bun', 'gfr', 'sodium', 'potassium', 'hemoglobin')}
    return {
        'recorded_at': v.recorded_at,
        'systolic_bp': v.systolic_bp,
        'diastolic_bp': v.diastolic_bp,
        'blood_sugar': v.blood_sugar,
        'source': 'Clinic' if any(value is not None for value in labs.values()) else 'Home',
        **labs,
    }


# ---------------------------------------------------------------------------
# Doctors and consultations
# ---------------------------------------------------------------------------
class DoctorDashboardView(ApiView):
    """The doctor's details and today's numbers. Unverified doctors see zeros."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != 'doctor':
            return Response({'error': 'Only doctors can access this dashboard'}, status=status.HTTP_403_FORBIDDEN)
        profile = DoctorProfile.objects.filter(user=request.user).first()
        if profile is None:
            return Response({'error': 'Doctor profile not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response({
            'full_name': profile.full_name,
            'rmdc_number': profile.rmdc_number,
            'specialty': profile.specialty,
            'phone_number': profile.phone_number,
            'is_verified': profile.is_verified,
            'total_patients': DoctorPatient.objects.filter(doctor=profile, patient__is_active=True).count() if profile.is_verified else 0,
            'upcoming_consultations_today': Consultation.objects.filter(
                doctor=profile, scheduled_date=timezone.localdate(), status='confirmed',
            ).count() if profile.is_verified else 0,
        })


class AvailableDoctorsView(ApiView):
    """Verified doctors a patient can book."""
    permission_classes = [IsAuthenticated, IsPatient]

    def get(self, request):
        doctors = DoctorProfile.objects.filter(is_verified=True, user__is_active=True)
        return Response(list(doctors.values('id', 'full_name', 'rmdc_number', 'specialty', 'phone_number')))


class BookConsultationView(ApiView):
    """Sends a consultation request to a verified doctor."""
    permission_classes = [IsAuthenticated, IsPatient]

    def post(self, request):
        serializer = BookingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        with transaction.atomic():
            # Locking the doctor stops two people from booking the same time at once
            DoctorProfile.objects.select_for_update().get(pk=data['doctor'].pk)
            slot = Consultation.objects.filter(
                scheduled_date=data['scheduled_date'], scheduled_time=data['scheduled_time'], status__in=('pending', 'confirmed'),
            )
            if slot.filter(patient=request.user).exists():
                return Response({'error': 'You already have a consultation at this time.'}, status=status.HTTP_409_CONFLICT)
            if slot.filter(doctor=data['doctor']).exists():
                return Response({'error': 'This time is already taken. Please choose another one.'}, status=status.HTTP_409_CONFLICT)
            consultation = Consultation.objects.create(patient=request.user, **data)
        return Response({
            'id': consultation.id, 'status': consultation.status, 'message': 'Consultation request sent!',
        }, status=status.HTTP_201_CREATED)


def consultation_data(c):
    return {
        'id': str(c.id),
        'consultation_type': c.consultation_type,
        'scheduled_date': c.scheduled_date,
        'scheduled_time': c.scheduled_time,
        'status': c.status,
        'notes': c.notes,
        'session_link': c.session_link,
    }


class MyConsultationsView(ApiView):
    """The patient's own consultations, newest first."""
    permission_classes = [IsAuthenticated, IsPatient]

    def get(self, request):
        consultations = Consultation.objects.filter(patient=request.user).select_related('doctor').order_by('-booked_at')
        return Response([{**consultation_data(c), 'doctor_name': c.doctor.full_name} for c in consultations])


class DoctorScheduleView(ApiView):
    """Every consultation booked with this doctor, by date."""
    permission_classes = [IsAuthenticated, IsVerifiedDoctor]

    def get(self, request):
        consultations = Consultation.objects.filter(
            doctor=request.user.doctor_profile,
        ).select_related('patient').order_by('scheduled_date', 'scheduled_time')
        return Response([{
            **consultation_data(c),
            'patient_name': c.patient.get_full_name(),
            'patient_email': c.patient.email,
        } for c in consultations])


class UpdateConsultationView(ApiView):
    """Lets the doctor change the status or meeting link of their own consultation."""
    permission_classes = [IsAuthenticated, IsVerifiedDoctor]

    def patch(self, request, consultation_id):
        consultation = Consultation.objects.filter(id=consultation_id, doctor=request.user.doctor_profile).first()
        if consultation is None:
            return Response({'error': 'Consultation not found'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ConsultationUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        for field, value in serializer.validated_data.items():
            setattr(consultation, field, value)
        consultation.save()
        return Response({'message': 'Consultation updated', 'status': consultation.status, 'session_link': consultation.session_link})
