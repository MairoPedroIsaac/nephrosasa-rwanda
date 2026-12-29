from django.urls import path

from . import views

urlpatterns = [
    path('auth/register/', views.RegisterPatientView.as_view(), name='register'),
    path('auth/register/doctor/', views.RegisterDoctorView.as_view(), name='register_doctor'),
    path('auth/login/', views.LoginView.as_view(), name='login'),
    path('auth/refresh/', views.RefreshView.as_view(), name='token_refresh'),
    path('auth/logout/', views.LogoutView.as_view(), name='logout'),
    path('auth/profile/update/', views.ProfileUpdateView.as_view(), name='profile_update'),
    path('auth/profile/photo/', views.ProfilePhotoView.as_view(), name='profile_photo'),
    path('auth/verify-email/', views.VerifyEmailView.as_view(), name='verify_email'),
    path('auth/verify-email/send/', views.SendVerificationView.as_view(), name='send_verification'),
    path('auth/delete-account/', views.AccountDeletionView.as_view(), name='delete_account'),
    path('auth/change-password/', views.ChangePasswordView.as_view(), name='change_password'),
    path('auth/password-reset/', views.PasswordResetRequestView.as_view(), name='password_reset'),
    path('auth/password-reset/confirm/', views.PasswordResetConfirmView.as_view(), name='password_reset_confirm'),

    path('vitals/log/', views.LogVitalsView.as_view(), name='log_vitals'),
    path('vitals/history/', views.PatientHistoryView.as_view(), name='vital_history'),

    path('patient/share-link/', views.ShareLinkView.as_view(), name='share_link'),
    path('patient/access-history/', views.AccessHistoryView.as_view(), name='access_history'),
    path('patient/doctors/', views.PatientDoctorsView.as_view(), name='patient_doctors'),
    path('patient/doctors/<int:link_id>/', views.PatientDoctorsView.as_view(), name='patient_doctor'),

    path('doctors/available/', views.AvailableDoctorsView.as_view(), name='available_doctors'),
    path('consultations/book/', views.BookConsultationView.as_view(), name='book_consultation'),
    path('consultations/my/', views.MyConsultationsView.as_view(), name='my_consultations'),

    path('doctor/dashboard/', views.DoctorDashboardView.as_view(), name='doctor_dashboard'),
    path('doctor/add-patient/', views.AddPatientView.as_view(), name='add_patient'),
    path('doctor/my-patients/', views.MyPatientsView.as_view(), name='my_patients'),
    path('doctor/patients/<int:link_id>/record/', views.PatientRecordView.as_view(), name='patient_record'),
    path('doctor/schedule/', views.DoctorScheduleView.as_view(), name='doctor_schedule'),
    path('doctor/consultation/<uuid:consultation_id>/update/', views.UpdateConsultationView.as_view(), name='update_consultation'),
]
