/** SmartBus public runtime settings. Google keys are provided by Django .env. */
(function initSmartBusConfig() {
  const djangoInjected = window.SMARTBUS_DJANGO_CONFIG || {};
  window.SMARTBUS_CONFIG = {
    USE_REMOTE_API: djangoInjected.USE_REMOTE_API !== undefined
      ? Boolean(djangoInjected.USE_REMOTE_API)
      : true,
    API_BASE_URL: djangoInjected.API_BASE_URL || "http://127.0.0.1:8000/api",
    WS_BASE_URL: djangoInjected.WS_BASE_URL || ""
  };
})();
