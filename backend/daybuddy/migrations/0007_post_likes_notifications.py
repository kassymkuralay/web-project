from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("daybuddy", "0006_invitation"),
    ]

    operations = [
        migrations.CreateModel(
            name="PostLike",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("post", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="likes", to="daybuddy.post")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="post_likes", to="daybuddy.user")),
            ],
            options={
                "ordering": ["-created_at"],
                "unique_together": {("post", "user")},
            },
        ),
        migrations.CreateModel(
            name="LikeNotification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("read", models.BooleanField(default=False)),
                ("from_user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="sent_like_notifications", to="daybuddy.user")),
                ("post", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="like_notifications", to="daybuddy.post")),
                ("to_user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="like_notifications", to="daybuddy.user")),
            ],
            options={
                "ordering": ["-created_at"],
                "unique_together": {("to_user", "from_user", "post")},
            },
        ),
    ]

