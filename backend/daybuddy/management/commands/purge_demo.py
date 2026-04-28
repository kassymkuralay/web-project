from __future__ import annotations

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import Q

from daybuddy.models import User


class Command(BaseCommand):
    help = "Delete demo seed users (demo@daybuddy.kz and *@daybuddy.local)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--yes",
            action="store_true",
            help="Actually delete demo users (DANGER). Without this flag, runs as a dry run.",
        )

    def handle(self, *args, **options):
        qs = User.objects.filter(Q(email="demo@daybuddy.kz") | Q(email__endswith="@daybuddy.local"))
        count = qs.count()

        self.stdout.write(f"Demo users found: {count}")
        if count == 0:
            return

        if not options.get("yes"):
            self.stdout.write("Dry run. Re-run with: python3 manage.py purge_demo --yes")
            return

        with transaction.atomic():
            deleted_count, _ = qs.delete()

        self.stdout.write(self.style.SUCCESS(f"Deleted objects: {deleted_count}"))

