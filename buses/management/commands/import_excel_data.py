"""Import the three SmartBus source workbooks into PostgreSQL."""
import os
from datetime import datetime, time
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from openpyxl import load_workbook

from buses.models import BusService, BusStop, ServiceStopTiming


EXPECTED = {
    "1_Bus_Services.xlsx": ["Service_ID", "Service_Name", "Route"],
    "2_Bus_Stops.xlsx": ["Stop_ID", "Stop_Name"],
    "3_Service_Stop_Timings.xlsx": [
        "Service_Stop_Key", "Service_ID", "Stop_ID", "Stop_Sequence", "Arrival_Time", "Departure_Time"
    ],
}


def rows_from(path, filename):
    workbook = load_workbook(path, read_only=True, data_only=True)
    sheet = workbook.active
    iterator = sheet.iter_rows(values_only=True)
    headers = [str(value).strip() if value is not None else "" for value in next(iterator, ())]
    if headers != EXPECTED[filename]:
        raise CommandError(f"{filename}: unexpected columns {headers!r}; expected {EXPECTED[filename]!r}")
    for line, values in enumerate(iterator, start=2):
        yield line, dict(zip(headers, values))


def clean(value):
    return str(value).strip() if value is not None else ""


def parse_time(value):
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value.time()
    if isinstance(value, time):
        return value
    if isinstance(value, (int, float)):
        seconds = round(float(value) * 86400) % 86400
        return time(seconds // 3600, (seconds % 3600) // 60, seconds % 60)
    return datetime.strptime(clean(value), "%H:%M:%S").time()


class Command(BaseCommand):
    help = "Validate and import the SmartBus Excel workbooks (safe to rerun)."

    def add_arguments(self, parser):
        parser.add_argument("--data-dir", default=os.getenv("EXCEL_DATA_DIR", "data"))

    @transaction.atomic
    def handle(self, *args, **options):
        folder = Path(options["data_dir"])
        files = {name: folder / name for name in EXPECTED}
        missing = [str(path) for path in files.values() if not path.is_file()]
        if missing:
            raise CommandError("Missing workbook(s): " + ", ".join(missing))

        service_rows = list(rows_from(files["1_Bus_Services.xlsx"], "1_Bus_Services.xlsx"))
        stop_rows = list(rows_from(files["2_Bus_Stops.xlsx"], "2_Bus_Stops.xlsx"))
        timing_rows = list(rows_from(files["3_Service_Stop_Timings.xlsx"], "3_Service_Stop_Timings.xlsx"))
        report = {"services": 0, "stops": 0, "timings": 0, "skipped": []}

        services = {}
        for line, row in service_rows:
            key, name, route = (clean(row[col]) for col in EXPECTED["1_Bus_Services.xlsx"])
            if not key or not name or not route:
                report["skipped"].append(f"services row {line}: missing required value")
                continue
            services[key], created = BusService.objects.update_or_create(
                service_id=key, defaults={"service_name": name, "route": route}
            )
            report["services"] += 1

        stops = {}
        for line, row in stop_rows:
            key, name = (clean(row[col]) for col in EXPECTED["2_Bus_Stops.xlsx"])
            if not key or not name:
                report["skipped"].append(f"stops row {line}: missing required value")
                continue
            stops[key], created = BusStop.objects.update_or_create(stop_id=key, defaults={"stop_name": name})
            report["stops"] += 1

        for line, row in timing_rows:
            key, service_id, stop_id = (clean(row[col]) for col in EXPECTED["3_Service_Stop_Timings.xlsx"][:3])
            try:
                sequence = int(row["Stop_Sequence"])
                service = services.get(service_id) or BusService.objects.get(pk=service_id)
                stop = stops.get(stop_id) or BusStop.objects.get(pk=stop_id)
                arrival, departure = parse_time(row["Arrival_Time"]), parse_time(row["Departure_Time"])
                if not key or sequence < 1 or (arrival is None and departure is None):
                    raise ValueError("missing key, invalid sequence, or both times are empty")
            except (ValueError, TypeError, BusService.DoesNotExist, BusStop.DoesNotExist) as exc:
                report["skipped"].append(f"timings row {line}: {exc}")
                continue
            ServiceStopTiming.objects.update_or_create(
                service_stop_key=key,
                defaults={"service": service, "stop": stop, "stop_sequence": sequence,
                          "arrival_time": arrival, "departure_time": departure},
            )
            report["timings"] += 1

        self.stdout.write(self.style.SUCCESS(
            f"Import complete: {report['services']} services, {report['stops']} stops, "
            f"{report['timings']} timings; {len(report['skipped'])} skipped."
        ))
        for issue in report["skipped"]:
            self.stdout.write(self.style.WARNING(issue))
