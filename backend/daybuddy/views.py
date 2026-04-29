from django.db.models import Q
from django.utils import timezone
from rest_framework import filters, generics, permissions, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Booking, Buddy, Invitation, Review, RevokedToken, SafetyAlert, Post, PostLike, LikeNotification
from .buddies import ensure_buddies_for_all_users, ensure_buddy_profile
from .jwt import issue_access_token
from .serializers import (
    BookingCreateSerializer,
    BookingSerializer,
    BuddySerializer,
    InvitationCreateSerializer,
    InvitationRespondSerializer,
    InvitationSerializer,
    MyBuddyProfileSerializer,
    LoginSerializer,
    RegisterSerializer,
    ReviewSerializer,
    SOSInputSerializer,
    SafetyCheckinInputSerializer,
    PostSerializer,
    LikeNotificationSerializer,
)


# ─── Auth ─────────────────────────────────────────────────────────────────────


class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/  → { id, name, email, token }"""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(APIView):
    """POST /api/auth/login/  → { id, name, email, token }"""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]
        ensure_buddy_profile(user)

        return Response(
            {
                "id": user.pk,
                "name": user.get_full_name().strip() or user.email,
                "email": user.email,
                "token": issue_access_token(user_id=user.pk, email=user.email),
            }
        )


@api_view(["GET"])
@permission_classes([permissions.IsAuthenticated])
def me_view(request):
    """GET /api/auth/me/  → { id, name, email }"""
    user = request.user
    return Response(
        {
            "id": user.pk,
            "name": user.get_full_name().strip() or user.email,
            "email": user.email,
        }
    )


@api_view(["POST"])
@permission_classes([permissions.IsAuthenticated])
def logout_view(request):
    """POST /api/auth/logout/  → { ok: true } (blacklists current JWT jti)"""
    payload = request.auth if isinstance(request.auth, dict) else {}
    jti = payload.get("jti")
    if jti:
        RevokedToken.objects.get_or_create(jti=str(jti), defaults={"user": request.user})
    return Response({"ok": True})


class MyBuddyProfileView(generics.RetrieveUpdateAPIView):
    """
    GET/PATCH /api/profile/me/  → current user's Buddy profile
    """

    serializer_class = MyBuddyProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return ensure_buddy_profile(self.request.user)


# ─── Buddies ──────────────────────────────────────────────────────────────────


class BuddyListView(generics.ListAPIView):
    """
    GET /api/buddies/                    → all buddies
    GET /api/buddies/?category=sport     → filter by category
    GET /api/buddies/?search=m          → search by name/location/skills
    """

    queryset = Buddy.objects.all()
    serializer_class = BuddySerializer
    permission_classes = [permissions.AllowAny]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "role", "location", "skills"]
    ordering_fields = ["trust_score", "rating", "reviews_count"]
    ordering = ["-trust_score"]

    def get_queryset(self):
        if self.request.user and self.request.user.is_authenticated:
            ensure_buddies_for_all_users()

        qs = super().get_queryset()
        qs = qs.exclude(user__email="demo@daybuddy.kz").exclude(user__email__endswith="@daybuddy.local")
        qs = qs.exclude(user__is_staff=True).exclude(user__is_superuser=True)

        if self.request.user and self.request.user.is_authenticated:
            qs = qs.exclude(user=self.request.user)

        category = self.request.query_params.get("category")
        if category:
            qs = qs.filter(category=category)

        raw_verified = self.request.query_params.get("is_verified")
        if raw_verified is None:
            raw_verified = self.request.query_params.get("isVerified")

        if raw_verified is not None:
            value = str(raw_verified).strip().lower()
            if value in {"1", "true", "yes"}:
                qs = qs.filter(is_verified=True)
            elif value in {"0", "false", "no"}:
                qs = qs.filter(is_verified=False)

        return qs.distinct()


class BuddyDetailView(generics.RetrieveAPIView):
    """GET /api/buddies/:id/  → buddy profile"""

    queryset = Buddy.objects.all()
    serializer_class = BuddySerializer
    permission_classes = [permissions.AllowAny]


# ─── Invitations / Notifications ──────────────────────────────────────────────


ACTIVITY_TYPE_LABELS = {
    "outdoor": "Walk / hike",
    "sport": "Sports & fitness",
    "cultural": "Culture",
    "intellectual": "Languages / study",
    "board_games": "Board games",
}


def booking_status_for(date, time):
    now = timezone.localtime()
    if date < now.date():
        return "completed"
    if date == now.date() and time <= now.time():
        return "active"
    return "upcoming"


class InvitationListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/invitations/  → invitations (incoming and sent)
    POST /api/invitations/  → send an invitation by buddyId
    """

    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return (
            Invitation.objects.filter(Q(from_user=user) | Q(to_user=user))
            .select_related("from_user", "to_user", "sender_booking", "receiver_booking")
            .order_by("-created_at")
        )

    def get_serializer_class(self):
        return InvitationCreateSerializer if self.request.method == "POST" else InvitationSerializer

    def create(self, request, *args, **kwargs):
        serializer = InvitationCreateSerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        invitation = serializer.save()

        output = InvitationSerializer(invitation, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)


class InvitationRespondView(APIView):
    """
    POST /api/invitations/:id/respond/
    Body: { decision: "accept" | "decline", reason?: string }
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk: int):
        try:
            invitation = Invitation.objects.select_related("from_user", "to_user").get(pk=pk)
        except Invitation.DoesNotExist:
            return Response({"error": "Invitation not found"}, status=404)

        if invitation.to_user_id != request.user.id:
            return Response({"error": "Not allowed"}, status=403)

        if invitation.status != "pending":
            return Response({"error": "Invitation already responded"}, status=400)

        serializer = InvitationRespondSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        decision = serializer.validated_data["decision"]
        reason = (serializer.validated_data.get("reason") or "").strip()

        if decision == "accept":
            from_buddy = ensure_buddy_profile(invitation.from_user)
            to_buddy = ensure_buddy_profile(invitation.to_user)

            label = ACTIVITY_TYPE_LABELS.get(invitation.activity_type, invitation.activity_type)
            status_value = booking_status_for(invitation.date, invitation.time)

            sender_booking = invitation.sender_booking
            receiver_booking = invitation.receiver_booking

            if not sender_booking:
                sender_booking = Booking.objects.create(
                    user=invitation.from_user,
                    buddy=to_buddy,
                    activity=f"{label} with {to_buddy.name}",
                    activity_type=invitation.activity_type,
                    date=invitation.date,
                    time=invitation.time,
                    location=invitation.location,
                    status=status_value,
                )
            if not receiver_booking:
                receiver_booking = Booking.objects.create(
                    user=invitation.to_user,
                    buddy=from_buddy,
                    activity=f"{label} with {from_buddy.name}",
                    activity_type=invitation.activity_type,
                    date=invitation.date,
                    time=invitation.time,
                    location=invitation.location,
                    status=status_value,
                )

            invitation.status = "accepted"
            invitation.decline_reason = ""
            invitation.sender_booking = sender_booking
            invitation.receiver_booking = receiver_booking
            invitation.responded_at = timezone.now()
            invitation.save(
                update_fields=[
                    "status",
                    "decline_reason",
                    "sender_booking",
                    "receiver_booking",
                    "responded_at",
                ]
            )
        else:
            invitation.status = "declined"
            invitation.decline_reason = reason
            invitation.responded_at = timezone.now()
            invitation.save(update_fields=["status", "decline_reason", "responded_at"])

        output = InvitationSerializer(invitation, context={"request": request})
        return Response(output.data)


# ─── Bookings ─────────────────────────────────────────────────────────────────


class BookingListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/bookings/  → current user's bookings
    POST /api/bookings/  → create a booking
    """

    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        return BookingCreateSerializer if self.request.method == "POST" else BookingSerializer

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related("buddy")

    def create(self, request, *args, **kwargs):
        serializer = BookingCreateSerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        booking = serializer.save()

        output = BookingSerializer(booking, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)


class BookingDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH /api/bookings/:id/"""

    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user)


# ─── Safety ───────────────────────────────────────────────────────────────────


class SafetyCheckinView(APIView):
    """
    POST /api/safety/checkin/
    Body: { bookingId, safe: true|false }
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = SafetyCheckinInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking_id = serializer.validated_data["bookingId"]
        safe = serializer.validated_data["safe"]

        try:
            booking = Booking.objects.get(pk=booking_id, user=request.user)
        except Booking.DoesNotExist:
            return Response({"error": "Booking not found"}, status=404)

        SafetyAlert.objects.create(
            booking=booking,
            type="checkin",
            resolved=True,
        )

        if not safe:
            SafetyAlert.objects.create(booking=booking, type="sos")
            booking.status = "active"
            booking.save(update_fields=["status"])

        booking.checkin_done = True
        booking.save(update_fields=["checkin_done"])

        return Response({"ok": True, "safe": safe})


class SOSView(APIView):
    """
    POST /api/safety/sos/
    Body: { bookingId }
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = SOSInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking_id = serializer.validated_data["bookingId"]

        try:
            booking = Booking.objects.get(pk=booking_id, user=request.user)
        except Booking.DoesNotExist:
            return Response({"error": "Booking not found"}, status=404)

        alert = SafetyAlert.objects.create(booking=booking, type="sos")
        return Response({"ok": True, "alertId": alert.pk}, status=201)


# ─── Reviews ──────────────────────────────────────────────────────────────────


class ReviewCreateView(generics.CreateAPIView):
    """POST /api/reviews/  → leave a post-meetup review"""

    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]


class BuddyReviewsView(generics.ListAPIView):
    """GET /api/buddies/:id/reviews/  → buddy reviews"""

    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            Review.objects.filter(booking__buddy_id=self.kwargs["pk"])
            .select_related("author")
            .order_by("-created_at")
        )

class PostListCreateView(generics.ListCreateAPIView):
    serializer_class = PostSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_queryset(self):
        qs = Post.objects.all().select_related("author").order_by("-created_at")

        buddy_id_raw = (
            self.request.query_params.get("buddyId")
            or self.request.query_params.get("buddy_id")
        )
        author_id_raw = (
            self.request.query_params.get("authorId")
            or self.request.query_params.get("author_id")
        )

        if buddy_id_raw:
            try:
                buddy_id = int(str(buddy_id_raw).strip())
            except (TypeError, ValueError):
                buddy_id = None
            if buddy_id:
                qs = qs.filter(author__buddy_profile__id=buddy_id)
        elif author_id_raw:
            try:
                author_id = int(str(author_id_raw).strip())
            except (TypeError, ValueError):
                author_id = None
            if author_id:
                qs = qs.filter(author_id=author_id)

        return qs

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class PostDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PostSerializer

    def get_permissions(self):
        if self.request.method in {"PATCH", "PUT", "DELETE"}:
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_queryset(self):
        qs = Post.objects.all().select_related("author")
        if self.request.method in {"PATCH", "PUT", "DELETE"}:
            return qs.filter(author=self.request.user)
        return qs


class PostLikeToggleView(APIView):
    """POST /api/posts/:id/like/ toggles like for current user."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk: int):
        try:
            post = Post.objects.select_related("author").get(pk=pk)
        except Post.DoesNotExist:
            return Response({"error": "Post not found"}, status=404)

        user = request.user
        existing = PostLike.objects.filter(post=post, user=user).first()

        if existing:
            existing.delete()
            liked = False
            LikeNotification.objects.filter(to_user=post.author, from_user=user, post=post).delete()
        else:
            PostLike.objects.create(post=post, user=user)
            liked = True
            if post.author_id != user.id:
                LikeNotification.objects.get_or_create(
                    to_user=post.author,
                    from_user=user,
                    post=post,
                    defaults={"read": False},
                )

        return Response(
            {
                "postId": post.id,
                "likedByMe": liked,
                "likesCount": PostLike.objects.filter(post=post).count(),
            }
        )


class LikeNotificationListView(generics.ListAPIView):
    """GET /api/notifications/likes/  → list of like notifications for current user."""

    serializer_class = LikeNotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return (
            LikeNotification.objects.filter(to_user=self.request.user)
            .select_related("from_user", "to_user", "post")
            .order_by("-created_at")
        )
