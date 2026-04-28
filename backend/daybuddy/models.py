
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.core.validators import MaxValueValidator, MinValueValidator


class User(AbstractUser):
    
    email = models.EmailField(unique=True)
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]


class Buddy(models.Model):

    CATEGORY_CHOICES = [
        ("sport", "Sport"),
        ("intellect", "Intellect"),
        ("culture", "Culture"),
        ("outdoor", "Outdoor"),
    ]

    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="buddy_profile"
    )
    name = models.CharField(max_length=120)
    role = models.CharField(max_length=200)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    emoji = models.CharField(max_length=10, default="🙂")
    age = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(16), MaxValueValidator(100)],
    )
    about = models.TextField()
    skills = models.JSONField(default=list)  # ["Running", "Hiking", ...]
    trust_score = models.PositiveSmallIntegerField(default=50)  # 0–100
    is_verified = models.BooleanField(default=False)
    activity_type = models.CharField(max_length=50)
    # 1–100 score derived from post-meetup reviews
    rating = models.DecimalField(max_digits=5, decimal_places=1, default=50.0)
    reviews_count = models.PositiveIntegerField(default=0)
    location = models.CharField(max_length=120)

    class Meta:
        ordering = ["-trust_score"]

    def __str__(self):
        return f"{self.name} (score={self.trust_score})"


class Booking(models.Model):

    STATUS_CHOICES = [
        ("active", "Active"),
        ("upcoming", "Upcoming"),
        ("completed", "Completed"),
    ]

    # Public places only — Safety constraint
    LOCATION_TYPE_CHOICES = [("public", "Public Place")]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="bookings")
    buddy = models.ForeignKey(Buddy, on_delete=models.CASCADE, related_name="bookings")
    activity = models.CharField(max_length=200)
    activity_type = models.CharField(max_length=50)
    date = models.DateField()
    time = models.TimeField()
    location = models.CharField(max_length=200)
    location_type = models.CharField(
        max_length=20,
        choices=LOCATION_TYPE_CHOICES,
        default="public",
        editable=False,
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="upcoming")
    checkin_done = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} + {self.buddy.name} @ {self.date}"


class Invitation(models.Model):

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("declined", "Declined"),
        ("cancelled", "Cancelled"),
    ]

    # Only authenticated users can create/respond; relationships are user-user.
    from_user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="sent_invitations"
    )
    to_user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="received_invitations"
    )

    activity_type = models.CharField(max_length=50)
    date = models.DateField()
    time = models.TimeField()
    location = models.CharField(max_length=200)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    decline_reason = models.CharField(max_length=500, blank=True, default="")

    sender_booking = models.OneToOneField(
        Booking,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="sender_invitation",
    )
    receiver_booking = models.OneToOneField(
        Booking,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="receiver_invitation",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Invite {self.from_user_id} → {self.to_user_id} ({self.status})"


class SafetyAlert(models.Model):
    """Safety check-in and SOS events."""

    TYPE_CHOICES = [
        ("checkin", "Check-in"),
        ("sos", "SOS"),
    ]

    booking = models.ForeignKey(
        Booking, on_delete=models.CASCADE, related_name="safety_alerts"
    )
    type = models.CharField(max_length=10, choices=TYPE_CHOICES)
    timestamp = models.DateTimeField(auto_now_add=True)
    resolved = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.type.upper()} — booking#{self.booking_id} resolved={self.resolved}"


class Review(models.Model):
    """Post-meetup review."""

    booking = models.OneToOneField(
        Booking, on_delete=models.CASCADE, related_name="review"
    )
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(100)]
    )  # 1–100
    comment = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        buddy = self.booking.buddy
        reviews = Review.objects.filter(booking__buddy=buddy)
        average_score = reviews.aggregate(models.Avg("rating"))["rating__avg"] or 50.0
        buddy.rating = average_score
        buddy.trust_score = round(float(average_score))
        buddy.reviews_count = reviews.count()
        buddy.save(update_fields=["rating", "trust_score", "reviews_count"])

    def __str__(self):
        return f"Review #{self.pk} — {self.rating}/100"


class RevokedToken(models.Model):
    """Blacklist for JWT logout (stores token jti)."""

    jti = models.CharField(max_length=64, unique=True)
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="revoked_tokens"
    )
    revoked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-revoked_at"]

    def __str__(self):
        return f"RevokedToken user={self.user_id} jti={self.jti}"

class Post(models.Model):
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name="posts")
    title = models.CharField(max_length=200)
    content = models.TextField()
    mood = models.CharField(max_length=50, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} by {self.author.email}"


class PostLike(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="likes")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="post_likes")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("post", "user")]
        ordering = ["-created_at"]

    def __str__(self):
        return f"Like post#{self.post_id} by user#{self.user_id}"


class LikeNotification(models.Model):
    """Notification for 'user X liked your post'."""

    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="like_notifications")
    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sent_like_notifications")
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="like_notifications")
    created_at = models.DateTimeField(auto_now_add=True)
    read = models.BooleanField(default=False)

    class Meta:
        unique_together = [("to_user", "from_user", "post")]
        ordering = ["-created_at"]

    def __str__(self):
        return f"LikeNotification to#{self.to_user_id} from#{self.from_user_id} post#{self.post_id}"
