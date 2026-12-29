"""Convert Udupi <-> Kundapura GTFS trips from udupi_gtfs.zip into SmartBus Excel format
and optionally import them into the Django database.

Usage (from project root):
    .venv\\Scripts\\python.exe data\\external\\convert_gtfs_to_smartbus.py --import-db
"""
import argparse
import csv
import io
import os
import sys
import zipfile
from collections import defaultdict
from datetime import time
from pathlib import Path

from openpyxl import Workbook

ROOT = Path(__file__).resolve().parents[2]
GTFS_ZIP = ROOT / "data" / "external" / "udupi_gtfs.zip"
DATA_DIR = ROOT / "data"

OUT_SERVICES = DATA_DIR / "1_Bus_Services_GTFS.xlsx"
OUT_STOPS = DATA_DIR / "2_Bus_Stops_GTFS.xlsx"
OUT_TIMINGS = DATA_DIR / "3_Service_Stop_Timings_GTFS.xlsx"

# Map GTFS stop names (lowercased, stripped) onto existing SmartBus Stop_IDs (ST01-ST17).
EXISTING_STOP_MAP = {
    "kundapura": "ST04",
    "kundapura bus stand": "ST04",
    "shastri circle kundapura": "ST04",
    "surgon hospital": "ST07",
    "koteshwara": "ST08",
    "kumbashi": "ST09",
    "tekkatte": "ST10",
    "kota bus stand": "ST11",
    "saligrama": "ST12",
    "sastana": "ST13",
    "brahmavara": "ST14",
    "brahmavara bus stand": "ST14",
    "brahmavara bus stop": "ST14",
    "uppur": "ST15",
    "udupi": "ST17",
    "udupi bus stand": "ST17",
    "udupi service bus stand": "ST17",
    "udupi opp mythri travels": "ST17",
}

START_SERVICE_NUM = 637  # Follows existing BUS001..BUS636
START_STOP_NUM = 18      # Follows existing ST01..ST17


def normalize_time_str(val):
    if not val:
        return None
    parts = val.strip().split(":")
    h, m, s = int(parts[0]) % 24, int(parts[1]), int(parts[2])
    return f"{h:02d}:{m:02d}:{s:02d}"


def write_sheet(path, headers, rows):
    wb = Workbook()
    ws = wb.active
    ws.title = "Sheet1"
    ws.append(headers)
    for row in rows:
        ws.append(row)
    wb.save(path)


def extract_gtfs():
    with zipfile.ZipFile(GTFS_ZIP) as z:
        def read_csv(name):
            return list(csv.DictReader(io.TextIOWrapper(z.open(name), encoding="utf-8-sig")))

        agencies = {a["agency_id"]: a["agency_name"].strip() for a in read_csv("agency.txt")}
        routes = {r["route_id"]: r for r in read_csv("routes.txt")}
        stops = {s["stop_id"]: s for s in read_csv("stops.txt")}
        trips = {t["trip_id"]: t for t in read_csv("trips.txt")}
        stop_times = read_csv("stop_times.txt")

    k_stops = {sid for sid, s in stops.items() if "kundapur" in s.get("stop_name", "").lower()}
    u_stops = {sid for sid, s in stops.items() if "udupi" in s.get("stop_name", "").lower()}

    trip_st = defaultdict(list)
    for st in stop_times:
        trip_st[st["trip_id"]].append(st)

    # Collect segments sorted deterministically by direction and departure time
    segments = []
    new_stop_coords = defaultdict(list)  # normalized_name -> [(display_name, lat, lon)]

    for tid, seq in trip_st.items():
        seq.sort(key=lambda x: int(x["stop_sequence"]))
        u_idxs = [i for i, x in enumerate(seq) if x["stop_id"] in u_stops]
        k_idxs = [i for i, x in enumerate(seq) if x["stop_id"] in k_stops]
        if not u_idxs or not k_idxs:
            continue
        u_i, k_i = u_idxs[0], k_idxs[0]
        if u_i < k_i:
            route_label = "Udupi to Kundapur"
            seg = seq[u_i:k_i + 1]
        elif k_i < u_i:
            route_label = "Kundapur to Udupi"
            seg = seq[k_i:u_i + 1]
        else:
            continue

        dep0 = normalize_time_str(seg[0].get("departure_time") or seg[0].get("arrival_time")) or "00:00:00"
        trip = trips[tid]
        route = routes[trip["route_id"]]
        agency_name = agencies.get(route.get("agency_id", ""), "GTFS")
        short_name = (route.get("route_short_name") or route.get("route_long_name") or "").strip()
        service_name = f"{agency_name} - {short_name}" if short_name else agency_name
        service_name = service_name[:120]

        for x in seg:
            s = stops[x["stop_id"]]
            raw_name = s["stop_name"].strip()
            norm = raw_name.lower()
            if norm not in EXISTING_STOP_MAP:
                new_stop_coords[norm].append((raw_name, float(s["stop_lat"]), float(s["stop_lon"])))

        segments.append((route_label, dep0, tid, service_name, seg))

    segments.sort(key=lambda item: (item[0], item[1], item[2]))

    # Assign new Stop_IDs ST18+ for new intermediate stops (averaged lat/lon across opposite sides)
    name_to_stop_id = dict(EXISTING_STOP_MAP)
    stop_rows = []
    next_stop = START_STOP_NUM
    for norm in sorted(new_stop_coords.keys()):
        entries = new_stop_coords[norm]
        display_name = entries[0][0][:150]
        avg_lat = round(sum(e[1] for e in entries) / len(entries), 6)
        avg_lon = round(sum(e[2] for e in entries) / len(entries), 6)
        stop_id = f"ST{next_stop:02d}"
        next_stop += 1
        name_to_stop_id[norm] = stop_id
        stop_rows.append([stop_id, display_name, avg_lat, avg_lon])

    service_rows = []
    timing_rows = []
    next_service = START_SERVICE_NUM
    skipped_stops = 0

    for route_label, _dep0, _tid, service_name, seg in segments:
        # Collapse duplicate mapped stop_ids inside the same trip to satisfy uniq_service_stop
        cleaned = []
        seen = set()
        for x in seg:
            norm = stops[x["stop_id"]]["stop_name"].strip().lower()
            sid = name_to_stop_id[norm]
            if sid in seen:
                skipped_stops += 1
                continue
            arr = normalize_time_str(x.get("arrival_time"))
            dep = normalize_time_str(x.get("departure_time"))
            if arr is None and dep is None:
                continue
            seen.add(sid)
            cleaned.append((sid, arr or dep, dep or arr))

        if len(cleaned) < 2:
            continue

        service_id = f"BUS{next_service:03d}"
        next_service += 1
        service_rows.append([service_id, service_name, route_label])

        last_idx = len(cleaned) - 1
        for idx, (sid, arr, dep) in enumerate(cleaned):
            seq_num = idx + 1
            arr_val = None if idx == 0 else arr
            dep_val = None if idx == last_idx else dep
            key = f"{service_id}_{sid}"
            timing_rows.append([key, service_id, sid, seq_num, arr_val, dep_val])

    write_sheet(OUT_SERVICES, ["Service_ID", "Service_Name", "Route"], service_rows)
    write_sheet(OUT_STOPS, ["Stop_ID", "Stop_Name", "Latitude", "Longitude"], stop_rows)
    write_sheet(
        OUT_TIMINGS,
        ["Service_Stop_Key", "Service_ID", "Stop_ID", "Stop_Sequence", "Arrival_Time", "Departure_Time"],
        timing_rows,
    )

    print(
        f"Wrote GTFS Excel workbooks:\n"
        f"  {OUT_SERVICES.name}: {len(service_rows)} services (BUS{START_SERVICE_NUM:03d}..BUS{next_service-1:03d})\n"
        f"  {OUT_STOPS.name}: {len(stop_rows)} new stops (ST{START_STOP_NUM:02d}..ST{next_stop-1:02d})\n"
        f"  {OUT_TIMINGS.name}: {len(timing_rows)} stop timings (deduped {skipped_stops} duplicate stop rows)"
    )
    return service_rows, stop_rows, timing_rows


def import_into_db(service_rows, stop_rows, timing_rows):
    sys.path.insert(0, str(ROOT))
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "smartbus_config.settings")
    import django
    django.setup()
    from django.db import transaction
    from buses.models import BusService, BusStop, ServiceStopTiming

    def to_time(val):
        if not val:
            return None
        h, m, s = (int(p) for p in val.split(":"))
        return time(h, m, s)

    with transaction.atomic():
        for stop_id, stop_name, lat, lon in stop_rows:
            BusStop.objects.update_or_create(
                stop_id=stop_id,
                defaults={"stop_name": stop_name, "latitude": lat, "longitude": lon},
            )
        for service_id, service_name, route in service_rows:
            BusService.objects.update_or_create(
                service_id=service_id,
                defaults={"service_name": service_name, "route": route},
            )
        for key, service_id, stop_id, seq_num, arr, dep in timing_rows:
            ServiceStopTiming.objects.update_or_create(
                service_stop_key=key,
                defaults={
                    "service_id": service_id,
                    "stop_id": stop_id,
                    "stop_sequence": seq_num,
                    "arrival_time": to_time(arr),
                    "departure_time": to_time(dep),
                },
            )

    print(
        f"DB totals after import: "
        f"{BusService.objects.count()} services, "
        f"{BusStop.objects.count()} stops, "
        f"{ServiceStopTiming.objects.count()} timings."
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--import-db", action="store_true", help="Also insert converted rows into Django DB.")
    args = parser.parse_args()
    service_rows, stop_rows, timing_rows = extract_gtfs()
    if args.import_db:
        import_into_db(service_rows, stop_rows, timing_rows)


if __name__ == "__main__":
    main()
