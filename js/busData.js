/**
 * SmartBus Temporary Sample Dataset (Udupi - Mangaluru Private Bus Corridor)
 * --------------------------------------------------------------------------
 * NOTE: All schedules, bus names, and timings below are illustrative sample data
 * for frontend prototyping. They are NOT verified real-time or official timetables.
 *
 * Future Backend Integration (Python Django + PostgreSQL):
 * Replace this static dataset with REST API responses from Django endpoints:
 *   - GET /api/stops/
 *   - GET /api/routes/
 *   - GET /api/journeys/?from=<stop>&to=<stop>&date=YYYY-MM-DD
 *   - GET /api/departures/?filter=<type>
 */

const BUS_DATA = {
  metadata: {
    corridor: "Udupi – Mangaluru Coastal Corridor (NH-66)",
    disclaimer: "Illustrative sample schedules for prototype demonstration only — not live tracking or verified timetables.",
    totalCorridorKm: 60
  },

  stops: [
    {
      id: "udupi",
      name: "Udupi",
      standName: "Udupi Service Bus Stand",
      area: "Udupi Taluk",
      landmark: "Near City Bus Stand & Clock Tower",
      routesCount: 18,
      facilities: ["Covered Shelter", "Transfer Hub", "Enquiry Counter"],
      lat: 13.3409,
      lng: 74.7421,
      mapPos: { x: 18, y: 24 }
    },
    {
      id: "manipal",
      name: "Manipal",
      standName: "Tiger Circle Bus Stop",
      area: "Manipal University Town",
      landmark: "Tiger Circle Junction",
      routesCount: 12,
      facilities: ["Student Hub", "Frequent Shuttles"],
      lat: 13.3525,
      lng: 74.7868,
      mapPos: { x: 44, y: 16 }
    },
    {
      id: "katapady",
      name: "Katapady",
      standName: "Katapady Junction Stop",
      area: "Udupi District",
      landmark: "NH-66 Main Junction",
      routesCount: 10,
      facilities: ["Highway Bay", "Auto Stand"],
      lat: 13.2756,
      lng: 74.7453,
      mapPos: { x: 24, y: 42 }
    },
    {
      id: "kaup",
      name: "Kaup",
      standName: "Kaup Bus Stand",
      area: "Kaup Taluk",
      landmark: "Opposite Kaup Market Road",
      routesCount: 14,
      facilities: ["Covered Shelter", "Highway Stop"],
      lat: 13.2244,
      lng: 74.7495,
      mapPos: { x: 40, y: 50 }
    },
    {
      id: "padubidri",
      name: "Padubidri",
      standName: "Padubidri Bus Stand",
      area: "Udupi District",
      landmark: "Karkala Road Cross, NH-66",
      routesCount: 13,
      facilities: ["Transfer Point", "Drinking Water"],
      lat: 13.1394,
      lng: 74.7753,
      mapPos: { x: 54, y: 58 }
    },
    {
      id: "mulki",
      name: "Mulki",
      standName: "Mulki Bus Stand",
      area: "Dakshina Kannada",
      landmark: "Near Mulki Town Junction",
      routesCount: 11,
      facilities: ["Covered Shelter", "Town Junction"],
      lat: 13.0914,
      lng: 74.7932,
      mapPos: { x: 64, y: 69 }
    },
    {
      id: "surathkal",
      name: "Surathkal",
      standName: "Surathkal Bus Stand",
      area: "Mangaluru North",
      landmark: "Near NITK & Govinda Dasa College",
      routesCount: 16,
      facilities: ["Transfer Hub", "Highway Bay"],
      lat: 13.0108,
      lng: 74.7943,
      mapPos: { x: 74, y: 78 }
    },
    {
      id: "kottara-chowki",
      name: "Kottara Chowki",
      standName: "Kottara Chowki Stop",
      area: "Mangaluru City",
      landmark: "NH-66 Flyover Junction",
      routesCount: 15,
      facilities: ["City Link", "Highway Stop"],
      lat: 12.8998,
      lng: 74.8384,
      mapPos: { x: 86, y: 66 }
    },
    {
      id: "mangaluru",
      name: "Mangaluru",
      standName: "State Bank Private Bus Stand",
      area: "Mangaluru Central",
      landmark: "Hampankatta / State Bank Circle",
      routesCount: 24,
      facilities: ["Major Terminus", "Covered Platforms", "City Bus Link"],
      lat: 12.8632,
      lng: 74.8355,
      mapPos: { x: 82, y: 88 }
    }
  ],

  popularRoutes: [
    {
      id: "route-udupi-mlr",
      from: "Udupi",
      to: "Mangaluru",
      duration: "1 hr 30 min",
      distanceKm: 58,
      busType: "Express",
      frequency: "Every 15–20 mins (Sample)",
      sampleDeparture: "07:30 AM – 08:30 PM",
      badge: "Most Popular",
      summary: "Fast coastal highway corridor via Kaup, Padubidri, Mulki and Surathkal.",
      intermediateStops: [
        { stop: "Udupi", timeOffset: "0 min", landmark: "Service Bus Stand" },
        { stop: "Katapady", timeOffset: "+14 min", landmark: "NH-66 Junction" },
        { stop: "Kaup", timeOffset: "+24 min", landmark: "Kaup Market Cross" },
        { stop: "Padubidri", timeOffset: "+38 min", landmark: "Karkala Cross" },
        { stop: "Mulki", timeOffset: "+50 min", landmark: "Mulki Bus Stand" },
        { stop: "Surathkal", timeOffset: "+64 min", landmark: "NITK / Surathkal" },
        { stop: "Kottara Chowki", timeOffset: "+78 min", landmark: "Kottara Flyover" },
        { stop: "Mangaluru", timeOffset: "+90 min", landmark: "State Bank Stand" }
      ]
    },
    {
      id: "route-manipal-mlr",
      from: "Manipal",
      to: "Mangaluru",
      duration: "1 hr 45 min",
      distanceKm: 63,
      busType: "Express",
      frequency: "Every 25–30 mins (Sample)",
      sampleDeparture: "07:45 AM – 07:45 PM",
      badge: "Campus Corridor",
      summary: "Direct private express connecting Manipal Tiger Circle to State Bank via Udupi.",
      intermediateStops: [
        { stop: "Manipal", timeOffset: "0 min", landmark: "Tiger Circle" },
        { stop: "Udupi", timeOffset: "+15 min", landmark: "Service Bus Stand" },
        { stop: "Kaup", timeOffset: "+38 min", landmark: "Kaup Bus Stand" },
        { stop: "Padubidri", timeOffset: "+52 min", landmark: "Padubidri Stand" },
        { stop: "Surathkal", timeOffset: "+78 min", landmark: "Surathkal Stand" },
        { stop: "Mangaluru", timeOffset: "+105 min", landmark: "State Bank Stand" }
      ]
    },
    {
      id: "route-udupi-surathkal",
      from: "Udupi",
      to: "Surathkal",
      duration: "1 hr 05 min",
      distanceKm: 42,
      busType: "Service",
      frequency: "Every 20 mins (Sample)",
      sampleDeparture: "07:15 AM – 08:15 PM",
      badge: "Student Commute",
      summary: "All-stop private service covering coastal towns up to Surathkal & NITK.",
      intermediateStops: [
        { stop: "Udupi", timeOffset: "0 min", landmark: "Service Bus Stand" },
        { stop: "Katapady", timeOffset: "+15 min", landmark: "NH-66 Junction" },
        { stop: "Kaup", timeOffset: "+26 min", landmark: "Kaup Bus Stand" },
        { stop: "Padubidri", timeOffset: "+41 min", landmark: "Padubidri Stand" },
        { stop: "Mulki", timeOffset: "+53 min", landmark: "Mulki Bus Stand" },
        { stop: "Surathkal", timeOffset: "+65 min", landmark: "Surathkal Stand" }
      ]
    },
    {
      id: "route-mlr-udupi",
      from: "Mangaluru",
      to: "Udupi",
      duration: "1 hr 35 min",
      distanceKm: 58,
      busType: "Express",
      frequency: "Every 15–20 mins (Sample)",
      sampleDeparture: "07:00 AM – 08:45 PM",
      badge: "Return Corridor",
      summary: "Northbound private express from State Bank Stand to Udupi Service Bus Stand.",
      intermediateStops: [
        { stop: "Mangaluru", timeOffset: "0 min", landmark: "State Bank Stand" },
        { stop: "Kottara Chowki", timeOffset: "+14 min", landmark: "Kottara Flyover" },
        { stop: "Surathkal", timeOffset: "+28 min", landmark: "Surathkal Stand" },
        { stop: "Mulki", timeOffset: "+42 min", landmark: "Mulki Bus Stand" },
        { stop: "Padubidri", timeOffset: "+55 min", landmark: "Padubidri Stand" },
        { stop: "Kaup", timeOffset: "+70 min", landmark: "Kaup Bus Stand" },
        { stop: "Udupi", timeOffset: "+95 min", landmark: "Service Bus Stand" }
      ]
    },
    {
      id: "route-manipal-udupi",
      from: "Manipal",
      to: "Udupi",
      duration: "18 min",
      distanceKm: 6,
      busType: "Shuttle",
      frequency: "Every 5–10 mins (Sample)",
      sampleDeparture: "06:45 AM – 09:30 PM",
      badge: "High Frequency",
      summary: "Short-hop town shuttle connecting Manipal Tiger Circle with Udupi Bus Stand.",
      intermediateStops: [
        { stop: "Manipal", timeOffset: "0 min", landmark: "Tiger Circle" },
        { stop: "Udupi", timeOffset: "+18 min", landmark: "Service Bus Stand" }
      ]
    },
    {
      id: "route-kaup-mlr",
      from: "Kaup",
      to: "Mangaluru",
      duration: "1 hr 10 min",
      distanceKm: 44,
      busType: "Express",
      frequency: "Every 20 mins (Sample)",
      sampleDeparture: "07:20 AM – 08:00 PM",
      badge: "Highway Link",
      summary: "Convenient coastal boarding from Kaup toward Padubidri, Surathkal and Mangaluru.",
      intermediateStops: [
        { stop: "Kaup", timeOffset: "0 min", landmark: "Kaup Bus Stand" },
        { stop: "Padubidri", timeOffset: "+14 min", landmark: "Padubidri Stand" },
        { stop: "Mulki", timeOffset: "+26 min", landmark: "Mulki Bus Stand" },
        { stop: "Surathkal", timeOffset: "+40 min", landmark: "Surathkal Stand" },
        { stop: "Kottara Chowki", timeOffset: "+56 min", landmark: "Kottara Flyover" },
        { stop: "Mangaluru", timeOffset: "+70 min", landmark: "State Bank Stand" }
      ]
    }
  ],

  schedules: [
    {
      id: "bus-101",
      routeId: "route-udupi-mlr",
      busName: "Coastal Star Express (Sample)",
      busNumber: "KA-20-SB-01",
      busType: "Express",
      from: "Udupi",
      to: "Mangaluru",
      departure: "08:30 AM",
      arrival: "10:00 AM",
      duration: "1 hr 30 min",
      distanceKm: 58,
      gpsAvailable: false,
      days: "Daily (Sample)",
      stops: [
        { stop: "Udupi", time: "08:30 AM" },
        { stop: "Katapady", time: "08:44 AM" },
        { stop: "Kaup", time: "08:54 AM" },
        { stop: "Padubidri", time: "09:08 AM" },
        { stop: "Mulki", time: "09:20 AM" },
        { stop: "Surathkal", time: "09:34 AM" },
        { stop: "Kottara Chowki", time: "09:48 AM" },
        { stop: "Mangaluru", time: "10:00 AM" }
      ]
    },
    {
      id: "bus-102",
      routeId: "route-udupi-mlr",
      busName: "Karavali Liner (Sample)",
      busNumber: "KA-20-SB-04",
      busType: "Express",
      from: "Udupi",
      to: "Mangaluru",
      departure: "09:15 AM",
      arrival: "10:45 AM",
      duration: "1 hr 30 min",
      distanceKm: 58,
      gpsAvailable: false,
      days: "Daily (Sample)",
      stops: [
        { stop: "Udupi", time: "09:15 AM" },
        { stop: "Kaup", time: "09:38 AM" },
        { stop: "Padubidri", time: "09:52 AM" },
        { stop: "Mulki", time: "10:04 AM" },
        { stop: "Surathkal", time: "10:18 AM" },
        { stop: "Mangaluru", time: "10:45 AM" }
      ]
    },
    {
      id: "bus-103",
      routeId: "route-manipal-mlr",
      busName: "Manipal Coastal Express (Sample)",
      busNumber: "KA-20-SB-09",
      busType: "Express",
      from: "Manipal",
      to: "Mangaluru",
      departure: "09:00 AM",
      arrival: "10:45 AM",
      duration: "1 hr 45 min",
      distanceKm: 63,
      gpsAvailable: false,
      days: "Daily (Sample)",
      stops: [
        { stop: "Manipal", time: "09:00 AM" },
        { stop: "Udupi", time: "09:15 AM" },
        { stop: "Kaup", time: "09:38 AM" },
        { stop: "Padubidri", time: "09:52 AM" },
        { stop: "Surathkal", time: "10:18 AM" },
        { stop: "Mangaluru", time: "10:45 AM" }
      ]
    },
    {
      id: "bus-104",
      routeId: "route-udupi-surathkal",
      busName: "Malpe-Surathkal Service (Sample)",
      busNumber: "KA-20-SB-12",
      busType: "Service",
      from: "Udupi",
      to: "Surathkal",
      departure: "10:15 AM",
      arrival: "11:20 AM",
      duration: "1 hr 05 min",
      distanceKm: 42,
      gpsAvailable: false,
      days: "Mon–Sat (Sample)",
      stops: [
        { stop: "Udupi", time: "10:15 AM" },
        { stop: "Katapady", time: "10:30 AM" },
        { stop: "Kaup", time: "10:41 AM" },
        { stop: "Padubidri", time: "10:56 AM" },
        { stop: "Mulki", time: "11:08 AM" },
        { stop: "Surathkal", time: "11:20 AM" }
      ]
    },
    {
      id: "bus-105",
      routeId: "route-mlr-udupi",
      busName: "Netravati Express (Sample)",
      busNumber: "KA-19-SB-03",
      busType: "Express",
      from: "Mangaluru",
      to: "Udupi",
      departure: "10:30 AM",
      arrival: "12:05 PM",
      duration: "1 hr 35 min",
      distanceKm: 58,
      gpsAvailable: false,
      days: "Daily (Sample)",
      stops: [
        { stop: "Mangaluru", time: "10:30 AM" },
        { stop: "Kottara Chowki", time: "10:44 AM" },
        { stop: "Surathkal", time: "10:58 AM" },
        { stop: "Mulki", time: "11:12 AM" },
        { stop: "Padubidri", time: "11:25 AM" },
        { stop: "Kaup", time: "11:40 AM" },
        { stop: "Udupi", time: "12:05 PM" }
      ]
    },
    {
      id: "bus-106",
      routeId: "route-manipal-udupi",
      busName: "Tiger Circle Shuttle (Sample)",
      busNumber: "KA-20-SB-18",
      busType: "Shuttle",
      from: "Manipal",
      to: "Udupi",
      departure: "08:05 AM",
      arrival: "08:23 AM",
      duration: "18 min",
      distanceKm: 6,
      gpsAvailable: false,
      days: "Daily (Sample)",
      stops: [
        { stop: "Manipal", time: "08:05 AM" },
        { stop: "Udupi", time: "08:23 AM" }
      ]
    },
    {
      id: "bus-107",
      routeId: "route-manipal-udupi",
      busName: "Udupi-Manipal Link (Sample)",
      busNumber: "KA-20-SB-21",
      busType: "Shuttle",
      from: "Udupi",
      to: "Manipal",
      departure: "12:15 PM",
      arrival: "12:33 PM",
      duration: "18 min",
      distanceKm: 6,
      gpsAvailable: false,
      days: "Daily (Sample)",
      stops: [
        { stop: "Udupi", time: "12:15 PM" },
        { stop: "Manipal", time: "12:33 PM" }
      ]
    },
    {
      id: "bus-108",
      routeId: "route-mlr-udupi",
      busName: "Seashore Service (Sample)",
      busNumber: "KA-19-SB-08",
      busType: "Service",
      from: "Mangaluru",
      to: "Udupi",
      departure: "11:45 AM",
      arrival: "01:30 PM",
      duration: "1 hr 45 min",
      distanceKm: 58,
      gpsAvailable: false,
      days: "Daily (Sample)",
      stops: [
        { stop: "Mangaluru", time: "11:45 AM" },
        { stop: "Kottara Chowki", time: "12:00 PM" },
        { stop: "Surathkal", time: "12:16 PM" },
        { stop: "Mulki", time: "12:32 PM" },
        { stop: "Padubidri", time: "12:47 PM" },
        { stop: "Kaup", time: "01:02 PM" },
        { stop: "Katapady", time: "01:14 PM" },
        { stop: "Udupi", time: "01:30 PM" }
      ]
    }
  ]
};
