/** SmartBus public runtime settings. Google keys are provided by Django .env. */
(function initSmartBusConfig() {
  const djangoInjected = window.SMARTBUS_DJANGO_CONFIG || {};
  const isLocalHost = ["127.0.0.1", "localhost"].includes(window.location.hostname);
  // Live backend API URL (used on GitHub Pages, Netlify, and Vercel):
  const PRODUCTION_API_URL = "https://smart-bus-5cyo.vercel.app/api";

  window.SMARTBUS_CONFIG = {
    USE_REMOTE_API: djangoInjected.USE_REMOTE_API !== undefined
      ? Boolean(djangoInjected.USE_REMOTE_API)
      : true,
    API_BASE_URL: djangoInjected.API_BASE_URL || (
      isLocalHost
        ? "http://127.0.0.1:8000/api"
        : window.location.hostname.endsWith(".vercel.app")
          ? `${window.location.origin}/api`
          : PRODUCTION_API_URL
    ),
    WS_BASE_URL: djangoInjected.WS_BASE_URL || ""
  };
})();
