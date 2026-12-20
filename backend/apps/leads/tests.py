from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.ai_analysis.models import AICategory, LeadAnalysis
from apps.leads.models import Lead, LeadStatus

User = get_user_model()


class LeadAndDashboardTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="owner@example.com", password="Password123!")
        self.other_user = User.objects.create_user(email="other@example.com", password="Password123!")
        self.client.force_authenticate(user=self.user)
        self.list_url = reverse("lead-list")

    def test_create_and_retrieve_lead(self):
        payload = {
            "name": "Sarah Connor",
            "email": "sarah@skynet.io",
            "phone": "+1 555 010 9988",
            "company": "Cyberdyne",
            "message": "Looking for an enterprise license for 200 seats.",
            "status": "New",
        }
        res = self.client.post(self.list_url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["email"], "sarah@skynet.io")

        detail_url = reverse("lead-detail", args=[res.data["id"]])
        detail_res = self.client.get(detail_url)
        self.assertEqual(detail_res.status_code, status.HTTP_200_OK)
        self.assertEqual(detail_res.data["company"], "Cyberdyne")

    def test_duplicate_email_validation(self):
        Lead.objects.create(
            name="Existing Lead",
            email="dup@example.com",
            message="Initial inquiry message.",
            created_by=self.user,
        )
        res = self.client.post(
            self.list_url,
            {
                "name": "Another Lead",
                "email": "DUP@example.com",
                "message": "Second inquiry message.",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalid_phone_and_short_message_validation(self):
        res = self.client.post(
            self.list_url,
            {
                "name": "Test User",
                "email": "valid@example.com",
                "phone": "abc",
                "message": "hi",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_non_owner_cannot_modify_or_delete_other_users_lead(self):
        other_lead = Lead.objects.create(
            name="Other Lead",
            email="otherlead@example.com",
            message="Inquiry from another owner.",
            created_by=self.other_user,
        )
        detail_url = reverse("lead-detail", args=[other_lead.id])
        patch_res = self.client.patch(detail_url, {"status": "Contacted"}, format="json")
        self.assertEqual(patch_res.status_code, status.HTTP_403_FORBIDDEN)

        del_res = self.client.delete(detail_url)
        self.assertEqual(del_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_search_filter_and_dashboard_calculations(self):
        lead1 = Lead.objects.create(
            name="Alice Enterprise",
            email="alice@acme.com",
            company="Acme",
            message="Ready to buy enterprise tier.",
            status=LeadStatus.NEW,
            created_by=self.user,
        )
        lead2 = Lead.objects.create(
            name="Bob Startup",
            email="bob@startup.io",
            company="Startup",
            message="Just browsing pricing.",
            status=LeadStatus.CONTACTED,
            created_by=self.user,
        )
        LeadAnalysis.objects.create(
            lead=lead1,
            category=AICategory.HOT,
            score=92,
            summary="High intent",
            recommended_action="Call today",
            reasoning="Clear budget and urgency",
        )
        LeadAnalysis.objects.create(
            lead=lead2,
            category=AICategory.COLD,
            score=25,
            summary="Low intent",
            recommended_action="Add to newsletter",
            reasoning="Exploratory only",
        )

        # Filter by ai_category=Hot
        filter_res = self.client.get(self.list_url, {"ai_category": "Hot"})
        self.assertEqual(filter_res.status_code, status.HTTP_200_OK)
        self.assertEqual(filter_res.data["count"], 1)
        self.assertEqual(filter_res.data["results"][0]["email"], "alice@acme.com")

        # Search by company
        search_res = self.client.get(self.list_url, {"search": "Startup"})
        self.assertEqual(search_res.data["count"], 1)

        # Dashboard stats
        stats_res = self.client.get(reverse("dashboard-stats"))
        self.assertEqual(stats_res.status_code, status.HTTP_200_OK)
        self.assertEqual(stats_res.data["total_leads"], 2)
        self.assertEqual(stats_res.data["new_leads"], 1)
        self.assertEqual(stats_res.data["contacted_leads"], 1)
        self.assertEqual(stats_res.data["hot_leads"], 1)
        self.assertEqual(stats_res.data["cold_leads"], 1)

        # Dashboard charts
        charts_res = self.client.get(reverse("dashboard-charts"))
        self.assertEqual(charts_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(charts_res.data["creation_trends"]), 14)
