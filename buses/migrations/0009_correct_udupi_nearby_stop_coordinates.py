from django.db import migrations


CORRECTED_COORDINATES = {
    # Current stop IDs/names are checked before updating so a changed dataset
    # cannot silently apply these coordinates to a different stop.
    "ST04": ("Brahmavar", 13.436208, 74.744212),
    "ST05": ("Udupi Taluk Office", 13.332270, 74.747970),
    "ST06": ("Udupi", 13.342760, 74.747130),
    "ST07": ("Uppor", 13.402170, 74.748970),
    "ST08": ("Sasthana", 13.470190, 74.713720),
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
        "ST04": (13.623890, 74.691730),
        "ST05": (13.624000, 74.692000),
        "ST06": (13.341940, 74.747444),
        "ST07": (13.602190, 74.692200),
        "ST08": (13.589400, 74.696200),
    }
    for stop_id, (latitude, longitude) in previous.items():
        expected_name = CORRECTED_COORDINATES[stop_id][0]
        BusStop.objects.filter(pk=stop_id, stop_name__iexact=expected_name).update(
            latitude=latitude,
            longitude=longitude,
        )


class Migration(migrations.Migration):
    dependencies = [("buses", "0008_announcement")]

    operations = [migrations.RunPython(correct_coordinates, restore_previous_coordinates)]
