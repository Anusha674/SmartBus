from django.db import migrations


CORRECTED_COORDINATES = {
    # Kundapura Old Bus Stand coordinates from the project stop workbook;
    # Parijatha Circle coordinates are verified against its mapped bus stop.
    "ST16": ("Parijatha", 13.628640, 74.690520),
    "ST17": ("Old Bus Stand", 13.631700, 74.690400),
}


def correct_coordinates(apps, schema_editor):
    BusStop = apps.get_model("buses", "BusStop")
    for stop_id, (expected_name, latitude, longitude) in CORRECTED_COORDINATES.items():
        BusStop.objects.filter(pk=stop_id, stop_name__iexact=expected_name).update(
            latitude=latitude,
            longitude=longitude,
        )


def restore_previous_coordinates(apps, schema_editor):
    BusStop = apps.get_model("buses", "BusStop")
    previous = {
        "ST16": (13.332374, 74.747362),
        "ST17": (13.300900, 74.748500),
    }
    for stop_id, (latitude, longitude) in previous.items():
        expected_name = CORRECTED_COORDINATES[stop_id][0]
        BusStop.objects.filter(pk=stop_id, stop_name__iexact=expected_name).update(
            latitude=latitude,
            longitude=longitude,
        )


class Migration(migrations.Migration):
    dependencies = [("buses", "0009_correct_udupi_nearby_stop_coordinates")]

    operations = [migrations.RunPython(correct_coordinates, restore_previous_coordinates)]
