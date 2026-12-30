from django.db import migrations


def fix_udupi_coordinates(apps, schema_editor):
    BusStop = apps.get_model("buses", "BusStop")
    # ST16 (Udupi Taluk Office) and ST17 (Udupi -Service bus stand) had swapped lat/lng
    # in the imported dataset.
    BusStop.objects.filter(stop_id="ST16").update(latitude=13.33227, longitude=74.74797)
    BusStop.objects.filter(stop_id="ST17").update(latitude=13.34270, longitude=74.74720)


def revert_udupi_coordinates(apps, schema_editor):
    BusStop = apps.get_model("buses", "BusStop")
    BusStop.objects.filter(stop_id="ST16").update(latitude=13.3426, longitude=74.7392)
    BusStop.objects.filter(stop_id="ST17").update(latitude=13.3347, longitude=74.7468)


class Migration(migrations.Migration):
    dependencies = [
        ("buses", "0010_correct_kundapura_old_bus_and_parijatha"),
    ]

    operations = [
        migrations.RunPython(fix_udupi_coordinates, revert_udupi_coordinates),
    ]
