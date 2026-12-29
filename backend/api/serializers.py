from datetime import date, datetime, timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import RegexValidator
from django.utils import timezone
from rest_framework import serializers

from .models import AccountDeletionRequest, Consultation, DoctorProfile, ProfilePhoto, VitalLog

User = get_user_model()

phone_validator = RegexValidator(r'^\+?[0-9 ()-]{7,15}$', 'Enter a valid phone number.')


class UserSerializer(serializers.ModelSerializer):
    """What a logged-in user sees about their own account. Nothing here can be written."""
    profile_picture = serializers.SerializerMethodField()
    email_verified = serializers.SerializerMethodField()
    deletion_requested = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'user_type', 'role', 'phone_number', 'profile_picture', 'email_verified', 'deletion_requested', 'date_joined', 'last_login')
        read_only_fields = fields

    def get_profile_picture(self, user):
        updated = ProfilePhoto.objects.filter(user=user).values_list('updated_at', flat=True).first()
        # The number changes with the photo, so browsers never show an old one
        return f'/api/auth/profile/photo/?v={int(updated.timestamp())}' if updated else None

    def get_email_verified(self, user):
        return user.email_verified_at is not None

    def get_deletion_requested(self, user):
        return AccountDeletionRequest.objects.filter(user=user).exists()


class RegisterSerializer(serializers.Serializer):
    """Details shared by patient and doctor registration. The server sets the role."""
    email = serializers.EmailField(max_length=254)
    password = serializers.CharField(write_only=True, max_length=128, trim_whitespace=False)
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    phone_number = serializers.CharField(max_length=15, required=False, allow_blank=True, validators=[phone_validator])
    accept_terms = serializers.BooleanField()

    def validate_email(self, value):
        value = value.lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return value

    def validate_accept_terms(self, value):
        if not value:
            raise serializers.ValidationError('Please accept the privacy policy to create an account.')
        return value

    def validate(self, data):
        try:
            validate_password(data['password'], User(email=data['email'], first_name=data['first_name'], last_name=data['last_name']))
        except DjangoValidationError as error:
            raise serializers.ValidationError({'password': error.messages})
        return data


class RegisterPatientSerializer(RegisterSerializer):
    date_of_birth = serializers.DateField()
    emergency_contact_name = serializers.CharField(max_length=150)
    emergency_contact_phone = serializers.CharField(max_length=15, validators=[phone_validator])

    def validate_date_of_birth(self, value):
        if not date(1900, 1, 1) <= value <= date.today():
            raise serializers.ValidationError('Enter a valid date of birth.')
        return value


class RegisterDoctorSerializer(RegisterSerializer):
    rmdc_number = serializers.CharField(max_length=50)
    specialty = serializers.CharField(max_length=100, default='Nephrology')

    def validate_rmdc_number(self, value):
        if DoctorProfile.objects.filter(rmdc_number__iexact=value).exists():
            raise serializers.ValidationError('This RMDC number is already registered.')
        return value


class ProfileUpdateSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False)
    last_name = serializers.CharField(max_length=150, required=False)
    phone_number = serializers.CharField(max_length=15, required=False, allow_blank=True, validators=[phone_validator])


# Readings outside these limits are typing mistakes, not measurements.
# They still need to be confirmed by a clinician.
READING_LIMITS = {
    'systolic_bp': (50, 300),  # mmHg
    'diastolic_bp': (20, 200),  # mmHg
    'blood_sugar': (0.5, 60),  # mmol/L
    'hba1c': (2, 25),  # %
    'creatinine': (0.1, 40),  # mg/dL
    'bun': (1, 300),  # mg/dL
    'gfr': (1, 200),  # mL/min
    'sodium': (90, 200),  # mEq/L
    'potassium': (1, 12),  # mEq/L
    'hemoglobin': (2, 25),  # g/dL
}


class VitalLogSerializer(serializers.ModelSerializer):
    """A patient's reading. The risk score is left out until a clinician has reviewed the model."""

    class Meta:
        model = VitalLog
        exclude = ('ai_risk_score', 'confidence_percentage')
        read_only_fields = ('patient', 'recorded_at')

    def validate(self, data):
        errors = {}
        for field, (low, high) in READING_LIMITS.items():
            value = data.get(field)
            # "not (low <= value <= high)" also rejects NaN
            if value is not None and not (low <= float(value) <= high):
                errors[field] = [f'Please check this number. It must be between {low} and {high}.']
        if not errors and data['systolic_bp'] <= data['diastolic_bp']:
            errors['systolic_bp'] = ['The top number (systolic) must be higher than the bottom number (diastolic).']
        if errors:
            raise serializers.ValidationError(errors)
        return data


class BookingSerializer(serializers.Serializer):
    doctor_id = serializers.PrimaryKeyRelatedField(
        source='doctor', queryset=DoctorProfile.objects.filter(is_verified=True, user__is_active=True),
        error_messages={'does_not_exist': 'This doctor is not available.', 'incorrect_type': 'This doctor is not available.'},
    )
    consultation_type = serializers.ChoiceField(choices=Consultation.CONSULTATION_TYPE_CHOICES)
    scheduled_date = serializers.DateField()
    scheduled_time = serializers.CharField(max_length=20)
    notes = serializers.CharField(max_length=2000, required=False, allow_blank=True, default='')

    def validate_scheduled_time(self, value):
        try:
            # Saved the way the website sends it, for example "09:00 AM"
            return datetime.strptime(value.strip().upper(), '%I:%M %p').strftime('%I:%M %p')
        except ValueError:
            raise serializers.ValidationError('Please pick a time.')

    def validate(self, data):
        time = datetime.strptime(data['scheduled_time'], '%I:%M %p').time()
        start = timezone.make_aware(datetime.combine(data['scheduled_date'], time))
        if start <= timezone.now():
            raise serializers.ValidationError({'scheduled_date': ['Please choose a time in the future.']})
        if start > timezone.now() + timedelta(days=365):
            raise serializers.ValidationError({'scheduled_date': ['Please choose a date within the next year.']})
        return data


class ConsultationUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Consultation.STATUS_CHOICES, required=False)
    session_link = serializers.URLField(max_length=255, required=False, allow_blank=True)

    def validate_session_link(self, value):
        if value and not value.startswith('https://'):
            raise serializers.ValidationError('The meeting link must start with https://')
        return value
