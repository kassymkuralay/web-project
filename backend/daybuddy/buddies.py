from __future__ import annotations

from typing import Any

from .models import Buddy, User


def buddy_defaults_for_user(user: User) -> dict[str, Any]:
    full_name = f"{user.first_name} {user.last_name}".strip()
    fallback_name = (user.email or "User").split("@")[0]
    name = full_name or fallback_name

    return {
        "name": name,
        "role": "Meetup buddy · Almaty",
        "category": "outdoor",
        "about": "Up for walks and meetups. Public places only, no romance 🙂",
        "skills": [],
        "activity_type": "outdoor",
        "location": "Almaty",
    }


def ensure_buddy_profile(user: User) -> Buddy:
    buddy, _ = Buddy.objects.get_or_create(user=user, defaults=buddy_defaults_for_user(user))
    return buddy


def ensure_buddies_for_all_users() -> int:
    created = 0
    for user in (
        User.objects.filter(buddy_profile__isnull=True, is_staff=False, is_superuser=False)
        .order_by("id")
        .iterator()
    ):
        ensure_buddy_profile(user)
        created += 1
    return created
