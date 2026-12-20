from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AuthenticationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="agent@example.com",
            password="StrongPassword123!",
            full_name="Sales Agent",
        )
        self.login_url = reverse("auth-login")
        self.refresh_url = reverse("auth-refresh")
        self.logout_url = reverse("auth-logout")
        self.me_url = reverse("auth-me")

    def test_login_returns_jwt_tokens_and_user(self):
        response = self.client.post(
            self.login_url,
            {"email": "agent@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "agent@example.com")

    def test_login_rejects_invalid_credentials(self):
        response = self.client.post(
            self.login_url,
            {"email": "agent@example.com", "password": "WrongPassword"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_protected_endpoint_requires_authentication(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_token_refresh_and_logout_blacklist(self):
        login_res = self.client.post(
            self.login_url,
            {"email": "agent@example.com", "password": "StrongPassword123!"},
            format="json",
        )
        access = login_res.data["access"]
        refresh = login_res.data["refresh"]

        # Refresh works
        refresh_res = self.client.post(self.refresh_url, {"refresh": refresh}, format="json")
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        new_refresh = refresh_res.data["refresh"]

        # Logout blacklists the active refresh token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        logout_res = self.client.post(self.logout_url, {"refresh": new_refresh}, format="json")
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

        # Reusing blacklisted refresh token fails
        reuse_res = self.client.post(self.refresh_url, {"refresh": new_refresh}, format="json")
        self.assertEqual(reuse_res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_password_reset_request_and_confirm(self):
        reset_req_url = reverse("auth-password-reset")
        reset_confirm_url = reverse("auth-password-reset-confirm")

        # Requesting reset for unknown email still returns 200 to prevent enumeration
        unknown_res = self.client.post(reset_req_url, {"email": "nobody@example.com"}, format="json")
        self.assertEqual(unknown_res.status_code, status.HTTP_200_OK)

        # Requesting reset for existing user returns 200
        req_res = self.client.post(reset_req_url, {"email": "agent@example.com"}, format="json")
        self.assertEqual(req_res.status_code, status.HTTP_200_OK)

        # Confirm reset with valid uid & token
        uid = urlsafe_base64_encode(force_bytes(self.user.pk))
        token = default_token_generator.make_token(self.user)
        confirm_res = self.client.post(
            reset_confirm_url,
            {"uid": uid, "token": token, "new_password": "NewStrongPassword99!"},
            format="json",
        )
        self.assertEqual(confirm_res.status_code, status.HTTP_200_OK)

        # User can log in with the new password
        login_res = self.client.post(
            self.login_url,
            {"email": "agent@example.com", "password": "NewStrongPassword99!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
