from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("daybuddy", "0004_post"),
    ]

    operations = [
        migrations.AddField(
            model_name="buddy",
            name="age",
            field=models.PositiveSmallIntegerField(
                blank=True,
                null=True,
                validators=[MinValueValidator(16), MaxValueValidator(100)],
            ),
        ),
    ]

