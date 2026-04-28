from __future__ import annotations

from django.core.management.base import BaseCommand

from daybuddy.buddies import ensure_buddy_profile
from daybuddy.models import User


class Command(BaseCommand):
    help = "Create missing Buddy profiles for existing users."

    def handle(self, *args, **options):
        qs = User.objects.filter(buddy_profile__isnull=True).order_by("id")
        total = qs.count()

        if total == 0:
            self.stdout.write(self.style.SUCCESS("All users already have Buddy profiles."))
            return

        self.stdout.write(f"Users missing Buddy profile: {total}")
        created = 0
        for user in qs.iterator():
            ensure_buddy_profile(user)
            created += 1

        self.stdout.write(self.style.SUCCESS(f"Created Buddy profiles: {created}"))

