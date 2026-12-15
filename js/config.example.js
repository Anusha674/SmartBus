/**
 * SmartBus Frontend Configuration Template
 * ----------------------------------------
 * Google Maps credentials stay in Django's environment. Only Django's public
 * maps-config endpoint returns the referrer-restricted browser key.
 *
 * SECURITY REMINDER:
 * - Only put a BROWSER-RESTRICTED API key here (restricted by HTTP Referrer in Google Cloud Console).
 * - NEVER put a server-side Google Maps API key, database credentials, or Django SECRET_KEY in frontend JS.
 * - Do not commit an actual production key into source control.
 */

window.SMARTBUS_CONFIG_TEMPLATE = {
  USE_REMOTE_API: false,
  API_BASE_URL: "/api",
  WS_BASE_URL: ""
};
