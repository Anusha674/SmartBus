from django.db import migrations


def correct_udupi_coordinates(apps, schema_editor):
    BusStop = apps.get_model("buses", "BusStop")
    # Verified Udupi Service Bus Stand coordinates already recorded in 0002.
    BusStop.objects.filter(pk="ST06", stop_name="Udupi").update(
        latitude=13.341940,
        longitude=74.747444,
    )


class Migration(migrations.Migration):
    dependencies = [
        ("buses", "0003_case_insensitive_auth_email"),
    ]

    operations = [
        migrations.RunPython(correct_udupi_coordinates, migrations.RunPython.noop),
    ]
