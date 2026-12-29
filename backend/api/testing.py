"""Shared helpers for the API tests."""
import secrets
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APIClient, APITestCase

from api.models import DoctorProfile, PatientProfile

User = get_user_model()

# A new random password for every test run
PASSWORD = secrets.token_urlsafe(16)

PATIENT_FORM = {
    'email': 'newpatient@example.com', 'first_name': 'John', 'last_name': 'Doe', 'password': PASSWORD,
    'phone_number': '0781234567', 'date_of_birth': '1980-05-01',
    'emergency_contact_name': 'Ann Doe', 'emergency_contact_phone': '0787654321', 'accept_terms': True,
}
DOCTOR_FORM = {
    'email': 'newdoc@example.com', 'first_name': 'New', 'last_name': 'Doc', 'password': PASSWORD,
    'phone_number': '0781234567', 'rmdc_number': 'RMDC999', 'specialty': 'Urology', 'accept_terms': True,
}


class WebsiteClient(APIClient):
    """Sends the header our website adds to every request."""

    def __init__(self, **defaults):
        super().__init__(**{'HTTP_X_NEPHROSASA_CLIENT': 'web', **defaults})


@override_settings(EMAIL_IN_BACKGROUND=False, SENDGRID_API_KEY='test-key')
class ApiTestCase(APITestCase):
    """Emails are captured in self.mail and never sent."""
    client_class = WebsiteClient

    def setUp(self):
        cache.clear()  # request limits
        mail = patch('api.mail.requests.post')
        self.mail = mail.start()
        self.mail.return_value.status_code = 202
        self.addCleanup(mail.stop)

    def make_patient(self, name='patient', **extra):
        user = User.objects.create_user(name, f'{name}@example.com', PASSWORD, **{'first_name': 'Jane', 'last_name': 'Smith', **extra})
        PatientProfile.objects.create(user=user)
        return user

    def make_doctor(self, name='doctor', is_verified=True):
        user = User.objects.create_user(name, f'{name}@example.com', PASSWORD, first_name='John', last_name='Doe', role='doctor', user_type='DOCTOR')
        return DoctorProfile.objects.create(user=user, full_name='John Doe', rmdc_number=f'RMDC-{name}', is_verified=is_verified)

    def login(self, user, password=PASSWORD, client=None):
        response = (client or self.client).post('/api/auth/login/', {'email': user.email, 'password': password}, format='json')
        self.assertEqual(response.status_code, 200, response.data)
        return response

    def emails(self):
        return [call.kwargs['json'] for call in self.mail.call_args_list]
