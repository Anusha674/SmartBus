# SmartBus – Intelligent Bus Journey Planner

A responsive platform for planning private bus journeys across the **Udupi – Kundapura** coastal corridor in Karnataka, built with **Django, Leaflet/OpenStreetMap + OSRM real road routing, Bootstrap 5, and modular Vanilla JavaScript**.

## Quick Start (For Teammates)
The repository includes the pre-populated SQLite database (`db.sqlite3` with 879 services, 43 stops with coordinates, and 9,870 timings) and defaults to SQLite when no `.env` is present, so you can run the exact same app in 3 steps:

```bash
# 1. Create virtual environment & install dependencies
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt

# 2. Start the Django backend (Terminal 1)
.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000

# 3. Start the static frontend (Terminal 2)
.venv\Scripts\python.exe -m http.server 5500 --bind 127.0.0.1
```

Then open **http://127.0.0.1:5500/index.html** in your browser.
- **Route Map**: `http://127.0.0.1:5500/route-map.html?busId=BUS334`
- **Admin Login**: `http://127.0.0.1:8000/auth/admin/login/` (`admin` / `Admin@12345` — local dev account; change before deploying)
- **User Login / Register**: `http://127.0.0.1:8000/auth/user/login/` · `http://127.0.0.1:8000/auth/user/register/`

*(No Google Maps API key is required — maps automatically use OpenStreetMap + Esri Satellite tiles via Leaflet and OSRM road routing. To use PostgreSQL or Google Maps, copy `.env.example` to `.env` and set `DB_ENGINE=postgresql` and/or your Google Maps keys.)*

---

A responsive frontend platform for planning private bus journeys across the **Udupi – Mangaluru** coastal corridor in Karnataka, built with **HTML5, CSS3, Bootstrap 5, modular Vanilla JavaScript, and Google Maps JavaScript API integration**.

## Project Structure
```text
smartbus/
├── index.html            # Passenger journey planner homepage
├── route-map.html        # Google Maps scheduled route and stop map
├── admin.html            # Route Studio (sample dataset inspector)
├── css/
│   └── style.css         # Navy & sky-blue theme, route map & responsive styles
├── js/
│   ├── config.js         # Runtime Django API URLs (no API keys)
│   ├── config.example.js # Template showing safe frontend configuration fields
│   ├── busData.js        # Temporary Udupi–Mangaluru sample stops, routes & schedules
│   ├── apiService.js     # Data, route, and WebSocket live-tracking service layer
│   ├── routeMap.js       # Google Maps scheduled route and actual GPS feed display
│   └── main.js           # Homepage UI controller (search, autocomplete, modals, map)
├── .env.example          # Django + PostgreSQL + Google Maps key env template
└── .gitignore
```

## Google Maps Setup & API Key Configuration
1. In Google Cloud Console, enable **Maps JavaScript API** and **Routes API** for the project and configure billing. **Geocoding API is not required**; route endpoints use the latitude/longitude values already stored in PostgreSQL.
2. Keep the two keys separate:
   - `GOOGLE_MAPS_BROWSER_KEY` is served to the browser by `GET /api/maps/config/`. Restrict it to **Maps JavaScript API** and HTTP referrers `http://127.0.0.1:5500/*`, `http://localhost:5500/*`, plus your production site origin.
   - `GOOGLE_MAPS_SERVER_KEY` stays in Django and calls **Routes API** only. Restrict it to the backend server IP and Routes API. Do not put it in JavaScript or return it from any API.
3. Set both values in the untracked `.env` file beside `manage.py`; set `GOOGLE_MAPS_MAP_ID` to your Cloud Map ID for advanced markers, or leave `DEMO_MAP_ID`. `.gitignore` excludes `.env` and browser-local config files. Never commit keys.
4. Restart Django after changing `.env`. The frontend obtains the public browser key from `/api/maps/config/`; no key belongs in `js/config.js`.
5. The existing Open Route links pass the selected service and search endpoints to `route-map.html`. Django reads its ordered stop timings and coordinates from PostgreSQL and calls Routes API with every intermediate stop in `stop_sequence` order; it does not request waypoint optimization. The map opens in Hybrid view and offers Roadmap, Satellite, and Hybrid. A clearly labeled demo bus can be played or paused along a successfully calculated road route; this is simulated movement, not live GPS.
6. If either key is missing, or Routes API cannot calculate the route, the page displays an error and does not draw a substitute route line. Stop details remain sourced from the database. No bus position is described as live unless a real GPS feed sends updates.

## Running Locally
1. In one terminal, start Django so the nearby search can use PostgreSQL:
   ```bash
   .venv/Scripts/python.exe manage.py runserver 127.0.0.1:8000
   ```
2. In another terminal, open the `smartbus` folder in VS Code and launch `index.html` with **Live Server**, or run:
   ```bash
   python -m http.server 5500 --bind 127.0.0.1
   ```
3. Open `http://127.0.0.1:5500/index.html` in your browser and click **Find Nearby Bus Stops**. Allow the browser location prompt. Location works on HTTPS or localhost; it is requested only after the click and is sent to Django for that request only.

## Django + PostgreSQL Backend
The Django API reads bus services, stops, and ordered stop timings from PostgreSQL. The frontend config is set to use `http://127.0.0.1:8000/api` by default.

Start the backend from the project folder (the nearby stop API reads the existing PostgreSQL table; no workbook re-import is needed):
```bash
.venv/Scripts/python.exe manage.py runserver 127.0.0.1:8000
```

Nearby stops are ranked by Haversine distance from the current browser location. The UI shows the closest five first and offers **Show More** when further stops are returned. The endpoint is `POST /api/stops/nearby/`; other endpoints include `GET /api/stops/?q=<query>`, `GET /api/journeys/?from=<stop>&to=<stop>`, `GET /api/buses/`, service stop and route details, popular routes, and departures.

Live GPS WebSockets require a separate Django Channels setup and are not enabled. The route-map frontend already has a WebSocket client contract; it keeps real GPS status separate from the demo simulation.
- **Real-Time GPS WebSocket (Django Channels)**:
  - `ws(s)://<host>/ws/tracking/<bus_id>/` emitting JSON:
    `{ "bus_id": "bus-101", "lat": 13.2244, "lng": 74.7495, "speed_kmph": 42, "heading": 165, "timestamp": "2026-12-05T09:14:22+05:30" }`
  - Optional HTTP fallback: `GET /api/tracking/<bus_id>/latest/`

## Sign-In and Administration
The homepage links to separate Django-backed Admin Login and User Login pages. Passenger registration uses Django password hashing and creates non-staff accounts. Email addresses are unique without regard to letter case. Administrator access is assigned to Django staff accounts; there is no public administrator registration.

Create an authorized administrator account from the project folder:
```bash
python manage.py createsuperuser
```

Default local URLs:
- Admin Login: `http://127.0.0.1:8000/auth/admin/login/`
- Admin Dashboard: `http://127.0.0.1:8000/auth/admin/dashboard/`
- User Login: `http://127.0.0.1:8000/auth/user/login/`
- User Registration: `http://127.0.0.1:8000/auth/user/register/`
- User Homepage: `http://127.0.0.1:8000/auth/user/home/`

The Admin Dashboard links to Django Admin for bus services, stops, and timetable management. Staff-only JSON endpoints are available under `/api/admin/services/`, `/api/admin/stops/`, and `/api/admin/timings/`; they enforce Django model permissions and return HTTP 403 to passengers. Set `SMARTBUS_FRONTEND_URL` in `.env` if the static passenger site is hosted somewhere other than `http://127.0.0.1:5500/index.html`.
