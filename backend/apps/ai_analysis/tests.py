import json
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
import httpx
from rest_framework import status
from rest_framework.test import APITestCase

from apps.ai_analysis.models import LeadAnalysis
from apps.leads.models import Lead

User = get_user_model()


class AIAnalysisTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="ai@example.com", password="Password123!")
        self.client.force_authenticate(user=self.user)
        self.lead = Lead.objects.create(
            name="Enterprise Buyer",
            email="buyer@corp.com",
            company="Corp Inc",
            message="We need 500 licenses deployed by Q2.",
            created_by=self.user,
        )

    @override_settings(GEMINI_API_KEY="test-gemini-key", GEMINI_MODEL="gemini-2.5-flash")
    @patch("apps.ai_analysis.services.httpx.Client")
    def test_analyze_lead_validates_and_persists_structured_json(self, mock_client_cls):
        ai_payload = {
            "category": "Hot",
            "score": 91,
            "summary": "Enterprise buyer seeking 500 licenses by Q2.",
            "recommended_action": "Schedule a discovery call within 24 hours.",
            "reasoning": "Explicit volume requirement and near-term timeline.",
        }
        mock_response = MagicMock()
        mock_response.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": json.dumps(ai_payload)}]}}]
        }
        mock_response.raise_for_status.return_value = None
        mock_client = mock_client_cls.return_value.__enter__.return_value
        mock_client.post.return_value = mock_response

        url = reverse("lead-analyze", args=[self.lead.id])
        res = self.client.post(url, {"force": False}, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertFalse(res.data["reused_cached"])
        self.assertEqual(res.data["analysis"]["category"], "Hot")
        self.assertEqual(res.data["analysis"]["score"], 91)
        self.assertEqual(LeadAnalysis.objects.filter(lead=self.lead).count(), 1)

        # Second call without force=True reuses cached analysis without calling Gemini again
        res2 = self.client.post(url, {"force": False}, format="json")
        self.assertEqual(res2.status_code, status.HTTP_200_OK)
        self.assertTrue(res2.data["reused_cached"])
        self.assertEqual(mock_client.post.call_count, 1)

        # Call with force=True triggers a new analysis and preserves history
        res3 = self.client.post(url, {"force": True}, format="json")
        self.assertEqual(res3.status_code, status.HTTP_201_CREATED)
        self.assertEqual(LeadAnalysis.objects.filter(lead=self.lead).count(), 2)

    @override_settings(GEMINI_API_KEY="test-gemini-key")
    @patch("apps.ai_analysis.services.httpx.Client")
    def test_invalid_ai_json_schema_is_rejected(self, mock_client_cls):
        bad_payload = {"category": "InvalidCategory", "score": 150}
        mock_response = MagicMock()
        mock_response.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": json.dumps(bad_payload)}]}}]
        }
        mock_response.raise_for_status.return_value = None
        mock_client_cls.return_value.__enter__.return_value.post.return_value = mock_response

        url = reverse("lead-analyze", args=[self.lead.id])
        res = self.client.post(url, {"force": True}, format="json")
        self.assertEqual(res.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(res.data["code"], "invalid_response")
        self.assertEqual(LeadAnalysis.objects.count(), 0)

    @override_settings(GEMINI_API_KEY="test-gemini-key")
    @patch("apps.ai_analysis.services.httpx.Client")
    def test_ai_timeout_does_not_block_lead_creation(self, mock_client_cls):
        mock_client_cls.return_value.__enter__.return_value.post.side_effect = httpx.TimeoutException(
            "Timed out"
        )
        res = self.client.post(
            reverse("lead-list"),
            {
                "name": "Resilient Lead",
                "email": "resilient@example.com",
                "message": "Please send pricing details.",
                "analyze_with_ai": True,
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("ai_warning", res.data)
        self.assertTrue(Lead.objects.filter(email="resilient@example.com").exists())
