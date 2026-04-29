
from django.contrib.auth import authenticate
from django.utils import timezone
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed

from .models import Buddy, Booking, Invitation, Review, SafetyAlert, User, Post, PostLike, LikeNotification
from .jwt import issue_access_token
from .buddies import ensure_buddy_profile

PROFILE_ACTIVITY_BY_CATEGORY = {
    "sport": "sport",
    "outdoor": "outdoor",
    "culture": "cultural",
    "intellect": "intellectual",
}


# ─── Auth ─────────────────────────────────────────────────────────────────────


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    firstName = serializers.CharField(source="first_name")
    lastName = serializers.CharField(source="last_name")
    name = serializers.SerializerMethodField(read_only=True)
    token = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "firstName", "lastName", "email", "password", "name", "token"]

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["email"],
            email=validated_data["email"],
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
            password=validated_data["password"],
        )
        ensure_buddy_profile(user)
        return user

    def get_name(self, obj: User) -> str:
        return f"{obj.first_name} {obj.last_name}".strip() or obj.email

    def get_token(self, obj: User) -> str:
        return issue_access_token(user_id=obj.pk, email=obj.email)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, attrs):
        request = self.context.get("request")
        user = authenticate(request, email=attrs["email"], password=attrs["password"])
        if not user:
            raise AuthenticationFailed("Invalid email or password.")
        attrs["user"] = user
        return attrs


class SafetyCheckinInputSerializer(serializers.Serializer):
    bookingId = serializers.IntegerField()
    safe = serializers.BooleanField(required=False, default=True)


class SOSInputSerializer(serializers.Serializer):
    bookingId = serializers.IntegerField()


# ─── Buddy ────────────────────────────────────────────────────────────────────


class BuddySerializer(serializers.ModelSerializer):
    """
    Fields match the Angular Buddy interface.
    snake_case → camelCase via to_representation.
    """

    class Meta:
        model = Buddy
        fields = [
            "id",
            "name",
            "role",
            "category",
            "emoji",
            "age",
            "about",
            "skills",
            "trust_score",
            "is_verified",
            "activity_type",
            "rating",
            "reviews_count",
            "location",
        ]
        read_only_fields = ["trust_score", "rating", "reviews_count"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        return {
            "id": data["id"],
            "name": data["name"],
            "role": data["role"],
            "category": data["category"],
            "emoji": data["emoji"],
            "age": data["age"],
            "about": data["about"],
            "skills": data["skills"],
            "trustScore": data["trust_score"],
            "isVerified": data["is_verified"],
            "activityType": data["activity_type"],
            "rating": float(data["rating"]),
            "reviewsCount": data["reviews_count"],
            "location": data["location"],
        }


class MyBuddyProfileSerializer(serializers.ModelSerializer):
    skills = serializers.ListField(
        child=serializers.CharField(max_length=80),
        required=False,
    )

    class Meta:
        model = Buddy
        fields = ["id", "name", "emoji", "location", "age", "category", "skills", "about"]

    def validate_skills(self, value):
        if value is None:
            return []

        cleaned = []
        for item in value:
            label = str(item).strip()
            if not label:
                continue
            cleaned.append(label)

        seen = set()
        unique = []
        for label in cleaned:
            key = label.lower()
            if key in seen:
                continue
            seen.add(key)
            unique.append(label)
        return unique

    def to_representation(self, instance):
        data = super().to_representation(instance)
        return {
            "id": data["id"],
            "name": data["name"],
            "emoji": data["emoji"],
            "location": data["location"],
            "age": data["age"],
            "category": data.get("category"),
            "skills": data.get("skills") or [],
            "about": data.get("about") or "",
        }

    def update(self, instance, validated_data):
        category = validated_data.get("category")
        instance = super().update(instance, validated_data)

        if category:
            next_activity_type = PROFILE_ACTIVITY_BY_CATEGORY.get(category, category)
            if instance.activity_type != next_activity_type:
                instance.activity_type = next_activity_type
                instance.save(update_fields=["activity_type"])

        return instance


# ─── Booking ──────────────────────────────────────────────────────────────────


class BookingCreateSerializer(serializers.ModelSerializer):
    buddyId = serializers.IntegerField(source="buddy_id")
    activityType = serializers.CharField(source="activity_type")

    class Meta:
        model = Booking
        fields = ["buddyId", "activity", "activityType", "date", "time", "location"]

    def validate(self, attrs):
        attrs["location_type"] = "public"  # Safety constraint: always public
        return attrs

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        now = timezone.localtime()
        booking_date = validated_data.get("date")
        booking_time = validated_data.get("time")

        if booking_date and booking_time:
            if booking_date < now.date():
                validated_data["status"] = "completed"
            elif booking_date == now.date() and booking_time <= now.time():
                validated_data["status"] = "active"
        return super().create(validated_data)


class BookingSerializer(serializers.ModelSerializer):
    buddyId = serializers.IntegerField(source="buddy_id", read_only=True)
    buddyName = serializers.CharField(source="buddy.name", read_only=True)
    buddyEmoji = serializers.CharField(source="buddy.emoji", read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id",
            "buddyId",
            "buddyName",
            "buddyEmoji",
            "activity",
            "activity_type",
            "date",
            "time",
            "location",
            "location_type",
            "status",
            "checkin_done",
        ]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        return {
            "id": data["id"],
            "buddyId": instance.buddy_id,
            "buddyName": instance.buddy.name,
            "buddyEmoji": instance.buddy.emoji,
            "activity": data["activity"],
            "activityType": instance.activity_type,
            "date": str(data["date"]),
            "time": str(data["time"])[:5],
            "location": data["location"],
            "locationType": instance.location_type,
            "status": data["status"],
            "checkinDone": instance.checkin_done,
        }


# ─── Safety Alert ─────────────────────────────────────────────────────────────


class SafetyAlertSerializer(serializers.ModelSerializer):
    bookingId = serializers.IntegerField(source="booking_id")
    buddyName = serializers.SerializerMethodField()

    class Meta:
        model = SafetyAlert
        fields = ["id", "bookingId", "buddyName", "type", "timestamp", "resolved"]

    def get_buddyName(self, obj):
        return obj.booking.buddy.name

    def to_representation(self, instance):
        data = super().to_representation(instance)
        return {
            "id": str(data["id"]),
            "bookingId": data["bookingId"],
            "buddyName": data["buddyName"],
            "type": data["type"],
            "timestamp": data["timestamp"],
            "resolved": data["resolved"],
        }


# ─── Review ───────────────────────────────────────────────────────────────────


class ReviewSerializer(serializers.ModelSerializer):
    authorName = serializers.CharField(source="author.get_full_name", read_only=True)
    bookingId = serializers.IntegerField(source="booking_id")
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    rating = serializers.IntegerField(min_value=1, max_value=100)

    class Meta:
        model = Review
        fields = ["id", "bookingId", "authorName", "rating", "comment", "createdAt"]

    def create(self, validated_data):
        validated_data["author"] = self.context["request"].user
        return super().create(validated_data)


class PostSerializer(serializers.ModelSerializer):
    authorId = serializers.IntegerField(source="author_id", read_only=True)
    authorName = serializers.SerializerMethodField()
    buddyId = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    likesCount = serializers.SerializerMethodField()
    likedByMe = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            "id",
            "title",
            "content",
            "mood",
            "authorId",
            "authorName",
            "buddyId",
            "createdAt",
            "likesCount",
            "likedByMe",
        ]
        read_only_fields = ["authorId", "authorName", "buddyId", "createdAt"]

    def get_authorName(self, obj):
        return obj.author.get_full_name().strip() or obj.author.email

    def get_buddyId(self, obj):
        try:
            return obj.author.buddy_profile.id
        except Buddy.DoesNotExist:
            return None

    def get_likesCount(self, obj):
        return PostLike.objects.filter(post=obj).count()

    def get_likedByMe(self, obj):
        request = self.context.get("request")
        user = getattr(request, "user", None)
        if not user or not user.is_authenticated:
            return False
        return PostLike.objects.filter(post=obj, user=user).exists()


class LikeNotificationSerializer(serializers.ModelSerializer):
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = LikeNotification
        fields = ["id", "post_id", "createdAt", "read"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        from_user = instance.from_user
        from_payload = None
        try:
            buddy = from_user.buddy_profile
            from_payload = {
                "id": buddy.id,
                "name": buddy.name,
                "emoji": buddy.emoji,
                "location": buddy.location,
            }
        except Buddy.DoesNotExist:
            from_payload = {"id": None, "name": from_user.get_full_name().strip() or from_user.email, "emoji": "🙂", "location": ""}

        return {
            "id": data["id"],
            "type": "like",
            "fromBuddy": from_payload,
            "postId": instance.post_id,
            "createdAt": data["createdAt"],
            "read": data["read"],
        }


class InvitationCreateSerializer(serializers.ModelSerializer):
    buddyId = serializers.IntegerField(write_only=True)
    activityType = serializers.CharField(source="activity_type")

    class Meta:
        model = Invitation
        fields = ["buddyId", "activityType", "date", "time", "location"]

    def create(self, validated_data):
        request = self.context["request"]
        from_user = request.user

        buddy_id = validated_data.pop("buddyId")
        try:
            buddy = Buddy.objects.select_related("user").get(pk=buddy_id)
        except Buddy.DoesNotExist as exc:
            raise serializers.ValidationError({"buddyId": "Buddy not found."}) from exc

        to_user = buddy.user
        if to_user_id := getattr(to_user, "id", None):
            if to_user_id == from_user.id:
                raise serializers.ValidationError({"buddyId": "You cannot invite yourself."})

        return Invitation.objects.create(from_user=from_user, to_user=to_user, **validated_data)


class InvitationSerializer(serializers.ModelSerializer):
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    respondedAt = serializers.DateTimeField(source="responded_at", read_only=True)
    declineReason = serializers.CharField(source="decline_reason", read_only=True)

    class Meta:
        model = Invitation
        fields = [
            "id",
            "activity_type",
            "date",
            "time",
            "location",
            "status",
            "declineReason",
            "createdAt",
            "respondedAt",
        ]

    def _buddy_payload(self, user: User) -> dict | None:
        try:
            buddy = user.buddy_profile
        except Buddy.DoesNotExist:
            return None
        return {"id": buddy.id, "name": buddy.name, "emoji": buddy.emoji, "location": buddy.location}

    def to_representation(self, instance):
        data = super().to_representation(instance)
        return {
            "id": data["id"],
            "fromBuddy": self._buddy_payload(instance.from_user),
            "toBuddy": self._buddy_payload(instance.to_user),
            "activityType": data["activity_type"],
            "date": str(data["date"]),
            "time": str(data["time"])[:5],
            "location": data["location"],
            "status": data["status"],
            "declineReason": data["declineReason"],
            "createdAt": data["createdAt"],
            "respondedAt": data["respondedAt"],
        }


class InvitationRespondSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=["accept", "decline"])
    reason = serializers.CharField(required=False, allow_blank=True, max_length=500)
