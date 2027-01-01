"""Tests for accounts, sessions, share links and readings. Numbers refer to the security review."""
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone as utc
from unittest.mock import patch

from django.conf import settings
from django.db import IntegrityError, transaction
from django.test import SimpleTestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from api import exposed_password
from api.models import HealthRecordShare, LoginAttempt, PolicyConsent, VitalLog
from api.testing import DOCTOR_FORM, PASSWORD, PATIENT_FORM, ApiTestCase, User, WebsiteClient

LOGIN = '/api/auth/login/'
HISTORY = '/api/vitals/history/'
READING = {'systolic_bp': 120, 'diastolic_bp': 80, 'blood_sugar': 5.5}


class SettingsTests(SimpleTestCase):
    """19 and 26: unsafe or missing settings stop the app from starting."""

    def load(self, **values):
        env = {k: v for k, v in os.environ.items() if k not in ('SECRET_KEY', 'DEBUG', 'RENDER', 'FRONTEND_URL', 'DATABASE_URL')}
        # Empty values keep a local .env file from filling the gaps
        env.update({'SECRET_KEY': '', 'DEBUG': '', 'RENDER': '', 'FRONTEND_URL': '', 'DATABASE_URL': 'sqlite:///db.sqlite3', **values})
        return subprocess.run(
            [sys.executable, '-c', 'from config import settings; print(settings.DEBUG, settings.SESSION_COOKIE_SECURE)'],
            cwd=settings.BASE_DIR, env=env, capture_output=True, text=True,
        )

    def test_secret_key_is_required(self):
        result = self.load()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('SECRET_KEY is missing', result.stderr)

    def test_live_server_needs_a_real_key_and_website_address(self):
        sample = self.load(RENDER='true', SECRET_KEY='django-insecure-sample', FRONTEND_URL='https://example.com')
        self.assertIn('sample value', sample.stderr)
        self.assertIn('FRONTEND_URL is missing', self.load(RENDER='true', SECRET_KEY='real').stderr)

    def test_debug_is_never_on_for_the_live_server(self):
        live = self.load(RENDER='true', SECRET_KEY='real', DEBUG='True', FRONTEND_URL='https://example.com', SENDGRID_API_KEY='key')
        self.assertEqual(live.stdout.strip(), 'False True')


class SessionTests(ApiTestCase):
    """9 and 12: tokens stay in HttpOnly cookies and can really be cancelled."""

    def setUp(self):
        super().setUp()
        self.patient = self.make_patient()

    def test_tokens_are_only_in_http_only_cookies(self):
        response = self.login(self.patient)
        for name in ('ns_access', 'ns_refresh'):
            self.assertTrue(response.cookies[name]['httponly'])
            self.assertEqual(response.cookies[name]['samesite'], 'Lax')
            self.assertNotIn(response.cookies[name].value, response.content.decode())
        self.assertEqual(self.client.get(HISTORY).status_code, 200)

    def test_changes_need_the_website_header(self):
        self.login(self.patient)
        other_site = APIClient()
        other_site.cookies = self.client.cookies
        self.assertEqual(other_site.post('/api/vitals/log/', READING, format='json').status_code, 403)
        self.assertEqual(VitalLog.objects.count(), 0)

    def test_refresh_token_works_once(self):
        self.login(self.patient)
        old = self.client.cookies['ns_refresh'].value
        self.assertEqual(self.client.post('/api/auth/refresh/').status_code, 200)
        copied = WebsiteClient()
        copied.cookies['ns_refresh'] = old
        self.assertEqual(copied.post('/api/auth/refresh/').status_code, 401)

    def test_logout_cancels_the_session(self):
        self.login(self.patient)
        old = self.client.cookies['ns_refresh'].value
        self.client.post('/api/auth/logout/')
        self.assertEqual(self.client.get(HISTORY).status_code, 401)
        copied = WebsiteClient()
        copied.cookies['ns_refresh'] = old
        self.assertEqual(copied.post('/api/auth/refresh/').status_code, 401)

    def test_password_change_logs_out_other_devices_only(self):
        other = WebsiteClient()
        self.login(self.patient, client=other)
        self.login(self.patient)
        new = PASSWORD + 'New'
        response = self.client.post('/api/auth/change-password/', {
            'current_password': PASSWORD, 'new_password': new, 'confirm_new_password': new,
        }, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get(HISTORY).status_code, 200)
        self.assertEqual(other.get(HISTORY).status_code, 401)
        self.assertEqual(other.post('/api/auth/refresh/').status_code, 401)

    def test_password_changed_in_admin_ends_sessions(self):
        self.login(self.patient)
        self.patient.set_password(PASSWORD + 'Admin')
        self.patient.save()
        self.assertEqual(self.client.get(HISTORY).status_code, 401)
        self.assertEqual(self.client.post('/api/auth/refresh/').status_code, 401)
        # The stale cookies must not get in the way of logging in again
        self.login(self.patient, PASSWORD + 'Admin')


class LoginLimitTests(ApiTestCase):
    """10: guessing passwords and flooding inboxes is limited."""

    def setUp(self):
        super().setUp()
        self.patient = self.make_patient()

    def fail(self, identifier, times, **extra):
        for _ in range(times):
            response = self.client.post(LOGIN, {'email': identifier, 'password': 'wrong'}, format='json', **extra)
        return response

    def test_account_locks_and_unlocks(self):
        # Mixing email and username must not double the number of guesses
        self.fail('patient@example.com', 4)
        self.assertEqual(self.fail('patient', 4).status_code, 429)
        locked = self.client.post(LOGIN, {'email': 'patient@example.com', 'password': PASSWORD}, format='json')
        self.assertEqual(locked.status_code, 429)
        LoginAttempt.objects.update(locked_until=timezone.now() - timedelta(seconds=1))
        self.login(self.patient)
        self.assertEqual(LoginAttempt.objects.count(), 0)

    def test_unknown_accounts_answer_the_same(self):
        known, unknown = self.fail('patient@example.com', 8), self.fail('nobody@example.com', 8)
        self.assertEqual((known.status_code, known.data), (unknown.status_code, unknown.data))

    def test_admin_login_is_locked_too(self):
        User.objects.create_superuser('root', 'root@example.com', PASSWORD)
        self.fail('root', 8)
        self.assertFalse(self.client.login(username='root', password=PASSWORD))

    def test_one_caller_cannot_try_many_accounts(self):
        codes = [self.client.post(LOGIN, {'email': f'{i}@example.com', 'password': 'x'}, format='json').status_code for i in range(21)]
        self.assertEqual(codes[-1], 429)

    def test_reset_emails_to_one_address_are_limited(self):
        codes = [
            self.client.post('/api/auth/password-reset/', {'email': 'patient@example.com'}, format='json', HTTP_X_FORWARDED_FOR=f'10.0.0.{i}').status_code
            for i in range(6)
        ]
        self.assertEqual(codes, [200] * 5 + [429])
        self.assertEqual(self.mail.call_count, 5)


class PasswordRuleTests(ApiTestCase):
    """11, and the default password from June 2026 (1)."""

    def test_weak_password_is_refused_at_registration(self):
        for password in ('a', '12345678', 'password123'):
            response = self.client.post('/api/auth/register/', {**PATIENT_FORM, 'password': password}, format='json')
            self.assertEqual(response.status_code, 400)
            self.assertIn('password', response.data)

    def test_weak_password_is_refused_when_changing(self):
        self.login(self.make_patient())
        response = self.client.post('/api/auth/change-password/', {
            'current_password': PASSWORD, 'new_password': 'a', 'confirm_new_password': 'a',
        }, format='json')
        self.assertEqual(response.status_code, 400)

    def test_exposed_june_password_never_works(self):
        with patch.object(exposed_password, 'check_password', lambda password, _: password == PASSWORD):
            user = self.make_patient()
            User.objects.filter(pk=user.pk).update(date_joined=datetime(2026, 6, 12, tzinfo=utc.utc))
            response = self.client.post(LOGIN, {'email': user.email, 'password': PASSWORD}, format='json')
            self.assertEqual(response.status_code, 401)
            self.assertIn('Forgot password', response.data['error'])
            self.assertEqual(self.client.post('/api/auth/register/', PATIENT_FORM, format='json').status_code, 400)

    def test_password_reset_works_once(self):
        user = self.make_patient()
        self.client.post('/api/auth/password-reset/', {'email': 'PATIENT@example.com'}, format='json')
        html = self.emails()[0]['content'][0]['value']
        query = html.split('reset-password?')[1].split('"')[0].replace('&amp;', '&')
        uid, token = (part.split('=')[1] for part in query.split('&'))
        body = {'uid': uid, 'token': token, 'new_password': PASSWORD + '2', 'confirm_password': PASSWORD + '2'}
        self.assertEqual(self.client.post('/api/auth/password-reset/confirm/', body, format='json').status_code, 200)
        self.assertEqual(self.client.post('/api/auth/password-reset/confirm/', body, format='json').status_code, 400)
        self.login(user, PASSWORD + '2')


class LetterCaseTests(ApiTestCase):
    """14: capital letters never lock anyone out or create a second account."""

    def test_login_ignores_letter_case(self):
        self.make_patient('jean')
        for identifier in ('JEAN@Example.com', 'Jean'):
            self.assertEqual(self.client.post(LOGIN, {'email': identifier, 'password': PASSWORD}, format='json').status_code, 200)

    def test_registration_ignores_letter_case(self):
        self.make_patient('newpatient')
        response = self.client.post('/api/auth/register/', {**PATIENT_FORM, 'email': 'NewPatient@Example.com'}, format='json')
        self.assertEqual(response.status_code, 400)
        response = self.client.post('/api/auth/register/', {**PATIENT_FORM, 'email': 'NewPatient@other.com'}, format='json')
        self.assertEqual(response.data['user']['username'], 'newpatient1')
        self.assertEqual(response.data['user']['email'], 'newpatient@other.com')

    def test_database_refuses_duplicates(self):
        self.make_patient('jean')
        for name, email in (('JEAN', 'x@example.com'), ('other', 'JEAN@example.com')):
            with self.assertRaises(IntegrityError), transaction.atomic():
                User(username=name, email=email).save()


class ShareLinkTests(ApiTestCase):
    """7: links expire, need a verified doctor, and the patient can take access back."""

    def setUp(self):
        super().setUp()
        self.patient = self.make_patient()
        self.doctor = self.make_doctor()
        VitalLog.objects.create(patient=self.patient.patient_profile, **READING)

    def new_link(self):
        self.client.force_authenticate(self.patient)
        return self.client.post('/api/patient/share-link/').data['token']

    def scan(self, token, doctor=None):
        self.client.force_authenticate((doctor or self.doctor).user)
        return self.client.post('/api/doctor/add-patient/', {'token': token}, format='json')

    def test_doctor_opens_the_record_after_scanning(self):
        added = self.scan(self.new_link())
        record = self.client.get(f"/api/doctor/patients/{added.data['id']}/record/")
        self.assertEqual(record.data['patient_name'], 'Jane Smith')
        self.assertEqual(record.data['recent_vitals'][0]['blood_sugar'], 5.5)

    def test_expired_links_and_links_from_before_do_not_work(self):
        token = self.new_link()
        HealthRecordShare.objects.filter(token=token).update(expires_at=timezone.now() - timedelta(seconds=1))
        self.assertEqual(self.scan(token).status_code, 404)
        HealthRecordShare.objects.create(patient=self.patient, token='old-permanent-link')
        self.assertEqual(self.scan('old-permanent-link').status_code, 404)
        self.client.force_authenticate(self.patient)
        self.assertIsNone(self.client.get('/api/patient/share-link/').data)

    def test_new_link_switches_off_the_previous_one(self):
        first = self.new_link()
        self.new_link()
        self.assertEqual(self.scan(first).status_code, 404)

    def test_link_needs_a_verified_doctor(self):
        token = self.new_link()
        self.assertEqual(self.client.post('/api/doctor/add-patient/', {'token': token}, format='json').status_code, 403)
        self.assertEqual(self.scan(token, self.make_doctor('new', False)).status_code, 403)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post('/api/doctor/add-patient/', {'token': token}, format='json').status_code, 401)

    def test_other_doctors_cannot_open_the_record(self):
        added = self.scan(self.new_link())
        self.client.force_authenticate(self.make_doctor('other').user)
        self.assertEqual(self.client.get(f"/api/doctor/patients/{added.data['id']}/record/").status_code, 404)

    def test_patient_removes_a_doctor(self):
        token = self.new_link()
        link = self.scan(token).data['id']
        self.client.force_authenticate(self.make_patient('someone'))
        self.assertEqual(self.client.delete(f'/api/patient/doctors/{link}/').status_code, 404)
        self.client.force_authenticate(self.patient)
        self.assertEqual(self.client.get('/api/patient/doctors/').data[0]['doctor_name'], 'John Doe')
        self.assertEqual(self.client.delete(f'/api/patient/doctors/{link}/').status_code, 204)
        # Neither the record nor the still unexpired link may work after that
        self.assertEqual(self.scan(token).status_code, 404)
        self.assertEqual(self.client.get(f'/api/doctor/patients/{link}/record/').status_code, 404)
        self.assertEqual(self.client.get('/api/doctor/my-patients/').data, [])


class RegistrationTests(ApiTestCase):
    """16 and 27: details are saved, consent is recorded, and nobody picks their own role."""

    def test_details_and_consent_are_saved(self):
        self.client.post('/api/auth/register/', PATIENT_FORM, format='json')
        user = User.objects.get(email=PATIENT_FORM['email'])
        self.assertEqual(str(user.patient_profile.date_of_birth), '1980-05-01')
        self.assertEqual(user.patient_profile.emergency_contact_name, 'Ann Doe')
        self.assertEqual(PolicyConsent.objects.get(user=user).policy_version, settings.PRIVACY_POLICY_VERSION)

    def test_consent_is_required(self):
        for url, form in (('/api/auth/register/', PATIENT_FORM), ('/api/auth/register/doctor/', DOCTOR_FORM)):
            self.assertEqual(self.client.post(url, {**form, 'accept_terms': False}, format='json').status_code, 400)
        self.assertEqual(User.objects.count(), 0)

    def test_role_cannot_be_chosen(self):
        self.client.post('/api/auth/register/', {**PATIENT_FORM, 'role': 'doctor', 'user_type': 'ADMIN', 'is_staff': True}, format='json')
        user = User.objects.get(email=PATIENT_FORM['email'])
        self.assertEqual((user.role, user.user_type, user.is_staff), ('patient', 'PATIENT', False))

    def test_licence_number_is_unique(self):
        self.client.post('/api/auth/register/doctor/', DOCTOR_FORM, format='json')
        response = self.client.post('/api/auth/register/doctor/', {**DOCTOR_FORM, 'email': 'b@example.com', 'rmdc_number': 'rmdc999'}, format='json')
        self.assertIn('rmdc_number', response.data)


class ReadingLimitTests(ApiTestCase):
    """17: impossible readings are refused, and nothing is half saved."""

    def setUp(self):
        super().setUp()
        self.client.force_authenticate(self.make_patient())

    def log(self, **values):
        return self.client.post('/api/vitals/log/', {**READING, **values}, format='json')

    def test_impossible_values_are_refused(self):
        for values in (
            {'systolic_bp': 0, 'diastolic_bp': 0}, {'systolic_bp': -120}, {'systolic_bp': 80, 'diastolic_bp': 120},
            {'blood_sugar': 90}, {'blood_sugar': 'NaN'}, {'hba1c': 90}, {'potassium': 50},
        ):
            with self.subTest(values=values):
                self.assertEqual(self.log(**values).status_code, 400)
        self.assertEqual(VitalLog.objects.count(), 0)

    def test_serious_but_possible_values_are_saved(self):
        self.assertEqual(self.log(systolic_bp=230, diastolic_bp=130, blood_sugar=33.3).status_code, 201)

    def test_nothing_is_saved_when_scoring_fails(self):
        self.client.raise_request_exception = False
        with patch('api.risk.score', side_effect=RuntimeError):
            self.assertEqual(self.log().status_code, 500)
        self.assertEqual(VitalLog.objects.count(), 0)


class AdminUserTests(ApiTestCase):
    """20: admin hashes passwords, and can cancel them safely."""

    def setUp(self):
        super().setUp()
        self.root = User.objects.create_superuser('root', 'root@example.com', PASSWORD)
        self.client.force_login(self.root)

    def test_new_user_password_is_hashed(self):
        response = self.client.post('/admin/api/customuser/add/', {
            'username': 'fresh', 'email': 'fresh@example.com', 'role': 'patient', 'user_type': 'PATIENT',
            'usable_password': 'true', 'password1': PASSWORD, 'password2': PASSWORD,
        })
        self.assertEqual(response.status_code, 302)
        user = User.objects.get(username='fresh')
        self.assertNotEqual(user.password, PASSWORD)
        self.assertTrue(user.check_password(PASSWORD))

    def test_cancelling_passwords_asks_first_and_skips_staff(self):
        patient = self.make_patient()
        data = {'action': 'reset_passwords', '_selected_action': [patient.pk, self.root.pk]}
        page = self.client.post('/admin/api/customuser/', data)
        self.assertContains(page, 'This cannot be undone')
        patient.refresh_from_db()
        self.assertTrue(patient.check_password(PASSWORD))

        self.client.post('/admin/api/customuser/', {**data, 'confirm': 'yes'})
        patient.refresh_from_db()
        self.root.refresh_from_db()
        self.assertFalse(patient.has_usable_password())
        self.assertTrue(self.root.check_password(PASSWORD))
        self.assertEqual(self.emails()[0]['personalizations'][0]['to'][0]['email'], patient.email)

    def test_nothing_is_cancelled_without_email(self):
        patient = self.make_patient()
        with override_settings(SENDGRID_API_KEY=''):
            self.client.post('/admin/api/customuser/', {'action': 'reset_passwords', '_selected_action': patient.pk, 'confirm': 'yes'})
        patient.refresh_from_db()
        self.assertTrue(patient.check_password(PASSWORD))

    def test_share_tokens_are_not_shown(self):
        share = HealthRecordShare.objects.create(patient=self.make_patient(), token='secret-share-token')
        for path in ('', f'{share.pk}/change/'):
            self.assertNotContains(self.client.get(f'/admin/api/healthrecordshare/{path}'), 'secret-share-token')
