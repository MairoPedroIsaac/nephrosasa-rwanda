"""Tests for the first round of safety fixes. Numbers refer to the security review."""
import json
import secrets
from pathlib import Path
from unittest.mock import patch

from django.conf import settings
from django.contrib.admin.sites import site
from django.contrib.auth import get_user_model
from django.test import RequestFactory, SimpleTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from api.models import Consultation, DoctorPatient, DoctorProfile, HealthRecordShare, PatientProfile, VitalLog
from config.database_guard import UnsafeDatabaseError, check_database_url

User = get_user_model()
PASSWORD = secrets.token_urlsafe(16)
RISK_WORDS = ('risk', 'confidence')


class LocalDatabaseTests(SimpleTestCase):
    """3: only the live server may use a remote database."""

    REMOTE = [
        'postgresql://user:hidden@db.example.supabase.co:5432/postgres',
        'postgres://user:hidden@aws-0.pooler.supabase.com:6543/postgres?sslmode=require',
        'postgresql://user:hidden@localhost.example.com/postgres',
        'postgresql://user:hidden@localhost/postgres?host=db.example.com',
        'postgresql:///postgres',
    ]
    LOCAL = ['sqlite:///db.sqlite3', 'postgres://user:hidden@localhost:5432/dev', 'postgres://user:hidden@127.0.0.1/dev']

    def test_remote_database_is_refused_locally(self):
        for url in self.REMOTE:
            with self.subTest(url=url), self.assertRaises(UnsafeDatabaseError) as caught:
                check_database_url(url, on_server=False)
            self.assertNotIn('hidden', str(caught.exception))

    def test_local_database_is_allowed(self):
        for url in self.LOCAL:
            with self.subTest(url=url):
                self.assertEqual(check_database_url(url, on_server=False), url)

    def test_live_server_may_use_its_database(self):
        self.assertEqual(check_database_url(self.REMOTE[0], on_server=True), self.REMOTE[0])


class SafetyTestCase(APITestCase):
    def setUp(self):
        mail = patch('api.views.requests.post')
        self.mail = mail.start()
        self.mail.return_value.status_code = 202
        self.addCleanup(mail.stop)

        self.patient = User.objects.create_user('patient', 'patient@example.com', PASSWORD, first_name='Jane', last_name='Smith')
        self.patient_profile = PatientProfile.objects.create(user=self.patient)
        self.verified = self.make_doctor('verified', True)
        self.unverified = self.make_doctor('unverified', False)
        self.vitals = VitalLog.objects.create(
            patient=self.patient_profile, systolic_bp=150, diastolic_bp=95, blood_sugar=5.5,
            ai_risk_score='LOW', confidence_percentage=21,
        )
        self.share = HealthRecordShare.objects.create(patient=self.patient, token='existing-token')
        for doctor in (self.verified, self.unverified):
            DoctorPatient.objects.create(doctor=doctor, patient=self.patient, share_token=self.share.token)

    def make_doctor(self, name, is_verified):
        user = User.objects.create_user(name, f'{name}@example.com', PASSWORD, role='doctor', user_type='DOCTOR')
        return DoctorProfile.objects.create(user=user, full_name=name, rmdc_number=name, is_verified=is_verified)

    def book(self, doctor):
        return Consultation.objects.create(
            patient=self.patient, doctor=doctor, consultation_type='virtual',
            scheduled_date=timezone.localdate(), scheduled_time='10:00 AM', status='confirmed',
        )

    def assertNoRisk(self, response):
        body = response.content.decode().lower()
        for word in RISK_WORDS:
            self.assertNotIn(word, body)


class SharedRecordContentTests(SafetyTestCase):
    """4 and 5: correct unit, no invented diagnosis."""

    @override_settings(RECORD_SHARING_ENABLED=True)
    def test_shared_record_is_self_reported_in_mmol(self):
        response = self.client.get(f'/api/shared-record/{self.share.token}/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['blood_sugar_unit'], 'mmol/L')
        self.assertTrue(response.data['self_reported'])
        self.assertNotIn('diagnosis_type', response.data)
        self.assertNotIn('Hypertension', response.content.decode())
        self.assertNoRisk(response)


class HiddenRiskScoreTests(SafetyTestCase):
    """6: the score is not shown to patients, doctors, admins or in emails."""

    def test_not_in_patient_responses(self):
        self.client.force_authenticate(self.patient)
        logged = self.client.post('/api/vitals/log/', {'systolic_bp': 120, 'diastolic_bp': 80, 'blood_sugar': 5.5}, format='json')
        self.assertEqual(logged.status_code, 201)
        self.assertNoRisk(logged)
        self.assertNoRisk(self.client.get('/api/vitals/history/'))

    def test_not_in_emails(self):
        self.client.force_authenticate(self.patient)
        self.client.post('/api/vitals/log/', {'systolic_bp': 200, 'diastolic_bp': 120, 'blood_sugar': 20}, format='json')
        self.client.force_authenticate(None)
        self.client.post('/api/auth/register/', {'email': 'new@example.com', 'password': PASSWORD}, format='json')
        self.assertEqual(self.mail.call_count, 2)
        for call in self.mail.call_args_list:
            body = json.dumps(call.kwargs['json']).lower()
            for word in RISK_WORDS:
                self.assertNotIn(word, body)

    def test_not_in_doctor_responses(self):
        self.client.force_authenticate(self.verified.user)
        response = self.client.get('/api/doctor/my-patients/')
        self.assertEqual(len(response.data), 1)
        self.assertNoRisk(response)

    def test_not_in_admin(self):
        admin = site._registry[VitalLog]
        request = RequestFactory().get('/')
        request.user = User.objects.create_superuser('root', 'root@example.com', PASSWORD)
        shown = list(admin.get_list_display(request)) + list(admin.get_form(request).base_fields)
        self.assertNotIn('ai_risk_score', shown)
        self.assertNotIn('confidence_percentage', shown)
        self.assertIn('mmol/L', admin.get_form(request).base_fields['blood_sugar'].help_text)


class PausedSharingTests(SafetyTestCase):
    """7: no share link works, old or new, and nothing is deleted."""

    def assertPaused(self, response):
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.data['code'], 'sharing_paused')
        self.assertNotIn(self.share.token, response.content.decode())

    def test_existing_and_unknown_links_answer_the_same(self):
        existing = self.client.get(f'/api/shared-record/{self.share.token}/')
        self.assertPaused(existing)
        self.assertEqual(existing.data, self.client.get('/api/shared-record/unknown/').data)

    def test_patient_cannot_create_or_read_links(self):
        self.client.force_authenticate(self.patient)
        self.assertPaused(self.client.post('/api/patient/generate-share-token/'))
        self.assertPaused(self.client.get('/api/patient/share-token/'))
        self.share.refresh_from_db()
        self.assertTrue(self.share.is_active)
        self.assertEqual(HealthRecordShare.objects.count(), 1)

    def test_doctor_cannot_use_or_receive_links(self):
        self.client.force_authenticate(self.verified.user)
        self.assertPaused(self.client.post('/api/doctor/add-patient/', {'token': self.share.token}, format='json'))
        self.assertNotIn(self.share.token, self.client.get('/api/doctor/my-patients/').content.decode())


class DoctorVerificationTests(SafetyTestCase):
    """8 and 15: registration works, and unverified doctors see nothing about patients."""

    def test_new_doctor_starts_blocked(self):
        response = self.client.post('/api/auth/register/doctor/', {
            'email': 'newdoc@example.com', 'password': PASSWORD, 'first_name': 'New', 'last_name': 'Doc',
            'full_name': 'New Doc', 'rmdc_number': 'RMDC999', 'is_verified': True,
        }, format='json')
        self.assertEqual(response.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {response.data['access']}")
        self.assertFalse(self.client.get('/api/doctor/dashboard/').data['is_verified'])
        self.assertEqual(self.client.get('/api/doctor/my-patients/').status_code, 403)

    def test_unverified_doctor_is_blocked_everywhere(self):
        booking = self.book(self.unverified)
        self.client.force_authenticate(self.unverified.user)
        with override_settings(RECORD_SHARING_ENABLED=True):
            responses = [
                self.client.get('/api/doctor/my-patients/'),
                self.client.get('/api/doctor/schedule/'),
                self.client.post('/api/doctor/add-patient/', {'token': self.share.token}, format='json'),
                self.client.patch(f'/api/doctor/consultation/{booking.id}/update/', {'status': 'completed'}, format='json'),
            ]
        for response in responses:
            self.assertEqual(response.status_code, 403)
            self.assertNotIn('Jane', response.content.decode())
        booking.refresh_from_db()
        self.assertEqual(booking.status, 'confirmed')

        dashboard = self.client.get('/api/doctor/dashboard/')
        self.assertEqual(dashboard.status_code, 200)
        self.assertEqual(dashboard.data['total_patients'], 0)
        self.assertEqual(dashboard.data['upcoming_consultations_today'], 0)

    def test_verified_doctor_still_has_access(self):
        booking = self.book(self.verified)
        self.client.force_authenticate(self.verified.user)
        self.assertEqual(self.client.get('/api/doctor/my-patients/').data[0]['patient_name'], 'Jane Smith')
        self.assertEqual(self.client.get('/api/doctor/schedule/').data[0]['id'], str(booking.id))
        dashboard = self.client.get('/api/doctor/dashboard/').data
        self.assertEqual((dashboard['total_patients'], dashboard['upcoming_consultations_today']), (1, 1))

    def test_patients_can_only_book_verified_doctors(self):
        self.client.force_authenticate(self.patient)
        booking = {'consultation_type': 'virtual', 'scheduled_date': '2030-01-01', 'scheduled_time': '10:00 AM'}
        blocked = self.client.post('/api/consultations/book/', {**booking, 'doctor_id': self.unverified.id}, format='json')
        self.assertEqual(blocked.status_code, 404)
        self.assertEqual(Consultation.objects.count(), 0)
        allowed = self.client.post('/api/consultations/book/', {**booking, 'doctor_id': self.verified.id}, format='json')
        self.assertEqual(allowed.status_code, 201)

    def test_patients_cannot_use_doctor_pages(self):
        self.client.force_authenticate(self.patient)
        for path in ('my-patients', 'schedule', 'dashboard'):
            self.assertEqual(self.client.get(f'/api/doctor/{path}/').status_code, 403)


class NoPasswordsInCodeTests(SimpleTestCase):
    """1: scripts take their logins from the environment."""

    def test_scripts_have_no_password(self):
        root = Path(settings.BASE_DIR).parent
        for name in ('load_test/load_test.py', 'backend/scripts/seed_demo.py'):
            text = (root / name).read_text(encoding='utf-8')
            self.assertNotRegex(text, r'(?i)password\s*=\s*[rf]?["\']', name)
