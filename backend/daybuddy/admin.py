from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Buddy, Booking, Review, SafetyAlert, User


@admin.register(User)
class DayBuddyUserAdmin(UserAdmin):
    add_fieldsets = UserAdmin.add_fieldsets + (
        (None, {"fields": ("email", "first_name", "last_name")}),
    )
    ordering = ("email",)
    list_display = ("email", "username", "first_name", "last_name", "is_staff")
    search_fields = ("email", "username", "first_name", "last_name")


admin.site.register(Buddy)
admin.site.register(Booking)
admin.site.register(SafetyAlert)
admin.site.register(Review)

