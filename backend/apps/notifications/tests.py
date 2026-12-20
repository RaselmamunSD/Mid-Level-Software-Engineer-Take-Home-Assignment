from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
import httpx
from rest_framework import status
from rest_framework.test import APITestCase

from apps.leads.models import Lead, LeadStatus
from apps.notifications.models import Notification, NotificationStatus

User = get_user_model()


class NotificationIntegrationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="sales@example.com", password="Password123!")
        self.client.force_authenticate(user=self.user)
        self.lead = Lead.objects.create(
            name="Qualified Prospect",
            email="prospect@company.com",
            company="Company LLC",
            message="We want to sign an annual contract.",
            status=LeadStatus.NEW,
            created_by=self.user,
        )
        self.detail_url = reverse("lead-detail", args=[self.lead.id])

    @override_settings(RESEND_API_KEY="re_test_key", SALES_TEAM_EMAIL="team@company.com")
    @patch("apps.notifications.services.httpx.Client")
    def test_resend_sent_once_when_transitioning_to_qualified(self, mock_client_cls):
        mock_response = MagicMock()
        mock_response.json.return_value = {"id": "email_12345"}
        mock_response.raise_for_status.return_value = None
        mock_client = mock_client_cls.return_value.__enter__.return_value
        mock_client.post.return_value = mock_response

        # Transition New -> Qualified triggers Resend
        res = self.client.patch(self.detail_url, {"status": "Qualified"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_client.post.call_count, 1)

        notif = Notification.objects.get(lead=self.lead)
        self.assertEqual(notif.status, NotificationStatus.SENT)
        self.assertEqual(notif.provider_message_id, "email_12345")

        # Saving Qualified again without status transition does NOT resend
        res2 = self.client.patch(
            self.detail_url,
            {"status": "Qualified", "company": "Company Updated"},
            format="json",
        )
        self.assertEqual(res2.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_client.post.call_count, 1)
        self.assertEqual(Notification.objects.filter(lead=self.lead).count(), 1)

    @override_settings(RESEND_API_KEY="re_test_key", SALES_TEAM_EMAIL="team@company.com")
    @patch("apps.notifications.services.httpx.Client")
    def test_resend_failure_is_recorded_without_blocking_lead_update(self, mock_client_cls):
        mock_client_cls.return_value.__enter__.return_value.post.side_effect = httpx.ConnectError(
            "Connection refused"
        )

        res = self.client.patch(self.detail_url, {"status": "Qualified"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        self.lead.refresh_from_db()
        self.assertEqual(self.lead.status, LeadStatus.QUALIFIED)

        notif = Notification.objects.get(lead=self.lead)
        self.assertEqual(notif.status, NotificationStatus.FAILED)
        self.assertTrue(notif.error_message)
