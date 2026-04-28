from __future__ import annotations

from datetime import date, timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from daybuddy.jwt import issue_access_token
from daybuddy.models import Booking, Buddy, Post, Review, User


class Command(BaseCommand):
    help = "Demo seeding is disabled (info-only)."

    def handle(self, *args, **options):
        self.stdout.write(self.style.WARNING("seed_demo disabled: demo data is no longer created."))
        self.stdout.write("")
        self.stdout.write("What now:")
        self.stdout.write("- Users are created via app registration (/api/auth/register/).")
        self.stdout.write("- Each user automatically gets a Buddy card (People).")
        self.stdout.write("- Accounts and posts are stored in SQLite: backend/db.sqlite3 (unless PostgreSQL is configured).")
        self.stdout.write("")
        self.stdout.write("If you previously seeded demo users, you can remove them with:")
        self.stdout.write("  python3 manage.py purge_demo --yes")
        return

        buddies = self._ensure_buddies()
        demo_user = self._ensure_demo_user()
        demo_token = issue_access_token(user_id=demo_user.pk, email=demo_user.email)
        self._ensure_demo_bookings(demo_user, buddies)
        self._ensure_demo_posts(demo_user, buddies)

        self.stdout.write(self.style.SUCCESS("DayBuddy demo data is ready."))
        self.stdout.write("Demo login:")
        self.stdout.write("  email: demo@daybuddy.kz")
        self.stdout.write("  password: demo12345")
        self.stdout.write(f"  token: {demo_token}")

    def _ensure_demo_user(self) -> User:
        email = "demo@daybuddy.kz"
        user = User.objects.filter(email=email).first()
        if not user:
            user = User.objects.create_user(
                username=email,
                email=email,
                first_name="Demo",
                last_name="User",
                password="demo12345",
            )

        return user

    def _ensure_buddies(self) -> list[Buddy]:
        seeds = [
            {
                "email": "aizat@daybuddy.local",
                "first_name": "Aizat",
                "last_name": "Bekova",
                "buddy": {
                    "name": "Aizat Bekova",
                    "role": "Trail runner · Medeu",
                    "category": "sport",
                    "emoji": "🏃",
                    "about": (
                        "I run the Medeu trails every weekend. I’ll show hidden routes for beginners "
                        "and experienced runners. I also shoot landscapes during runs!"
                    ),
                    "skills": ["Running", "Hiking", "Photography", "Navigation"],
                    "trust_score": 96,
                    "is_verified": True,
                    "activity_type": "outdoor",
                    "rating": 96.0,
                    "reviews_count": 42,
                    "location": "Medeu",
                },
            },
            {
                "email": "timur@daybuddy.local",
                "first_name": "Timur",
                "last_name": "Seitkali",
                "buddy": {
                    "name": "Timur Seitkali",
                    "role": "Chess coach · Almaty",
                    "category": "intellect",
                    "emoji": "♟️",
                    "about": (
                        "FIDE-rated chess player. I love deep conversations about strategy, philosophy "
                        "and history over a game."
                    ),
                    "skills": ["Chess", "Strategy", "Russian", "English", "Philosophy"],
                    "trust_score": 91,
                    "is_verified": True,
                    "activity_type": "intellectual",
                    "rating": 91.0,
                    "reviews_count": 29,
                    "location": "Central Park",
                },
            },
            {
                "email": "dana@daybuddy.local",
                "first_name": "Dana",
                "last_name": "Ospanova",
                    "buddy": {
                    "name": "Dana Ospanova",
                    "role": "Artist · Kok-Tobe",
                    "category": "culture",
                    "emoji": "🎨",
                    "about": (
                        "Art school graduate. I host sketching sessions at Kok‑Tobe and monthly museum walks."
                    ),
                    "skills": ["Watercolor", "Museums", "Architecture", "Sketching"],
                    "trust_score": 88,
                    "is_verified": False,
                    "activity_type": "cultural",
                    "rating": 88.0,
                    "reviews_count": 18,
                    "location": "Kok-Tobe",
                },
            },
            {
                "email": "arman@daybuddy.local",
                "first_name": "Arman",
                "last_name": "Jaksybekov",
                "buddy": {
                    "name": "Arman Jaksybekov",
                    "role": "Cyclist · City parks",
                    "category": "sport",
                    "emoji": "🚴",
                    "about": "I organize weekly bike rides through Almaty’s parks. I know all the best routes!",
                    "skills": ["Cycling", "Fitness", "City tours", "Navigation"],
                    "trust_score": 94,
                    "is_verified": True,
                    "activity_type": "outdoor",
                    "rating": 94.0,
                    "reviews_count": 55,
                    "location": "Gorky Park",
                },
            },
            {
                "email": "sabina@daybuddy.local",
                "first_name": "Sabina",
                "last_name": "Nurlanovna",
                "buddy": {
                    "name": "Sabina Nurlanovna",
                    "role": "Language tutor · Central Park",
                    "category": "intellect",
                    "emoji": "📚",
                    "about": "I host language exchange twice a week. Native Kazakh, fluent English.",
                    "skills": ["English", "Kazakh", "Language exchange", "Teaching"],
                    "trust_score": 89,
                    "is_verified": True,
                    "activity_type": "intellectual",
                    "rating": 89.0,
                    "reviews_count": 34,
                    "location": "Central Park",
                },
            },
            {
                "email": "bekzat@daybuddy.local",
                "first_name": "Bekzat",
                "last_name": "Akhmetov",
                "buddy": {
                    "name": "Bekzat Akhmetov",
                    "role": "Photographer · Terrenkur",
                    "category": "outdoor",
                    "emoji": "📷",
                    "about": (
                        "Nature photographer. I document the Terrenkur trail through the seasons and teach "
                        "photography during walks!"
                    ),
                    "skills": ["Photography", "Nature", "Early mornings", "Lightroom"],
                    "trust_score": 92,
                    "is_verified": True,
                    "activity_type": "outdoor",
                    "rating": 92.0,
                    "reviews_count": 21,
                    "location": "Terrenkur",
                },
            },
            {
                "email": "aruzhan@daybuddy.local",
                "first_name": "Aruzhan",
                "last_name": "Kenzhebek",
                "buddy": {
                    "name": "Aruzhan Kenzhebek",
                    "role": "Yoga instructor · Central Park",
                    "category": "sport",
                    "emoji": "🧘‍♀️",
                    "about": (
                        "I lead calm, beginner-friendly yoga sessions in Central Park. Great for stress relief, "
                        "posture and gentle stretching. We always meet in a public spot."
                    ),
                    "skills": ["Yoga", "Stretching", "Breathing", "Mindfulness"],
                    "trust_score": 90,
                    "is_verified": True,
                    "activity_type": "sport",
                    "rating": 90.0,
                    "reviews_count": 33,
                    "location": "Central Park",
                },
            },
            {
                "email": "nursultan@daybuddy.local",
                "first_name": "Nursultan",
                "last_name": "Zhakupov",
                "buddy": {
                    "name": "Nursultan Zhakupov",
                    "role": "Software engineer · Esentai",
                    "category": "intellect",
                    "emoji": "💻",
                    "about": (
                        "I’m a software engineer who enjoys friendly conversations over coffee: tech, careers, "
                        "productivity and learning. Also up for board games and city walks."
                    ),
                    "skills": ["English", "Mentoring", "Board games", "Career advice"],
                    "trust_score": 87,
                    "is_verified": False,
                    "activity_type": "intellectual",
                    "rating": 87.0,
                    "reviews_count": 19,
                    "location": "Esentai",
                },
            },
            {
                "email": "madina@daybuddy.local",
                "first_name": "Madina",
                "last_name": "Kairbek",
                "buddy": {
                    "name": "Madina Kairbek",
                    "role": "Museum guide · Kasteyev",
                    "category": "culture",
                    "emoji": "🏛️",
                    "about": (
                        "I love art and museums. I can guide you through a museum visit and make it easy to "
                        "understand the stories behind the exhibits."
                    ),
                    "skills": ["Museums", "Art history", "Storytelling", "City culture"],
                    "trust_score": 93,
                    "is_verified": True,
                    "activity_type": "cultural",
                    "rating": 93.0,
                    "reviews_count": 46,
                    "location": "Kasteyev Gallery",
                },
            },
            {
                "email": "serik@daybuddy.local",
                "first_name": "Serik",
                "last_name": "Amanov",
                "buddy": {
                    "name": "Serik Amanov",
                    "role": "Hiking guide · Shymbulak",
                    "category": "outdoor",
                    "emoji": "🥾",
                    "about": (
                        "Weekend hikes around Almaty: safe routes, good pace, and great views. I’ll help you "
                        "choose the right trail and prepare properly."
                    ),
                    "skills": ["Hiking", "Trail safety", "Navigation", "First aid basics"],
                    "trust_score": 95,
                    "is_verified": True,
                    "activity_type": "outdoor",
                    "rating": 95.0,
                    "reviews_count": 52,
                    "location": "Shymbulak",
                },
            },
            {
                "email": "zhanerke@daybuddy.local",
                "first_name": "Zhanerke",
                "last_name": "Sarsen",
                "buddy": {
                    "name": "Zhanerke Sarsen",
                    "role": "Language exchange host · Dostyk",
                    "category": "intellect",
                    "emoji": "🌍",
                    "about": (
                        "I host language exchange meetups (Kazakh/Russian/English). Great for practice, "
                        "new friends and relaxed conversations."
                    ),
                    "skills": ["Kazakh", "English", "Public speaking", "Facilitation"],
                    "trust_score": 89,
                    "is_verified": True,
                    "activity_type": "intellectual",
                    "rating": 89.0,
                    "reviews_count": 28,
                    "location": "Dostyk",
                },
            },
            {
                "email": "alibek@daybuddy.local",
                "first_name": "Alibek",
                "last_name": "Tursynov",
                "buddy": {
                    "name": "Alibek Tursynov",
                    "role": "Boxing coach · Mega",
                    "category": "sport",
                    "emoji": "🥊",
                    "about": (
                        "Light boxing training for beginners: basics, footwork and confidence. No hard sparring — "
                        "just a fun workout in a safe environment."
                    ),
                    "skills": ["Boxing", "Fitness", "Technique", "Motivation"],
                    "trust_score": 86,
                    "is_verified": False,
                    "activity_type": "sport",
                    "rating": 86.0,
                    "reviews_count": 15,
                    "location": "Mega Center",
                },
            },
        ]

        buddies: list[Buddy] = []
        for seed in seeds:
            email = seed["email"]
            user = User.objects.filter(email=email).first()
            if not user:
                user = User.objects.create_user(
                    username=email,
                    email=email,
                    first_name=seed.get("first_name", ""),
                    last_name=seed.get("last_name", ""),
                    password=None,  # buddies are not meant to login in demo
                )

            buddy, created = Buddy.objects.get_or_create(user=user, defaults=seed["buddy"])
            if not created:
                for field, value in seed["buddy"].items():
                    setattr(buddy, field, value)
                buddy.save(update_fields=list(seed["buddy"].keys()))
            buddies.append(buddy)

        return buddies

    def _ensure_demo_bookings(self, user: User, buddies: list[Buddy]) -> None:
        if not buddies:
            return

        today = timezone.localdate()

        active_booking = self._ensure_booking(
            lookup={
                "user": user,
                "buddy": buddies[0],
                "date": today,
                "time": "09:00",
            },
            defaults={
                "activity": "Morning trail run",
                "activity_type": "outdoor",
                "location": "Medeu Ice Rink entrance",
                "status": "active",
                "checkin_done": False,
            },
        )

        self._ensure_booking(
            lookup={
                "user": user,
                "buddy": buddies[1],
                "date": today + timedelta(days=1),
                "time": "15:00",
            },
            defaults={
                "activity": "Chess session at Central Park café",
                "activity_type": "intellectual",
                "location": "Panfilov Park central fountain",
                "status": "upcoming",
                "checkin_done": False,
            },
        )

        completed_date = date(2025, 6, 21)
        completed_booking = self._ensure_booking(
            lookup={
                "user": user,
                "buddy": buddies[2],
                "date": completed_date,
                "time": "12:00",
            },
            defaults={
                "activity": "Museum walk — Kasteyev Gallery",
                "activity_type": "cultural",
                "location": "Kasteyev Gallery entrance",
                "status": "completed",
                "checkin_done": True,
            },
        )

        review, created = Review.objects.get_or_create(
            booking=completed_booking,
            defaults={
                "author": user,
                "rating": 96,
                "comment": "Very comfortable and safe — highly recommend!",
            },
        )
        if not created:
            review.author = user
            review.rating = 96
            review.comment = "Very comfortable and safe — highly recommend!"
            review.save(update_fields=["author", "rating", "comment"])

        if not active_booking.checkin_done:
            # Keep it active for demo purposes
            Booking.objects.filter(pk=active_booking.pk).update(status="active")

    def _ensure_booking(self, *, lookup: dict, defaults: dict) -> Booking:
        """
        Idempotent helper for demo data.

        - If multiple bookings exist for the same lookup, keep the oldest and delete duplicates.
        - Always apply defaults so reruns "repair" demo rows.
        """
        qs = Booking.objects.filter(**lookup).order_by("id")
        booking = qs.first()
        if booking:
            qs.exclude(pk=booking.pk).delete()
            for field, value in defaults.items():
                setattr(booking, field, value)
            booking.save(update_fields=list(defaults.keys()))
            return booking

        return Booking.objects.create(**lookup, **defaults)

    def _ensure_demo_posts(self, demo_user: User, buddies: list[Buddy]) -> None:
        seeds: list[tuple[User, list[dict[str, str]]]] = [
            (
                demo_user,
                [
                    {
                        "title": "Looking for a walking buddy",
                        "content": "Anyone up for an evening walk downtown? Public places only 🙂",
                        "mood": "safe energy",
                    },
                    {
                        "title": "Coffee + language exchange",
                        "content": "Going for coffee on Dostyk. We can chat in English/Kazakh.",
                        "mood": "good conversation",
                    },
                ],
            ),
        ]

        for buddy in buddies:
            user = buddy.user
            seeds.append(
                (
                    user,
                    [
                        {
                            "title": f"{buddy.name} — a new story",
                            "content": f"Today is a great day for {buddy.role.lower()}. Public places only.",
                            "mood": "public plan",
                        }
                    ],
                )
            )

        for author, posts in seeds:
            # If someone already posted under this author, don't spam duplicates on rerun.
            if Post.objects.filter(author=author).exists():
                continue
            for post in posts:
                Post.objects.create(author=author, **post)
