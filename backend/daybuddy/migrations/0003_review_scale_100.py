from django.db import migrations, models
import django.core.validators


class Migration(migrations.Migration):
    dependencies = [
        ("daybuddy", "0002_revokedtoken"),
    ]

    operations = [
        migrations.AlterField(
            model_name="buddy",
            name="rating",
            field=models.DecimalField(decimal_places=1, default=50.0, max_digits=5),
        ),
        migrations.AlterField(
            model_name="review",
            name="rating",
            field=models.PositiveSmallIntegerField(
                validators=[
                    django.core.validators.MinValueValidator(1),
                    django.core.validators.MaxValueValidator(100),
                ]
            ),
        ),
    ]
