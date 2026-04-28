
from django.urls import path

from .views import (
    BookingDetailView,
    BookingListCreateView,
    BuddyDetailView,
    BuddyListView,
    BuddyReviewsView,
    InvitationListCreateView,
    InvitationRespondView,
    LoginView,
    logout_view,
    me_view,
    MyBuddyProfileView,
    RegisterView,
    ReviewCreateView,
    SOSView,
    SafetyCheckinView,
    PostListCreateView,
    PostDetailView,
    PostLikeToggleView,
    LikeNotificationListView,
)

urlpatterns = [
    # ── Auth ──────────────────────────────────────────
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/me/", me_view, name="auth-me"),
    path("auth/logout/", logout_view, name="auth-logout"),
    # ── Profile ───────────────────────────────────────
    path("profile/me/", MyBuddyProfileView.as_view(), name="profile-me"),
    # ── Invitations / Notifications ───────────────────
    path("invitations/", InvitationListCreateView.as_view(), name="invitation-list-create"),
    path("invitations/<int:pk>/respond/", InvitationRespondView.as_view(), name="invitation-respond"),
    # ── Buddies ───────────────────────────────────────
    path("buddies/", BuddyListView.as_view(), name="buddy-list"),
    path("buddies/<int:pk>/", BuddyDetailView.as_view(), name="buddy-detail"),
    path("buddies/<int:pk>/reviews/", BuddyReviewsView.as_view(), name="buddy-reviews"),
    # ── Bookings ──────────────────────────────────────
    path("bookings/", BookingListCreateView.as_view(), name="booking-list-create"),
    path("bookings/<int:pk>/", BookingDetailView.as_view(), name="booking-detail"),
    # ── Safety ────────────────────────────────────────
    path("safety/checkin/", SafetyCheckinView.as_view(), name="safety-checkin"),
    path("safety/sos/", SOSView.as_view(), name="safety-sos"),
    # ── Reviews ───────────────────────────────────────
    path("reviews/", ReviewCreateView.as_view(), name="review-create"),
    path("posts/", PostListCreateView.as_view(), name="post-list-create"),
    path("posts/<int:pk>/", PostDetailView.as_view(), name="post-detail"),
    path("posts/<int:pk>/like/", PostLikeToggleView.as_view(), name="post-like-toggle"),
    path("notifications/likes/", LikeNotificationListView.as_view(), name="like-notifications"),
]
