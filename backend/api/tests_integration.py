from api.testing import PASSWORD, PATIENT_FORM, ApiTestCase, User


class AuthIntegrationTests(ApiTestCase):
    register_url = '/api/auth/register/'
    login_url = '/api/auth/login/'

    def test_register_success(self):
        response = self.client.post(self.register_url, PATIENT_FORM, format='json')
        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email='newpatient@example.com')
        self.assertTrue(hasattr(user, 'patient_profile'))
        self.assertTrue(self.mail.called)

    def test_register_duplicate_email_fails(self):
        self.assertEqual(self.client.post(self.register_url, PATIENT_FORM, format='json').status_code, 201)
        response = self.client.post(self.register_url, PATIENT_FORM, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('email', response.data)

    def test_register_missing_required_field_fails(self):
        form = {key: value for key, value in PATIENT_FORM.items() if key != 'password'}
        response = self.client.post(self.register_url, form, format='json')
        self.assertEqual(response.status_code, 400)
        self.assertIn('password', response.data)

    def test_login_success(self):
        user = User.objects.create_user('loginuser', 'login@example.com', PASSWORD)
        response = self.login(user)
        self.assertEqual(response.data['user']['email'], 'login@example.com')

    def test_login_wrong_password_fails(self):
        User.objects.create_user('loginuser2', 'wrongpass@example.com', PASSWORD)
        response = self.client.post(self.login_url, {'email': 'wrongpass@example.com', 'password': PASSWORD + 'x'}, format='json')
        self.assertEqual(response.status_code, 401)
