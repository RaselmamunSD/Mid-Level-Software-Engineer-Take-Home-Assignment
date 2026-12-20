"""Authentication API views."""
import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from drf_spectacular.utils import extend_schema
import httpx
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenRefreshView

from .serializers import (
    LoginSerializer,
    LogoutSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    UserSerializer,
)

logger = logging.getLogger(__name__)
User = get_user_model()


class LoginView(APIView):
    """Authenticate with email and password to receive JWT access & refresh tokens."""

    permission_classes = [permissions.AllowAny]
    serializer_class = LoginSerializer

    @extend_schema(request=LoginSerializer, responses={200: UserSerializer})
    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        return Response(serializer.validated_data, status=status.HTTP_200_OK)


class RefreshView(TokenRefreshView):
    """Refresh an expired JWT access token."""

    permission_classes = [permissions.AllowAny]


class LogoutView(APIView):
    """Invalidate the provided refresh token."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = LogoutSerializer

    @extend_schema(request=LogoutSerializer, responses={200: None})
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Successfully logged out."}, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    """Register a new user account."""

    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer


class MeView(generics.RetrieveUpdateAPIView):
    """Retrieve or update the currently authenticated user's profile."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class PasswordResetRequestView(APIView):
    """Send a password reset link if an account with the given email exists."""

    permission_classes = [permissions.AllowAny]
    serializer_class = PasswordResetRequestSerializer

    @extend_schema(request=PasswordResetRequestSerializer, responses={200: None})
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]

        response_payload: dict[str, str] = {
            "detail": "If an account with that email exists, a password reset link has been sent."
        }

        user = User.objects.filter(email=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:5173").rstrip("/")
            reset_url = f"{frontend_url}/reset-password?uid={uid}&token={token}"

            api_key = getattr(settings, "RESEND_API_KEY", "").strip()
            from_email = getattr(settings, "RESEND_FROM_EMAIL", "LeadFlow AI <onboarding@resend.dev>").strip()
            if api_key and api_key != "your-resend-api-key":
                try:
                    with httpx.Client(timeout=15) as client:
                        res = client.post(
                            "https://api.resend.com/emails",
                            headers={
                                "Authorization": f"Bearer {api_key}",
                                "Content-Type": "application/json",
                            },
                            json={
                                "from": from_email,
                                "to": [user.email],
                                "subject": "Reset your LeadFlow AI password",
                                "html": (
                                    "<p>We received a request to reset your LeadFlow AI password.</p>"
                                    f'<p><a href="{reset_url}">Click here to reset your password</a></p>'
                                    "<p>If you did not request this, you can safely ignore this email.</p>"
                                ),
                                "text": f"Reset your LeadFlow AI password: {reset_url}",
                            },
                        )
                        res.raise_for_status()
                except httpx.HTTPError as exc:
                    logger.warning("Failed to send password reset email via Resend: %s", exc)
            else:
                logger.info("Password reset link generated for %s: %s", user.email, reset_url)
                if settings.DEBUG:
                    response_payload["dev_reset_url"] = reset_url

        return Response(response_payload, status=status.HTTP_200_OK)


class PasswordResetConfirmView(APIView):
    """Confirm a password reset using uid, token, and new_password."""

    permission_classes = [permissions.AllowAny]
    serializer_class = PasswordResetConfirmSerializer

    @extend_schema(request=PasswordResetConfirmSerializer, responses={200: None})
    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Password has been reset successfully. You can now sign in."},
            status=status.HTTP_200_OK,
        )
