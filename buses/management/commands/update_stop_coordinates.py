"""Update coordinates on existing bus stops from the stop workbook only."""
from decimal import Decimal, InvalidOperation
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from openpyxl import load_workbook

from buses.models import BusStop


class Command(BaseCommand):
    help = "Update only existing bus stop coordinates from 2_Bus_Stops.xlsx."

    def add_arguments(self, parser):
        parser.add_argument("--file", default="data/2_Bus_Stops.xlsx")

    @transaction.atomic
    def handle(self, *args, **options):
        path = Path(options["file"])
        if not path.is_file():
            raise CommandError(f"Workbook not found: {path}")

        workbook = load_workbook(path, read_only=True, data_only=True)
        try:
            rows = workbook.active.iter_rows(values_only=True)
            headers = [str(value).strip() if value is not None else "" for value in next(rows, ())]
            expected = ["Stop_ID", "Stop_Name", "Latitude", "Longitude"]
            if headers != expected:
                raise CommandError(f"Expected columns {expected!r}; found {headers!r}")

            coordinates = {}
            for line, row in enumerate(rows, start=2):
                stop_id, stop_name, raw_lat, raw_lng = row
                stop_id = str(stop_id).strip() if stop_id is not None else ""
                if not stop_id or stop_id in coordinates:
                    raise CommandError(f"Row {line}: missing or duplicate Stop_ID {stop_id!r}")
                try:
                    lat, lng = Decimal(str(raw_lat)), Decimal(str(raw_lng))
                except (InvalidOperation, ValueError):
                    raise CommandError(f"Row {line} ({stop_id}): invalid latitude or longitude")
                if (not lat.is_finite() or not lng.is_finite()
                        or not Decimal(-90) <= lat <= Decimal(90)
                        or not Decimal(-180) <= lng <= Decimal(180)):
                    raise CommandError(f"Row {line} ({stop_id}): coordinates out of range")
                coordinates[stop_id] = (lat, lng)
        finally:
            workbook.close()

        existing = set(BusStop.objects.values_list("stop_id", flat=True))
        supplied = set(coordinates)
        missing = sorted(existing - supplied)
        unknown = sorted(supplied - existing)
        if missing or unknown:
            raise CommandError(
                f"Stop_ID mismatch; missing workbook IDs: {missing}; IDs absent from database: {unknown}"
            )

        for stop_id, (latitude, longitude) in coordinates.items():
            BusStop.objects.filter(pk=stop_id).update(latitude=latitude, longitude=longitude)

        invalid = []
        for stop in BusStop.objects.only("stop_id", "latitude", "longitude"):
            if (stop.latitude is None or stop.longitude is None
                    or not stop.latitude.is_finite() or not stop.longitude.is_finite()
                    or not Decimal(-90) <= stop.latitude <= Decimal(90)
                    or not Decimal(-180) <= stop.longitude <= Decimal(180)):
                invalid.append(stop.stop_id)
        if invalid:
            raise CommandError(f"Coordinate validation failed for stops: {invalid}")

        self.stdout.write(self.style.SUCCESS(
            f"Updated and validated coordinates for {len(coordinates)} existing bus stops; "
            "no stop, service, or timing records were created or removed."
        ))
