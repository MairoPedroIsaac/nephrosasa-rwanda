"""Tests for emails, bookings, photos, access history and account deletion. Numbers refer to the security review."""
import json
from contextlib import redirect_stdout
from datetime import timedelta
from io import BytesIO, StringIO

import requests
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from PIL import Image

from api.models import AccessLog, AccountDeletionRequest, Consultation, ProfilePhoto
from api.testing import PASSWORD, PATIENT_FORM, ApiTestCase, User, WebsiteClient

READING = {'systolic_bp': 120, 'diastolic_bp': 80, 'blood_sugar': 5.5}


class EmailTests(ApiTestCase):
    """24, 25 and 26."""

    def body(self, index=0):
        return self.emails()[index]['content'][0]['value']

    def test_registration_email_repeats_nothing_the_person_typed(self):
        form = {**PATIENT_FORM, 'first_name': '<a href="https://evil.example">Win</a>', 'last_name': 'evil.example'}
        self.assertEqual(self.client.post('/api/auth/register/', form, format='json').status_code, 201)
        self.assertNotIn('evil.example', json.dumps(self.emails()))

    def test_confirming_an_email(self):
        self.client.post('/api/auth/register/', PATIENT_FORM, format='json')
        user = User.objects.get(email=PATIENT_FORM['email'])
        # No other mail goes to an address nobody has confirmed
        self.client.post('/api/vitals/log/', READING, format='json')
        self.assertEqual(self.mail.call_count, 1)

        token = self.body().split('verify-email?token=')[1].split('"')[0]
        self.assertEqual(self.client.post('/api/auth/verify-email/', {'token': token + 'x'}, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/auth/verify-email/', {'token': token}, format='json').status_code, 200)
        user.refresh_from_db()
        self.assertIsNotNone(user.email_verified_at)
        self.client.post('/api/vitals/log/', READING, format='json')
        self.assertEqual(self.mail.call_count, 2)
        self.assertNotIn('120', self.body(1))

    def test_slow_or_broken_mail_does_not_break_the_app(self):
        self.mail.side_effect = requests.Timeout
        with self.assertLogs('api.mail', 'ERROR') as logs:
            self.assertEqual(self.client.post('/api/auth/register/', PATIENT_FORM, format='json').status_code, 201)
        self.assertNotIn(PATIENT_FORM['email'], ''.join(logs.output))
        self.assertEqual(self.mail.call_args.kwargs['timeout'], 10)

    @override_settings(SENDGRID_API_KEY='', DEBUG=False)
    def test_reset_links_are_not_printed_on_the_server(self):
        self.make_patient()
        with self.assertNoLogs('api', 'DEBUG'):
            with redirect_stdout(StringIO()) as printed:
                self.client.post('/api/auth/password-reset/', {'email': 'patient@example.com'}, format='json')
        self.assertEqual(printed.getvalue(), '')


class BookingTests(ApiTestCase):
    """28: only sensible bookings, statuses and links are saved."""

    def setUp(self):
        super().setUp()
        self.patient = self.make_patient()
        self.doctor = self.make_doctor()
        self.tomorrow = timezone.localdate() + timedelta(days=1)

    def book(self, user=None, **values):
        self.client.force_authenticate(user or self.patient)
        return self.client.post('/api/consultations/book/', {
            'doctor_id': self.doctor.id, 'consultation_type': 'virtual',
            'scheduled_date': str(self.tomorrow), 'scheduled_time': '10:00 AM', **values,
        }, format='json')

    def test_bad_bookings_are_refused(self):
        for values in (
            {'scheduled_date': '2020-01-01'}, {'scheduled_date': 'soon'}, {'scheduled_date': '2200-01-01'},
            {'scheduled_time': 'later'}, {'consultation_type': 'party'}, {'doctor_id': 9999},
            {'doctor_id': self.make_doctor('new', False).id},
        ):
            with self.subTest(values=values):
                self.assertEqual(self.book(**values).status_code, 400)
        self.assertEqual(Consultation.objects.count(), 0)

    def test_one_booking_per_time(self):
        self.assertEqual(self.book().status_code, 201)
        self.assertEqual(self.book().status_code, 409)
        self.assertEqual(self.book(self.make_patient('second')).status_code, 409)
        Consultation.objects.update(status='cancelled')
        self.assertEqual(self.book().status_code, 201)

    def test_doctor_updates_are_checked(self):
        booking = self.book().data['id']
        self.client.force_authenticate(self.doctor.user)
        url = f'/api/doctor/consultation/{booking}/update/'
        for values in ({'status': 'anything'}, {'session_link': 'javascript:alert(1)'}, {'session_link': 'http://example.com'}):
            self.assertEqual(self.client.patch(url, values, format='json').status_code, 400)
        response = self.client.patch(url, {'status': 'confirmed', 'session_link': 'https://meet.example.com/a'}, format='json')
        self.assertEqual(response.status_code, 200)


class AccessHistoryTests(ApiTestCase):
    """29: patients can see who opened their record."""

    def test_every_step_is_recorded(self):
        patient, doctor = self.make_patient(), self.make_doctor()
        self.client.force_authenticate(patient)
        token = self.client.post('/api/patient/share-link/').data['token']
        self.client.force_authenticate(doctor.user)
        link = self.client.post('/api/doctor/add-patient/', {'token': token}, format='json').data['id']
        self.client.get(f'/api/doctor/patients/{link}/record/')
        self.client.force_authenticate(patient)
        self.client.delete(f'/api/patient/doctors/{link}/')
        history = self.client.get('/api/patient/access-history/').data
        self.assertEqual([entry['action'] for entry in history], ['access_removed', 'record_viewed', 'access_granted'])
        self.assertEqual(history[0]['doctor_name'], 'John Doe')

        self.client.force_authenticate(self.make_patient('someone'))
        self.assertEqual(self.client.get('/api/patient/access-history/').data, [])

        doctor.user.delete()
        self.assertEqual(AccessLog.objects.filter(patient=patient, doctor_name='John Doe').count(), 3)


class AccountDeletionTests(ApiTestCase):
    """29: a user can ask for their account to be deleted. Only an admin deletes it."""

    def test_request_needs_the_password_and_can_be_taken_back(self):
        user = self.make_patient()
        self.login(user)
        url = '/api/auth/delete-account/'
        self.assertEqual(self.client.post(url, {'password': 'wrong'}, format='json').status_code, 400)
        self.assertTrue(self.client.post(url, {'password': PASSWORD}, format='json').data['user']['deletion_requested'])
        self.assertNotIn(user.email, json.dumps(self.emails()))
        self.assertTrue(User.objects.filter(pk=user.pk).exists())
        self.client.delete(url)
        self.assertEqual(AccountDeletionRequest.objects.count(), 0)


class PhotoTests(ApiTestCase):
    """30: photos are private, small and free of hidden data."""
    url = '/api/auth/profile/photo/'

    def upload(self, content, name='me.jpg'):
        return self.client.put(self.url, {'photo': SimpleUploadedFile(name, content)}, format='multipart')

    def image(self, size=(900, 600)):
        output = BytesIO()
        exif = Image.Exif()
        exif[0x010E] = 'secret place'
        Image.new('RGB', size, 'navy').save(output, 'JPEG', exif=exif)
        return output.getvalue()

    def test_photo_is_cleaned_and_private(self):
        self.login(self.make_patient())
        self.assertIn(b'secret place', self.image())
        response = self.upload(self.image())
        self.assertEqual(response.status_code, 200)
        photo = self.client.get(response.data['user']['profile_picture'])
        self.assertEqual(photo['Content-Type'], 'image/jpeg')
        self.assertNotIn(b'secret place', photo.content)
        self.assertEqual(Image.open(BytesIO(photo.content)).size, (256, 256))

        self.assertEqual(WebsiteClient().get(self.url).status_code, 401)
        other = WebsiteClient()
        self.login(self.make_patient('other'), client=other)
        self.assertEqual(other.get(self.url).status_code, 404)

        self.assertIsNone(self.client.delete(self.url).data['user']['profile_picture'])
        self.assertEqual(ProfilePhoto.objects.count(), 0)

    def test_other_files_are_refused(self):
        self.login(self.make_patient())
        for content in (b'<svg onload="alert(1)"/>', b'GIF89a', b'', b'x' * (5 * 1024 * 1024 + 1)):
            self.assertEqual(self.upload(content).status_code, 400)


class PrivateResponseTests(ApiTestCase):
    """31: health data is never cached."""

    def test_responses_are_not_stored(self):
        self.login(self.make_patient())
        self.assertIn('no-store', self.client.get('/api/vitals/history/')['Cache-Control'])
