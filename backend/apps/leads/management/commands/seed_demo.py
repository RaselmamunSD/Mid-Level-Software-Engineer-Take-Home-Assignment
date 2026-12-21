"""Management command to seed 10 realistic B2B leads with AI analyses and notifications."""
from datetime import timedelta
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.ai_analysis.models import AICategory, LeadAnalysis
from apps.leads.models import Lead, LeadStatus
from apps.notifications.models import Notification, NotificationStatus, NotificationType

User = get_user_model()

DEMO_LEADS = [
    {
        "name": "Elena Rostova",
        "email": "elena.rostova@novatech.io",
        "phone": "+1 (415) 890-2311",
        "company": "NovaTech Solutions",
        "status": LeadStatus.QUALIFIED,
        "days_ago": 11,
        "message": "We are migrating 350 sales reps from a legacy CRM and need enterprise SSO, AI scoring, and onboarding within 30 days. Budget is approved.",
        "analysis": {
            "category": AICategory.HOT,
            "score": 95,
            "summary": "Enterprise prospect with approved budget seeking 350-seat CRM migration within 30 days.",
            "recommended_action": "Assign senior AE and send enterprise security + pricing deck within 4 hours.",
            "reasoning": "Explicit seat count, approved budget, and urgent 30-day timeline indicate high purchase intent.",
        },
        "notification": True,
    },
    {
        "name": "Marcus Vance",
        "email": "mvance@apexlogistics.com",
        "phone": "+1 (312) 445-8820",
        "company": "Apex Global Logistics",
        "status": LeadStatus.QUALIFIED,
        "days_ago": 9,
        "message": "Our VP of Sales asked us to evaluate automated lead qualification tools for Q1. Looking for a live demo next Tuesday for 80 users.",
        "analysis": {
            "category": AICategory.HOT,
            "score": 89,
            "summary": "VP-sponsored evaluation for 80 users with a concrete demo request for next Tuesday.",
            "recommended_action": "Confirm Tuesday demo slot and prepare logistics case study.",
            "reasoning": "Executive sponsorship, defined team size, and immediate demo request.",
        },
        "notification": True,
    },
    {
        "name": "Priya Nair",
        "email": "priya@finscale.ai",
        "phone": "+44 20 7946 0821",
        "company": "FinScale Analytics",
        "status": LeadStatus.CONTACTED,
        "days_ago": 8,
        "message": "Interested in integrating your REST API with our HubSpot webhooks. Can you share API rate limits and annual pricing tiers?",
        "analysis": {
            "category": AICategory.HOT,
            "score": 82,
            "summary": "Technical buyer asking about API integration, rate limits, and annual pricing.",
            "recommended_action": "Send Swagger/OpenAPI docs link and schedule a solutions engineer call.",
            "reasoning": "Specific technical integration questions paired with annual pricing inquiry.",
        },
        "notification": False,
    },
    {
        "name": "Daniel Kim",
        "email": "dkim@horizonhealth.org",
        "phone": "+1 (646) 512-9044",
        "company": "Horizon Health Systems",
        "status": LeadStatus.NEW,
        "days_ago": 6,
        "message": "We handle ~1,200 inbound patient partnership inquiries monthly and want to automate triage. What compliance options do you support?",
        "analysis": {
            "category": AICategory.HOT,
            "score": 84,
            "summary": "High-volume healthcare organization looking to automate triage for 1,200 monthly leads.",
            "recommended_action": "Respond within 24 hours with security architecture overview and discovery call link.",
            "reasoning": "High monthly volume and clear operational pain point.",
        },
        "notification": False,
    },
    {
        "name": "Sophia Lindqvist",
        "email": "sophia@nordiccloud.se",
        "phone": "+46 8 501 240 19",
        "company": "NordicCloud AB",
        "status": LeadStatus.CONTACTED,
        "days_ago": 5,
        "message": "We are comparing three lead management platforms for our 25-person BDR team. Planning to decide by the end of next month.",
        "analysis": {
            "category": AICategory.WARM,
            "score": 68,
            "summary": "25-person BDR team actively comparing three vendors with a 4-6 week decision window.",
            "recommended_action": "Send comparison checklist and offer a 14-day guided pilot.",
            "reasoning": "Active evaluation in progress, though competitive and medium-term timeline.",
        },
        "notification": False,
    },
    {
        "name": "Lucas Moreau",
        "email": "l.moreau@atelierdesign.fr",
        "phone": "+33 1 42 68 55 10",
        "company": "Atelier Digital",
        "status": LeadStatus.NEW,
        "days_ago": 4,
        "message": "Could your system notify our Slack or sales inbox when a lead is marked Qualified? We currently track everything in spreadsheets.",
        "analysis": {
            "category": AICategory.WARM,
            "score": 63,
            "summary": "Agency looking to move off spreadsheets and automate qualified-lead notifications.",
            "recommended_action": "Share a short walkthrough video highlighting Resend alerts and AI scoring.",
            "reasoning": "Clear workflow need, but budget and seat count are not yet specified.",
        },
        "notification": False,
    },
    {
        "name": "Hannah Abbott",
        "email": "habbott@veritaslegal.co.uk",
        "phone": "+44 20 7946 0399",
        "company": "Veritas Legal Partners",
        "status": LeadStatus.QUALIFIED,
        "days_ago": 3,
        "message": "We need a centralized intake dashboard for 40 partners with role-based permissions and audit logs. Ready to review contract terms.",
        "analysis": {
            "category": AICategory.HOT,
            "score": 91,
            "summary": "40-partner law firm ready to review contract terms for a centralized intake system.",
            "recommended_action": "Send MSA/SLA agreement and schedule legal/procurement kickoff.",
            "reasoning": "Contract-ready stage with clear user count and feature requirements.",
        },
        "notification": True,
    },
    {
        "name": "Carlos Mendez",
        "email": "carlos@solarisenergy.mx",
        "phone": "+52 55 4160 8812",
        "company": "Solaris Energy",
        "status": LeadStatus.CONTACTED,
        "days_ago": 2,
        "message": "Just exploring AI lead scoring options for our regional solar sales team. Probably won't implement until Q3.",
        "analysis": {
            "category": AICategory.WARM,
            "score": 52,
            "summary": "Early-stage exploration for regional solar sales team targeting Q3 rollout.",
            "recommended_action": "Enroll in monthly product update sequence and check back in 4 weeks.",
            "reasoning": "Relevant B2B fit, but distant timeline (Q3) and exploratory tone.",
        },
        "notification": False,
    },
    {
        "name": "Owen Mercer",
        "email": "owen.mercer@freelancehub.net",
        "phone": "",
        "company": "FreelanceHub",
        "status": LeadStatus.CLOSED,
        "days_ago": 1,
        "message": "Looking for a completely free forever tool for a solo project with 5 leads per month.",
        "analysis": {
            "category": AICategory.COLD,
            "score": 22,
            "summary": "Solo user seeking a free tool for minimal monthly volume (5 leads/month).",
            "recommended_action": "Send self-serve documentation link; no sales follow-up required.",
            "reasoning": "No commercial budget and very low volume.",
        },
        "notification": False,
    },
    {
        "name": "Mia Chen",
        "email": "mia.chen@kinetixrobotics.com",
        "phone": "+1 (206) 774-1920",
        "company": "Kinetix Robotics",
        "status": LeadStatus.NEW,
        "days_ago": 0,
        "message": "Hi team, we just raised our Series B and are scaling our outbound + inbound sales ops. Would love to see how Gemini AI scores enterprise leads.",
        "analysis": {
            "category": AICategory.HOT,
            "score": 87,
            "summary": "Recently funded Series B robotics company scaling sales operations and interested in AI scoring.",
            "recommended_action": "Reach out today to schedule an executive demo.",
            "reasoning": "Fresh Series B funding signals strong budget and immediate scaling needs.",
        },
        "notification": False,
    },
]


class Command(BaseCommand):
    help = "Seed 10 realistic B2B leads with AI analyses and notification logs."

    def handle(self, *args, **options):
        admin_user = User.objects.filter(is_superuser=True).first() or User.objects.first()
        if not admin_user:
            admin_user = User.objects.create_superuser(
                email="admin@leadflow.ai",
                password="Admin@12345",
                full_name="System Admin",
            )

        now = timezone.now()
        created_count = 0

        for item in DEMO_LEADS:
            lead, created = Lead.objects.get_or_create(
                email=item["email"],
                defaults={
                    "name": item["name"],
                    "phone": item["phone"],
                    "company": item["company"],
                    "message": item["message"],
                    "status": item["status"],
                    "created_by": admin_user,
                },
            )
            if not created:
                continue

            created_count += 1
            target_time = now - timedelta(days=item["days_ago"], hours=2)
            Lead.objects.filter(pk=lead.pk).update(created_at=target_time, updated_at=target_time)

            analysis_data = item["analysis"]
            analysis = LeadAnalysis.objects.create(
                lead=lead,
                category=analysis_data["category"],
                score=analysis_data["score"],
                summary=analysis_data["summary"],
                recommended_action=analysis_data["recommended_action"],
                reasoning=analysis_data["reasoning"],
                provider="gemini",
                model_name="gemini-3.5-flash-lite",
            )
            LeadAnalysis.objects.filter(pk=analysis.pk).update(created_at=target_time)

            if item["notification"]:
                notif = Notification.objects.create(
                    lead=lead,
                    notification_type=NotificationType.LEAD_QUALIFIED,
                    recipient="sales@example.com",
                    status=NotificationStatus.SENT,
                    provider_message_id=f"re_demo_{lead.id:04d}",
                )
                Notification.objects.filter(pk=notif.pk).update(created_at=target_time)

        self.stdout.write(
            self.style.SUCCESS(f"Seeded {created_count} professional leads (total leads: {Lead.objects.count()}).")
        )
