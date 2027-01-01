from django.conf import settings
from django.contrib import admin, messages
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.forms import AdminUserCreationForm
from django.template.response import TemplateResponse

from .models import (
    AccessLog, AccountDeletionRequest, Consultation, CustomUser, DoctorPatient, DoctorProfile, HealthRecordShare,
    PatientProfile, PolicyConsent, VitalLog,
)
from .sessions import end_all_sessions
from .views import send_password_reset


class NewUserForm(AdminUserCreationForm):
    class Meta:
        model = CustomUser
        fields = ('username', 'email', 'role', 'user_type')


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    """Django's own user screen, so passwords are always hashed and never shown."""
    list_display = ('username', 'email', 'first_name', 'last_name', 'user_type', 'is_staff', 'date_joined')
    list_filter = ('user_type', 'is_staff', 'is_superuser', 'date_joined')
    fieldsets = UserAdmin.fieldsets + (('NephroSasa', {'fields': ('role', 'user_type', 'phone_number')}),)
    add_form = NewUserForm
    add_fieldsets = ((None, {'classes': ('wide',), 'fields': ('username', 'email', 'role', 'user_type', 'usable_password', 'password1', 'password2')}),)
    actions = ['reset_passwords']

    @admin.action(description='Cancel password and email a reset link', permissions=['change'])
    def reset_passwords(self, request, queryset):
        if request.POST.get('confirm') != 'yes':
            return TemplateResponse(request, 'admin/confirm_password_reset.html', {
                **self.admin_site.each_context(request), 'title': 'Cancel these passwords?',
                'users': queryset, 'opts': self.model._meta, 'action_checkbox_name': admin.helpers.ACTION_CHECKBOX_NAME,
            })
        if not settings.SENDGRID_API_KEY:
            self.message_user(request, 'Nothing was changed: email is not set up, so nobody would get a link.', messages.ERROR)
            return None
        # Staff keep their password, so nobody can lock themselves out of admin here
        users = list(queryset.filter(is_staff=False, is_active=True))
        for user in users:
            user.set_unusable_password()
            user.save(update_fields=['password'])
            end_all_sessions(user)
            send_password_reset(user)
        self.message_user(request, f'{len(users)} passwords cancelled and reset links sent. Staff accounts were skipped.')
        return None


@admin.register(DoctorProfile)
class DoctorProfileAdmin(admin.ModelAdmin):
    list_display = ['full_name', 'rmdc_number', 'specialty', 'is_verified']
    list_editable = ['is_verified']
    search_fields = ['full_name', 'rmdc_number']

@admin.register(DoctorPatient)
class DoctorPatientAdmin(admin.ModelAdmin):
    list_display = ['doctor', 'patient', 'added_at']

@admin.register(PatientProfile)
class PatientProfileAdmin(admin.ModelAdmin):
    list_display = ['user']

@admin.register(VitalLog)
class VitalLogAdmin(admin.ModelAdmin):
    list_display = ['patient', 'systolic_bp', 'diastolic_bp', 'blood_sugar_mmol', 'recorded_at']
    # The risk score stays hidden until a clinician has reviewed the model
    exclude = ['ai_risk_score', 'confidence_percentage']

    @admin.display(description='Blood sugar (mmol/L)', ordering='blood_sugar')
    def blood_sugar_mmol(self, log):
        return log.blood_sugar

    def formfield_for_dbfield(self, db_field, request, **kwargs):
        field = super().formfield_for_dbfield(db_field, request, **kwargs)
        if db_field.name == 'blood_sugar':
            field.help_text = 'Blood sugar level (mmol/L)'
        return field

@admin.register(HealthRecordShare)
class HealthRecordShareAdmin(admin.ModelAdmin):
    list_display = ['patient', 'is_active', 'created_at', 'expires_at']
    # A working link must not be readable in admin
    exclude = ['token']
    readonly_fields = ['patient', 'expires_at']

@admin.register(Consultation)
class ConsultationAdmin(admin.ModelAdmin):
    list_display = ['patient', 'doctor', 'scheduled_date', 'status']
    list_editable = ['status']

class ReadOnlyAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False


@admin.register(PolicyConsent)
class PolicyConsentAdmin(ReadOnlyAdmin):
    list_display = ['user', 'policy_version', 'accepted_at']


@admin.register(AccessLog)
class AccessLogAdmin(ReadOnlyAdmin):
    list_display = ['created_at', 'patient', 'doctor_name', 'action']
    list_filter = ['action']


@admin.register(AccountDeletionRequest)
class AccountDeletionRequestAdmin(ReadOnlyAdmin):
    """To carry out a request, open the user it names and press Delete there."""
    list_display = ['user', 'requested_at']
