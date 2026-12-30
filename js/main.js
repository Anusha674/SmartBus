/**
 * SmartBus Frontend UI Controller
 * -------------------------------
 * Handles DOM rendering, user interactions, validation, autocomplete,
 * modals, interactive stop map, and toast notifications.
 * All bus/route queries are delegated to SmartBusAPI (js/apiService.js).
 */

document.addEventListener("DOMContentLoaded", async () => {
  const authBaseUrl = String((window.SMARTBUS_CONFIG || {}).API_BASE_URL || "http://127.0.0.1:8000/api")
    .replace(/\/$/, "").replace(/\/api$/, "") + "/auth";
  document.getElementById("adminLoginLink")?.setAttribute("href", `${authBaseUrl}/admin/login/`);
  document.getElementById("userLoginLink")?.setAttribute("href", `${authBaseUrl}/user/login/`);
  document.getElementById("footerAdminLoginLink")?.setAttribute("href", `${authBaseUrl}/admin/login/`);
  document.getElementById("trialLoginLink")?.setAttribute("href", `${authBaseUrl}/user/login/`);
  document.getElementById("trialRegisterLink")?.setAttribute("href", `${authBaseUrl}/user/register/`);
  document.getElementById("whyJoinBtn")?.setAttribute("href", `${authBaseUrl}/user/register/`);
  document.getElementById("gateLoginLink")?.setAttribute("href", `${authBaseUrl}/user/login/`);
  document.getElementById("gateRegisterLink")?.setAttribute("href", `${authBaseUrl}/user/register/`);
  // ---------- Helpers ----------
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toLocalIsoDate(dateObj) {
    return new Date(dateObj.getTime() - dateObj.getTimezoneOffset() * 60000)
      .toISOString()
      .split("T")[0];
  }

  function formatDisplayDate(isoDate) {
    return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function showToast(title, message, variant = "primary") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const iconMap = {
      primary: "bi-info-circle-fill text-primary",
      success: "bi-check-circle-fill text-success",
      warning: "bi-exclamation-triangle-fill text-warning",
      danger: "bi-x-circle-fill text-danger"
    };
    const iconClass = iconMap[variant] || iconMap.primary;

    const toastEl = document.createElement("div");
    toastEl.className = "toast border-0 shadow-lg rounded-3";
    toastEl.setAttribute("role", "alert");
    toastEl.setAttribute("aria-live", "assertive");
    toastEl.setAttribute("aria-atomic", "true");
    toastEl.innerHTML = `
      <div class="toast-header border-0 pb-1">
        <i class="bi ${iconClass} me-2"></i>
        <strong class="me-auto text-navy">${escapeHtml(title)}</strong>
        <button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
      <div class="toast-body pt-1 small text-secondary">${escapeHtml(message)}</div>
    `;
    container.appendChild(toastEl);

    const bsToast = new bootstrap.Toast(toastEl, { delay: 3400 });
    toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
    bsToast.show();
  }

  // ---------- Footer Year & Navbar Scroll Behavior ----------
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  const navbar = document.querySelector(".smart-navbar");
  const navLinks = document.querySelectorAll("#mainNav .nav-link[href^='#']");
  const navCollapseEl = document.getElementById("mainNav");

  window.addEventListener("scroll", () => {
    if (navbar) {
      navbar.classList.toggle("scrolled", window.scrollY > 18);
    }
    const scrollPos = window.scrollY + 120;
    navLinks.forEach((link) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      const inView =
        scrollPos >= target.offsetTop && scrollPos < target.offsetTop + target.offsetHeight;
      link.classList.toggle("active", inView);
    });
  });

  // Auto-close mobile navbar when a link is clicked
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (navCollapseEl && navCollapseEl.classList.contains("show")) {
        bootstrap.Collapse.getOrCreateInstance(navCollapseEl).hide();
      }
    });
  });

  // Quick-access "Find Buses" focus action
  document.querySelectorAll('[data-quick-action="focus-search"]').forEach((el) => {
    el.addEventListener("click", () => {
      setTimeout(() => document.getElementById("fromStop")?.focus(), 420);
    });
  });

  // ---------- Date Picker & Quick Pills ----------
  const dateInput = document.getElementById("journeyDate");
  const todayBtn = document.getElementById("dateTodayBtn");
  const tomorrowBtn = document.getElementById("dateTomorrowBtn");

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const todayIso = toLocalIsoDate(today);
  const tomorrowIso = toLocalIsoDate(tomorrow);

  dateInput.min = todayIso;
  dateInput.value = todayIso;

  function syncDatePills() {
    todayBtn.classList.toggle("active", dateInput.value === todayIso);
    tomorrowBtn.classList.toggle("active", dateInput.value === tomorrowIso);
  }

  todayBtn.addEventListener("click", () => {
    dateInput.value = todayIso;
    syncDatePills();
  });

  tomorrowBtn.addEventListener("click", () => {
    dateInput.value = tomorrowIso;
    syncDatePills();
  });

  dateInput.addEventListener("change", syncDatePills);

  // ---------- Stop Autocomplete ----------
  const allStops = await SmartBusAPI.getStops();
  const canonicalStopName = (name) => /^kundapura?$/i.test(String(name).trim())
    ? "kundapur"
    : String(name).trim().toLowerCase();
  const findAvailableStop = (name) => {
    const key = canonicalStopName(name);
    return allStops.find((stop) => canonicalStopName(stop.name) === key) || SmartBusAPI.getStopByName(name);
  };

  function setupAutocomplete(inputId, listId) {
    const input = document.getElementById(inputId);
    const list = document.getElementById(listId);
    let activeIndex = -1;
    let currentMatches = [];

    function closeList() {
      list.classList.remove("show");
      list.innerHTML = "";
      activeIndex = -1;
    }

    function renderMatches(matches) {
      currentMatches = matches;
      activeIndex = -1;
      if (!matches.length) {
        list.innerHTML = `<li class="px-3 py-2 small text-muted">No matching Udupi–Mangaluru stop found.</li>`;
        list.classList.add("show");
        return;
      }
      list.innerHTML = matches
        .map(
          (stop, idx) => `
          <li class="autocomplete-item" role="option" data-index="${idx}" data-stop="${escapeHtml(stop.name)}">
            <div>
              <strong>${escapeHtml(stop.name)}</strong>
              <small>${escapeHtml(stop.standName)}</small>
            </div>
            <div class="d-flex align-items-center gap-2"><span class="autocomplete-badge">${escapeHtml(stop.area)}</span>
              <button type="button" class="stop-info-action" data-stop-info-index="${idx}" aria-label="View information for ${escapeHtml(stop.name)}" title="View stop information"><i class="bi bi-info-circle"></i></button></div>
          </li>`
        )
        .join("");
      list.classList.add("show");
    }

    async function updateSuggestions() {
      const query = input.value.trim();
      let matches = await SmartBusAPI.getStops(query);
      // Do not preselect the corridor's far-end city when a field is first focused.
      // It remains available as soon as the passenger types a matching query.
      if (!query) {
        matches = matches.filter((stop) =>
          !/mangaluru|mangalore/i.test(`${stop.name} ${stop.standName} ${stop.area}`)
        );
      }
      renderMatches(matches);
    }

    input.addEventListener("focus", updateSuggestions);
    input.addEventListener("input", updateSuggestions);

    list.addEventListener("mousedown", (e) => {
      const infoButton = e.target.closest(".stop-info-action");
      if (infoButton) {
        e.preventDefault();
        const stop = currentMatches[Number(infoButton.dataset.stopInfoIndex)];
        closeList();
        if (stop) openStopInformation(stop.id, stop.name);
        return;
      }
      const item = e.target.closest(".autocomplete-item");
      if (!item) return;
      input.value = item.dataset.stop;
      closeList();
    });

    input.addEventListener("keydown", (e) => {
      const items = list.querySelectorAll(".autocomplete-item");
      if (!list.classList.contains("show") || !items.length) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % items.length;
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + items.length) % items.length;
      } else if (e.key === "Enter" && activeIndex >= 0) {
        e.preventDefault();
        input.value = currentMatches[activeIndex].name;
        closeList();
        return;
      } else if (e.key === "Escape") {
        closeList();
        return;
      } else {
        return;
      }

      items.forEach((el, idx) => el.classList.toggle("active", idx === activeIndex));
      items[activeIndex]?.scrollIntoView({ block: "nearest" });
    });

    document.addEventListener("click", (e) => {
      if (!input.contains(e.target) && !list.contains(e.target)) {
        closeList();
      }
    });
  }

  setupAutocomplete("fromStop", "fromAutocomplete");
  setupAutocomplete("toStop", "toAutocomplete");

  // ---------- Swap Source & Destination ----------
  const swapBtn = document.getElementById("swapStops");
  const fromInput = document.getElementById("fromStop");
  const toInput = document.getElementById("toStop");
  const preferredDepartureWrap = document.getElementById("preferredDepartureWrap");
  const preferredDepartureInput = document.getElementById("preferredDepartureTime");

  function isUdupiKundapurPair(from, to) {
    return String(from).trim().toLowerCase() === "udupi" && /^kundapura?$/i.test(String(to).trim());
  }

  function updatePreferredDepartureVisibility() {
    preferredDepartureWrap.classList.toggle(
      "d-none",
      !isUdupiKundapurPair(fromInput.value, toInput.value)
    );
  }

  fromInput.addEventListener("input", updatePreferredDepartureVisibility);
  toInput.addEventListener("input", updatePreferredDepartureVisibility);
  updatePreferredDepartureVisibility();

  swapBtn.addEventListener("click", () => {
    [fromInput.value, toInput.value] = [toInput.value, fromInput.value];
    updatePreferredDepartureVisibility();
    swapBtn.classList.toggle("rotated");
    showToast("Stops Swapped", `Route set to ${fromInput.value || "..."} → ${toInput.value || "..."}`, "primary");
  });

  // ---------- Route / Schedule Details Modal ----------
  const routeModalEl = document.getElementById("routeDetailsModal");
  const routeModal = new bootstrap.Modal(routeModalEl);
  let modalRoutePair = { from: "Udupi", to: "Mangaluru" };
  let activeStopInfo = null;
  let stopInfoRequestSequence = 0;

  const modalOpenMapLink = document.getElementById("modalOpenMapLink");

  function openModalWithStops({ kicker, title, subtitle, stops, from, to, mapHref }) {
    activeStopInfo = null;
    modalOpenMapLink.textContent = "Open Route Map";
    modalOpenMapLink.innerHTML = '<i class="bi bi-map me-1"></i>Open Route Map';
    document.getElementById("modalPlanRouteBtn").hidden = false;
    modalRoutePair = { from, to };
    if (modalOpenMapLink) {
      modalOpenMapLink.href = mapHref || "route-map.html";
      modalOpenMapLink.classList.remove("disabled");
      modalOpenMapLink.removeAttribute("aria-disabled");
    }
    document.getElementById("routeModalKicker").textContent = kicker;
    document.getElementById("routeModalTitle").textContent = title;

    const timelineHtml = stops
      .map(
        (s) => `
        <div class="timeline-item">
          <div>
            <strong class="text-navy d-block small">${escapeHtml(s.stop || s.name || s.stopName || "")}</strong>
            ${s.landmark ? `<small class="text-muted">${escapeHtml(s.landmark)}</small>` : ""}
          </div>
          <span class="badge bg-primary-subtle text-primary-emphasis rounded-pill">${escapeHtml(s.time || s.timeOffset || s.departure || s.arrival || "")}</span>
        </div>`
      )
      .join("");

    document.getElementById("routeModalBody").innerHTML = `
      <p class="small text-muted mb-3">${escapeHtml(subtitle)}</p>
      <div class="p-3 bg-light-page rounded-3 border">
        <div class="small fw-bold text-navy mb-2"><i class="bi bi-signpost-2 me-1 text-primary"></i>Intermediate Stops</div>
        <div class="stop-timeline">${timelineHtml}</div>
      </div>
      <p class="small text-muted mt-3 mb-0">
        <i class="bi bi-info-circle me-1"></i>Illustrative sample timings for prototype reference.
      </p>
    `;
    routeModal.show();
  }

  async function openStopInformation(stopId, stopName = "Bus Stop") {
    if (!stopId) return;
    activeStopInfo = { id: stopId, name: stopName, latitude: null, longitude: null };
    modalOpenMapLink.href = "#nearby";
    modalOpenMapLink.innerHTML = '<i class="bi bi-geo-alt me-1"></i>View on Map';
    document.getElementById("modalPlanRouteBtn").hidden = true;
    document.getElementById("routeModalKicker").textContent = "BUS STOP INFORMATION";
    document.getElementById("routeModalTitle").textContent = stopName;
    document.getElementById("routeModalBody").innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div><label for="stopInfoDate" class="form-label small fw-semibold mb-1">Travel date</label>
          <input type="date" class="form-control form-control-sm" id="stopInfoDate" value="${escapeHtml(todayIso)}"></div>
        <span class="small text-muted" id="stopInfoLoading">Loading services…</span>
      </div>
      <div id="stopInfoContent" aria-live="polite"></div>`;
    routeModal.show();
    const dateField = document.getElementById("stopInfoDate");
    dateField.addEventListener("change", () => loadStopInformation(stopId, dateField.value));
    await loadStopInformation(stopId, todayIso);
  }

  async function loadStopInformation(stopId, date) {
    const requestId = ++stopInfoRequestSequence;
    const loading = document.getElementById("stopInfoLoading");
    const content = document.getElementById("stopInfoContent");
    if (!loading || !content) return;
    loading.textContent = "Loading services…";
    try {
      const data = await SmartBusAPI.getStopInformation(stopId, date);
      if (requestId !== stopInfoRequestSequence || activeStopInfo?.id !== stopId) return;
      activeStopInfo = { id: data.stop.id, name: data.stop.name, latitude: data.stop.latitude, longitude: data.stop.longitude };
      const coords = Number.isFinite(data.stop.latitude) && Number.isFinite(data.stop.longitude)
        ? `${data.stop.latitude.toFixed(6)}, ${data.stop.longitude.toFixed(6)}`
        : "Not available";
      const dateMessage = data.dateStatus === "past"
        ? "The selected travel date has passed."
        : data.dateStatus === "today"
          ? "Upcoming services today, sorted by scheduled stop time."
          : "Scheduled timetable entries for this date.";
      const servicesHtml = data.services.length
        ? `<div class="bus-stop-service-list">${data.services.map((service) => `
            <article class="bus-stop-service-item">
              <div class="d-flex justify-content-between align-items-start gap-2">
                <div><strong class="text-navy">${escapeHtml(service.serviceName)}</strong>
                  <small class="d-block text-muted">${escapeHtml(service.serviceId)}</small></div>
                <span class="badge bg-primary-subtle text-primary-emphasis rounded-pill">Stop #${escapeHtml(service.sequence)}</span>
              </div>
              <p class="small text-muted my-2">${escapeHtml(service.source)} → ${escapeHtml(service.destination)}</p>
              <div class="d-flex justify-content-between gap-2 small"><span>Arrival: <strong>${escapeHtml(service.arrival || "Not listed")}</strong></span><span>Departure: <strong>${escapeHtml(service.departure || "Not listed")}</strong></span></div>
            </article>`).join("")}</div>`
        : `<div class="p-3 bg-light-page rounded-3 text-center small text-muted">No bus services are listed for this stop on the selected date.</div>`;
      content.innerHTML = `
        <div class="stop-info-summary mb-3">
          <div><small class="text-muted d-block">Stop ID</small><strong>${escapeHtml(data.stop.id)}</strong></div>
          <div><small class="text-muted d-block">Latitude, longitude</small><strong>${escapeHtml(coords)}</strong></div>
        </div>
        <p class="small text-muted mb-2">${escapeHtml(dateMessage)}</p>
        <p class="small text-muted mb-3">${escapeHtml(data.calendarNote)}</p>
        <div class="d-flex justify-content-between align-items-center mb-2"><h3 class="h6 fw-bold text-navy mb-0">Available bus services</h3><span class="badge bg-light text-secondary border rounded-pill">${data.services.length} services</span></div>
        ${servicesHtml}`;
      loading.textContent = "";
      modalOpenMapLink.classList.toggle("disabled", !Number.isFinite(data.stop.latitude) || !Number.isFinite(data.stop.longitude));
      modalOpenMapLink.setAttribute("aria-disabled", String(!Number.isFinite(data.stop.latitude) || !Number.isFinite(data.stop.longitude)));
    } catch (error) {
      if (requestId !== stopInfoRequestSequence) return;
      loading.textContent = "";
      content.innerHTML = `<p class="small text-danger mb-0">${escapeHtml(error.message || "Bus stop information could not be loaded.")}</p>`;
    }
  }

  modalOpenMapLink.addEventListener("click", (event) => {
    if (!activeStopInfo) return;
    event.preventDefault();
    if (!Number.isFinite(activeStopInfo.latitude) || !Number.isFinite(activeStopInfo.longitude)) {
      showToast("Map Unavailable", "This stop has no verified coordinates in the database.", "warning");
      return;
    }
    routeModal.hide();
    viewStopOnNearbyMap(activeStopInfo);
  });

  document.getElementById("modalPlanRouteBtn").addEventListener("click", () => {
    fromInput.value = modalRoutePair.from;
    toInput.value = modalRoutePair.to;
    routeModal.hide();
    document.getElementById("plan").scrollIntoView({ behavior: "smooth" });
    document.getElementById("journeyForm").dispatchEvent(new Event("submit", { cancelable: true }));
  });

  // ---------- Journey Search & Results Rendering ----------
  const searchForm = document.getElementById("journeyForm");
  const searchBtn = document.getElementById("searchBtn");
  const searchMessage = document.getElementById("searchMessage");
  const resultsSection = document.getElementById("searchResultsSection");
  const resultsTitle = document.getElementById("resultsTitle");
  const resultsSubtitle = document.getElementById("resultsSubtitle");
  const resultsBody = document.getElementById("searchResultsBody");
  const favoriteRoutesList = document.getElementById("favoriteRoutesList");
  const favoriteRouteKeys = new Set();
  let favoriteRoutesAuthenticated = false;
  let nextBusTimer = null;
  let refreshAfterDeparture = false;
  let activeSearchSequence = 0;

  function clearNextBusTimer() {
    if (nextBusTimer !== null) window.clearInterval(nextBusTimer);
    nextBusTimer = null;
  }

  function startNextBusCountdown(result) {
    clearNextBusTimer();
    const nextBus = result.nextBus;
    const countdown = document.getElementById("nextBusCountdown");
    if (!countdown || !nextBus) return;

    if (result.journeyDateStatus === "future") {
      countdown.querySelector("[data-countdown-value]").textContent = "Scheduled";
      countdown.setAttribute("aria-label", `Next bus scheduled for ${nextBus.departure}`);
      return;
    }
    if (result.journeyDateStatus !== "today" || !nextBus.departureTimestamp || !result.serverNow) return;

    const deadlineMs = Date.parse(nextBus.departureTimestamp);
    const serverNowMs = Date.parse(result.serverNow);
    if (!Number.isFinite(deadlineMs) || !Number.isFinite(serverNowMs)) return;
    const startedAt = performance.now();
    let refreshing = false;
    const update = () => {
      const remainingSeconds = Math.max(0, Math.ceil((deadlineMs - serverNowMs - (performance.now() - startedAt)) / 1000));
      const hours = Math.floor(remainingSeconds / 3600);
      const minutes = Math.floor((remainingSeconds % 3600) / 60);
      const seconds = remainingSeconds % 60;
      countdown.querySelector("[data-countdown-value]").textContent =
        `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
      if (remainingSeconds === 0 && !refreshing) {
        refreshing = true;
        clearNextBusTimer();
        refreshAfterDeparture = true;
        searchForm.dispatchEvent(new Event("submit", { cancelable: true }));
      }
    };
    update();
    if (!refreshing) nextBusTimer = window.setInterval(update, 1000);
  }

  function setSearchMessage(text, isError = false) {
    searchMessage.textContent = text;
    searchMessage.classList.toggle("is-error", isError);
    searchMessage.classList.add("show");
  }

  function clearSearchMessage() {
    searchMessage.classList.remove("show", "is-error");
    searchMessage.textContent = "";
  }

  function setSearchLoading(loading) {
    searchBtn.disabled = loading;
    searchBtn.querySelector(".btn-label").classList.toggle("d-none", loading);
    searchBtn.querySelector(".btn-loading").classList.toggle("d-none", !loading);
  }

  function favoriteRouteKey(serviceId, from, to) {
    return `${serviceId}::${from}::${to}`;
  }

  function syncFavoriteButtons() {
    resultsBody.querySelectorAll(".favorite-route-btn").forEach((button) => {
      const saved = favoriteRouteKeys.has(button.dataset.favoriteKey);
      button.classList.toggle("is-favorite", saved);
      button.setAttribute("aria-pressed", String(saved));
      button.setAttribute("aria-label", saved ? "Remove route from favourites" : "Add route to favourites");
      const icon = button.querySelector("i");
      if (icon) icon.className = saved ? "bi bi-heart-fill" : "bi bi-heart";
    });
  }

  function renderFavoriteRoutes(favorites) {
    if (!favoriteRoutesAuthenticated) {
      favoriteRoutesList.innerHTML = `<div class="favorite-empty-state">Sign in to save routes and see your favourites here. <a class="btn btn-sm btn-outline-primary rounded-pill ms-2" href="${escapeHtml(authBaseUrl)}/user/login/">User Login</a></div>`;
      return;
    }
    if (!favorites.length) {
      favoriteRoutesList.innerHTML = `<p class="favorite-empty-state mb-0">You haven’t saved any favourite routes yet. Tap the heart on a bus result to add one.</p>`;
      return;
    }
    favoriteRoutesList.innerHTML = favorites.map((route) => {
      const key = favoriteRouteKey(route.serviceId, route.source, route.destination);
      return `<article class="favorite-route-item">
        <div><strong>${escapeHtml(route.source)} → ${escapeHtml(route.destination)}</strong>
          <span class="small text-muted d-block">${escapeHtml(route.busNumber || route.serviceId)} · ${escapeHtml(route.busName || "Bus service")}${route.departure ? ` · Departs ${escapeHtml(route.departure)}` : ""}${route.arrival ? ` · Arrives ${escapeHtml(route.arrival)}` : ""}</span>
        </div>
        <div class="d-flex gap-2 flex-shrink-0">
          <button type="button" class="btn btn-sm btn-outline-primary rounded-pill favorite-search-btn" data-from="${escapeHtml(route.source)}" data-to="${escapeHtml(route.destination)}">Search Route</button>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill favorite-remove-btn" aria-label="Remove ${escapeHtml(route.source)} to ${escapeHtml(route.destination)} from favourites" data-service-id="${escapeHtml(route.serviceId)}" data-from="${escapeHtml(route.source)}" data-to="${escapeHtml(route.destination)}" data-favorite-key="${escapeHtml(key)}"><i class="bi bi-heart-fill"></i></button>
        </div>
      </article>`;
    }).join("");
  }

  async function loadFavoriteRoutes() {
    try {
      const data = await SmartBusAPI.getFavoriteRoutes();
      favoriteRoutesAuthenticated = Boolean(data.authenticated);
      favoriteRouteKeys.clear();
      (data.favorites || []).forEach((route) => favoriteRouteKeys.add(
        favoriteRouteKey(route.serviceId, route.source, route.destination)
      ));
      renderFavoriteRoutes(data.favorites || []);
      syncFavoriteButtons();
    } catch (error) {
      favoriteRoutesList.innerHTML = `<p class="favorite-empty-state mb-0">Favourite routes could not be loaded. Refresh the page and try again.</p>`;
    }
  }

  async function toggleFavorite(button) {
    button.disabled = true;
    try {
      const result = await SmartBusAPI.toggleFavoriteRoute({
        serviceId: button.dataset.serviceId || button.dataset.favoriteService,
        from: button.dataset.from || button.dataset.favoriteFrom,
        to: button.dataset.to || button.dataset.favoriteTo
      });
      const key = button.dataset.favoriteKey || favoriteRouteKey(
        button.dataset.serviceId || button.dataset.favoriteService,
        button.dataset.from || button.dataset.favoriteFrom,
        button.dataset.to || button.dataset.favoriteTo
      );
      if (result.saved) favoriteRouteKeys.add(key);
      else favoriteRouteKeys.delete(key);
      syncFavoriteButtons();
      await loadFavoriteRoutes();
      showToast(result.saved ? "Route Saved" : "Favourite Removed", result.message, result.saved ? "success" : "primary");
    } catch (error) {
      if (error.loginRequired) {
        favoriteRoutesAuthenticated = false;
        renderFavoriteRoutes([]);
        showToast("Login Required", "Please log in to save routes to your favourites.", "warning");
      } else {
        showToast("Could Not Update Favourite", error.message || "Please try again.", "danger");
      }
    } finally {
      button.disabled = false;
    }
  }

  loadFavoriteRoutes();

  function renderBusCard(bus, { recommended = false, timetableRoute = false } = {}) {
    const intermediateStops = (bus.segmentStops || []).slice(1, -1);
    const isArrivingNow = bus.arrivalStatus === "Arriving now";
    const etaBadge = bus.arrivalStatus
      ? `<span class="badge ${isArrivingNow ? "bg-success" : "bg-primary-subtle text-primary-emphasis"} rounded-pill">${isArrivingNow ? '<i class="bi bi-broadcast me-1"></i>' : '<i class="bi bi-clock me-1"></i>'}${escapeHtml(bus.arrivalStatus)}</span>`
      : `<span class="bus-type-pill ${String(bus.busType || "Service").toLowerCase()}">${escapeHtml(bus.busType || "Service")}</span>`;
    return `
      <div class="col-md-6 col-lg-4">
        <article class="result-bus-card d-flex flex-column justify-content-between ${recommended ? "recommended-bus-card" : ""}">
          <div>
            <div class="d-flex justify-content-between align-items-center mb-2">
              ${etaBadge}
              <div class="d-flex align-items-center gap-2">
                ${recommended ? `<span class="recommendation-badge"><i class="bi bi-stars me-1"></i>Recommended</span>` : ""}
                <small class="text-muted fw-semibold">${escapeHtml(bus.busNumber || bus.scheduleId)}</small>
                <button type="button" class="favorite-route-btn" data-favorite-service="${escapeHtml(bus.scheduleId)}" data-favorite-from="${escapeHtml(bus.originStop)}" data-favorite-to="${escapeHtml(bus.destinationStop)}" data-favorite-key="${escapeHtml(favoriteRouteKey(bus.scheduleId, bus.originStop, bus.destinationStop))}" aria-label="Add route to favourites" aria-pressed="false"><i class="bi bi-heart"></i></button>
              </div>
            </div>
            <h4 class="h6 fw-bold text-navy mb-1">${escapeHtml(bus.busName)}</h4>
            ${timetableRoute ? "" : `<small class="text-muted d-block mb-2">Full route: ${escapeHtml(bus.fullRouteLabel)}</small>`}
            <div class="journey-route my-3">
              <div class="journey-stop">
                <strong>${escapeHtml(bus.departure)}</strong>
                <small>${timetableRoute ? "From: " : ""}${escapeHtml(bus.originStop)}</small>
              </div>
              <div class="journey-middle">
                ${escapeHtml(bus.duration || "Duration unavailable")}
                <div class="line"></div>
                <span>${bus.intermediateCount} stop${bus.intermediateCount === 1 ? "" : "s"} in between</span>
              </div>
              <div class="journey-stop text-end">
                <strong>${escapeHtml(bus.arrival)}</strong>
                <small>${timetableRoute ? "To: " : ""}${escapeHtml(bus.destinationStop)}</small>
              </div>
            </div>
            ${timetableRoute && intermediateStops.length
              ? `<p class="small text-muted mb-0">Intermediate stops: ${intermediateStops.map((stop) => escapeHtml(stop.name)).join(" · ")}</p>`
              : ""}
          </div>
          <div class="journey-meta flex-wrap">
            ${timetableRoute ? "" : `<span><i class="bi bi-calendar-check me-1"></i>${escapeHtml(bus.days)}</span>`}
            <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 view-segment-btn" data-schedule-id="${escapeHtml(bus.scheduleId)}" data-from="${escapeHtml(bus.originStop)}" data-to="${escapeHtml(bus.destinationStop)}">Stops</button>
          </div>
        </article>
      </div>`;
  }

  function renderSearchResults(result, formattedDate) {
    clearNextBusTimer();
    const { query, direct, connecting } = result;
    const isUdupiKundapurSearch =
      query.from.trim().toLowerCase() === "udupi" && /^kundapura?$/i.test(query.to.trim());
    const isKundapurUdupiSearch =
      /^kundapura?$/i.test(query.from.trim()) && query.to.trim().toLowerCase() === "udupi";
    const isDatabaseKundapurRoute = isUdupiKundapurSearch || isKundapurUdupiSearch;
    const shownDirect = isUdupiKundapurSearch ? (result.recommended || direct.slice(0, 3)) : direct;
    const remaining = isUdupiKundapurSearch ? (result.remaining || direct.slice(3)) : [];
    resultsTitle.textContent = isUdupiKundapurSearch ? "Udupi → Kundapura" : `${query.from} → ${query.to}`;
    resultsSubtitle.textContent = isUdupiKundapurSearch
      ? `${shownDirect.length} recommended · ${remaining.length} other upcoming · ${formattedDate}${result.current_time ? ` · Current time ${result.current_time.slice(0, 5)} Asia/Kolkata` : ""}`
      : isKundapurUdupiSearch || result.journeyDateStatus
        ? `${direct.length} scheduled buses · ${formattedDate}`
        : `Journey date: ${formattedDate} · ${direct.length} direct & ${connecting.length} connecting sample option(s)`;
    resultsSection.classList.remove("d-none");

    const nextBus = result.nextBus;
    const isPastTravelDate = result.journeyDateStatus === "past";
    let html = "";

    if (isPastTravelDate) {
      html += `<div class="p-4 bg-white rounded-4 border text-center mb-4"><h3 class="h6 fw-bold text-navy mb-0">This travel date has passed. Please choose today or a future date.</h3></div>`;
    } else if (nextBus) {
      html += `<section class="next-bus-countdown mb-4" id="nextBusCountdown">
        <div><span class="section-kicker">NEXT BUS</span><h3 class="h5 fw-bold text-navy mb-1">${escapeHtml(nextBus.busNumber || nextBus.busName || nextBus.scheduleId)}</h3>
          <p class="small text-muted mb-0">${escapeHtml(nextBus.sourceStop || query.from)} → ${escapeHtml(nextBus.destinationStop || query.to)}</p></div>
        <div class="next-bus-times"><span>Departure <strong>${escapeHtml(nextBus.departure)}</strong></span><span>Arrival <strong>${escapeHtml(nextBus.arrival || "Unavailable")}</strong></span>
          <span class="next-bus-remaining">Time remaining <strong data-countdown-value>--:--:--</strong></span></div>
      </section>`;
    }

    if (shownDirect.length) {
      html += `
        <h3 class="h6 fw-bold text-navy mb-3"><i class="bi bi-bus-front-fill text-primary me-2"></i>${isUdupiKundapurSearch ? "Recommended Upcoming Buses" : isKundapurUdupiSearch || result.journeyDateStatus ? "Scheduled Buses" : "Direct Private Buses (Sample)"}</h3>
        <div class="row g-3 mb-4">
          ${shownDirect.map((bus) => renderBusCard(bus, {
            recommended: isUdupiKundapurSearch,
            timetableRoute: isDatabaseKundapurRoute
          })).join("")}
        </div>`;
    }

    if (isUdupiKundapurSearch && shownDirect.length) {
      const remainingMarkup = remaining.length
        ? `<button type="button" class="btn btn-outline-primary rounded-pill show-more-buses-btn" aria-expanded="false">Show More Buses</button>
           <div id="otherAvailableBusesList" class="row g-3 mt-1 d-none">${remaining.map((bus) => renderBusCard(bus, { timetableRoute: true })).join("")}</div>`
        : `<p class="small text-muted mb-0">No other upcoming buses for this search.</p>`;
      html += `
        <section class="missed-buses-panel mb-4">
          <h3 class="h5 fw-bold text-navy">Missed These Buses?</h3>
          <p class="small text-muted mb-2">Refresh recommendations using the current Asia/Kolkata time.</p>
          <button type="button" class="btn btn-primary rounded-pill missed-buses-btn"
            data-date="${escapeHtml(query.date)}"
            data-from="Udupi"
            data-preferred-time="${escapeHtml(query.preferred_time || "")}">
            I Missed These Buses
          </button>
        </section>
        <section class="other-buses-panel">
          <h3 class="h5 fw-bold text-navy">Other Available Buses</h3>
          ${remainingMarkup}
        </section>`;
    }

    if (connecting.length) {
      html += `
        <h3 class="h6 fw-bold text-navy mb-3"><i class="bi bi-arrow-left-right text-warning me-2"></i>Smart Connecting Bus Suggestions</h3>
        <div class="row g-3">
          ${connecting
            .map(
              (conn) => `
              <div class="col-lg-6">
                <article class="connecting-card">
                  <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <span class="transfer-badge"><i class="bi bi-signpost-split"></i>1 Transfer at ${escapeHtml(conn.transferStop)}</span>
                    <span class="small fw-bold text-navy">Total: ${escapeHtml(conn.totalDuration)} · Wait ${escapeHtml(conn.waitDuration)}</span>
                  </div>
                  <div class="row g-2 align-items-center">
                    <div class="col-sm-6">
                      <div class="p-2 bg-white rounded-3 border">
                        <small class="text-primary fw-bold d-block">Leg 1 · ${escapeHtml(conn.leg1.busType)}</small>
                        <strong class="small text-navy d-block">${escapeHtml(conn.leg1.busName)}</strong>
                        <span class="small text-muted d-block mb-1">${escapeHtml(conn.leg1.from)} (${escapeHtml(conn.leg1.departure)}) → ${escapeHtml(conn.leg1.to)} (${escapeHtml(conn.leg1.arrival)})</span>
                        <a href="route-map.html?${new URLSearchParams({ busId: conn.leg1.scheduleId, from: query.from, to: query.to, date: query.date }).toString()}" class="small fw-semibold text-decoration-none"><i class="bi bi-map me-1"></i>View Leg 1 Map</a>
                      </div>
                    </div>
                    <div class="col-sm-6">
                      <div class="p-2 bg-white rounded-3 border">
                        <small class="text-success fw-bold d-block">Leg 2 · ${escapeHtml(conn.leg2.busType)}</small>
                        <strong class="small text-navy d-block">${escapeHtml(conn.leg2.busName)}</strong>
                        <span class="small text-muted d-block mb-1">${escapeHtml(conn.leg2.from)} (${escapeHtml(conn.leg2.departure)}) → ${escapeHtml(conn.leg2.to)} (${escapeHtml(conn.leg2.arrival)})</span>
                        <a href="route-map.html?${new URLSearchParams({ busId: conn.leg2.scheduleId, from: query.from, to: query.to, date: query.date }).toString()}" class="small fw-semibold text-decoration-none"><i class="bi bi-map me-1"></i>View Leg 2 Map</a>
                      </div>
                    </div>
                  </div>
                </article>
              </div>`
            )
            .join("")}
        </div>`;
    }

    if (!direct.length && !connecting.length && !isPastTravelDate) {
      const emptyMessage = result.journeyDateStatus === "today"
        ? "No more buses available for your selected route today."
        : result.journeyDateStatus === "future"
          ? `No buses are scheduled for ${query.from} to ${query.to} on this date.`
          : isUdupiKundapurSearch && result.total_matching_services > 0
        ? `No upcoming buses remain for Udupi to Kundapura on ${formattedDate}. All matching scheduled departures are earlier than ${result.minimum_departure_time ? result.minimum_departure_time.slice(0, 5) : "the selected time"}. Try another journey date or departure time.`
        : isDatabaseKundapurRoute
          ? `No buses found for ${query.from} to ${query.to} in the available timetable.`
          : `No sample schedules matched ${escapeHtml(query.from)} → ${escapeHtml(query.to)}`;
      html += `
        <div class="p-4 bg-white rounded-4 border text-center">
          <i class="bi bi-bus-front text-primary fs-2 mb-2 d-block"></i>
          <h3 class="h6 fw-bold text-navy">${escapeHtml(emptyMessage)}</h3>
          ${isDatabaseKundapurRoute || result.journeyDateStatus ? "" : `<p class="small text-muted mb-0">Try corridors like Udupi → Mangaluru, Kaup → Surathkal, or Manipal → Katapady in this prototype dataset.</p>`}
        </div>`;
    }

    resultsBody.innerHTML = html;
    startNextBusCountdown(result);
    resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const TRIAL_STORAGE_KEY = "smartbus_trial_used";
  let currentAuth = { authenticated: false, username: "", firstName: "", isStaff: false, totalUsers: 0 };

  function updateTrialAndAuthUI() {
    const adminBtn = document.getElementById("adminLoginLink");
    const userBtn = document.getElementById("userLoginLink");
    const footerAdminBtn = document.getElementById("footerAdminLoginLink");
    const logoutBtn = document.getElementById("logoutBtn");
    const greetingEl = document.getElementById("navUserGreeting");
    const trialBanner = document.getElementById("trialBanner");
    const trialBannerText = document.getElementById("trialBannerText");
    const totalUsersEl = document.getElementById("totalUsersCount");
    const whyJoinBtn = document.getElementById("whyJoinBtn");

    if (totalUsersEl && Number.isFinite(currentAuth.totalUsers)) {
      totalUsersEl.textContent = currentAuth.totalUsers.toLocaleString("en-IN");
    }

    if (currentAuth.authenticated) {
      adminBtn?.classList.add("d-none");
      userBtn?.classList.add("d-none");
      footerAdminBtn?.closest("li")?.classList.add("d-none");
      logoutBtn?.classList.remove("d-none");
      if (greetingEl) {
        const displayName = currentAuth.firstName || currentAuth.username || "User";
        greetingEl.textContent = `Hi, ${displayName}`;
        greetingEl.classList.remove("d-none");
      }
      trialBanner?.classList.add("d-none");
      whyJoinBtn?.classList.add("d-none");
    } else {
      adminBtn?.classList.remove("d-none");
      userBtn?.classList.remove("d-none");
      footerAdminBtn?.closest("li")?.classList.remove("d-none");
      logoutBtn?.classList.add("d-none");
      greetingEl?.classList.add("d-none");
      trialBanner?.classList.remove("d-none");
      whyJoinBtn?.classList.remove("d-none");
      let trialUsed = false;
      try { trialUsed = localStorage.getItem(TRIAL_STORAGE_KEY) === "true"; } catch (err) { /* ignore */ }
      if (trialUsed && trialBannerText) {
        trialBannerText.innerHTML = '<strong><i class="bi bi-lock-fill me-1"></i>Free trial used:</strong> Log in or create a free account to search again and get full passenger access.';
      }
    }
  }

  async function loadAuthStatus() {
    try {
      const cfg = window.SMARTBUS_CONFIG || {};
      const base = String(cfg.API_BASE_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");
      const res = await fetch(`${base}/auth/status/`, {
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" }
      });
      if (res.ok) {
        currentAuth = await res.json();
      }
    } catch (err) {
      // Keep default guest state if API is temporarily unreachable
    }
    updateTrialAndAuthUI();
  }

  document.getElementById("logoutBtn")?.addEventListener("click", async () => {
    const cfg = window.SMARTBUS_CONFIG || {};
    const apiBase = String(cfg.API_BASE_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");
    const backendOrigin = apiBase.replace(/\/api$/, "");
    try {
      const csrfRes = await fetch(`${apiBase}/csrf/`, { credentials: "include" });
      const csrfData = await csrfRes.json().catch(() => ({}));
      const body = new URLSearchParams({ csrfmiddlewaretoken: csrfData.csrfToken || "", next: "frontend" });
      await fetch(`${backendOrigin}/auth/logout/`, { method: "POST", credentials: "include", body });
    } catch (err) {
      // Fallback: reload
    }
    window.location.reload();
  });

  loadAuthStatus();

  searchForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearSearchMessage();

    // Enforce 1-time free trial search for guests
    if (!currentAuth.authenticated) {
      let trialUsed = false;
      try { trialUsed = localStorage.getItem(TRIAL_STORAGE_KEY) === "true"; } catch (err) { /* ignore */ }
      if (trialUsed) {
        const modalEl = document.getElementById("loginGateModal");
        if (modalEl && window.bootstrap?.Modal) {
          window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
        } else {
          showToast("Login Required", "Free trial used. Please log in or create an account to search again.", "warning");
        }
        return;
      }
      try { localStorage.setItem(TRIAL_STORAGE_KEY, "true"); } catch (err) { /* ignore */ }
      updateTrialAndAuthUI();
    }

    const from = fromInput.value.trim();
    const to = toInput.value.trim();
    const date = dateInput.value;

    if (!from || !to || !date) {
      setSearchMessage("Please enter a boarding stop, destination stop, and journey date.", true);
      showToast("Missing Details", "Please fill in From, To, and Journey Date.", "warning");
      return;
    }

    if (from.toLowerCase() === to.toLowerCase()) {
      setSearchMessage("Starting point and destination cannot be the same. Please select two different stops.", true);
      showToast("Invalid Route", "Source and destination stops must be different.", "warning");
      return;
    }

    const isUdupiKundapurSearch =
      from.toLowerCase() === "udupi" && /^kundapura?$/i.test(to);
    const isKundapurUdupiSearch = /^kundapura?$/i.test(from) && to.toLowerCase() === "udupi";
    const validFrom = isUdupiKundapurSearch ? { name: "Udupi" }
      : isKundapurUdupiSearch ? { name: "Kundapur" } : findAvailableStop(from);
    const validTo = isUdupiKundapurSearch ? { name: "Kundapur" }
      : isKundapurUdupiSearch ? { name: "Udupi" } : findAvailableStop(to);
    if (!validFrom || !validTo) {
      const availableNames = allStops.map((s) => s.name).join(", ");
      setSearchMessage(`Please choose stops from the Udupi–Mangaluru pilot list: ${availableNames}.`, true);
      showToast("Stop Not Listed", "Select a stop from the autocomplete suggestions.", "warning");
      return;
    }

    clearNextBusTimer();
    const searchSequence = ++activeSearchSequence;
    const refresh = refreshAfterDeparture;
    refreshAfterDeparture = false;
    setSearchLoading(true);
    updatePreferredDepartureVisibility();
    try {
      const result = await SmartBusAPI.searchJourneys({
        from: validFrom.name,
        to: validTo.name,
        date,
        preferredTime: isUdupiKundapurSearch ? preferredDepartureInput.value : "",
        refresh
      });
      if (searchSequence !== activeSearchSequence) return;
      const formattedDate = formatDisplayDate(date);
      renderSearchResults(result, formattedDate);

      const total = result.direct.length + result.connecting.length;
      if (isUdupiKundapurSearch && (result.recommended || []).length) {
        showToast("Upcoming Buses", `Showing the next ${(result.recommended || []).length} bus recommendation(s).`, "success");
      } else if (isKundapurUdupiSearch && result.direct.length) {
        showToast("Buses Found", `Found ${result.direct.length} scheduled buses from Kundapur to Udupi.`, "success");
      } else if (total > 0) {
        showToast(
          "Journeys Found",
          `Found ${result.direct.length} direct and ${result.connecting.length} connecting sample option(s).`,
          "success"
        );
      } else if (isUdupiKundapurSearch) {
        showToast("No Upcoming Buses", "No timetable buses remain after the selected departure time.", "warning");
      } else {
        showToast(result.journeyDateStatus ? "No Buses Found" : "No Sample Match", result.journeyDateStatus
          ? `No scheduled services found from ${validFrom.name} to ${validTo.name} for this date.`
          : `No sample services found for ${validFrom.name} → ${validTo.name}.`, "warning");
      }
    } catch (error) {
      if (searchSequence === activeSearchSequence) {
        setSearchMessage(error.message || "Could not search this route. Please try again.", true);
      }
    } finally {
      if (searchSequence === activeSearchSequence) setSearchLoading(false);
    }
  });

  document.getElementById("clearResultsBtn").addEventListener("click", () => {
    clearNextBusTimer();
    resultsSection.classList.add("d-none");
    resultsBody.innerHTML = "";
    clearSearchMessage();
  });

  // Quick sample search chips
  document.querySelectorAll(".quick-try-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      fromInput.value = chip.dataset.from;
      toInput.value = chip.dataset.to;
      searchForm.dispatchEvent(new Event("submit", { cancelable: true }));
    });
  });

  // Delegated click for "View Stops" in Search Results
  resultsBody.addEventListener("click", async (e) => {
    const favoriteButton = e.target.closest(".favorite-route-btn");
    if (favoriteButton) {
      await toggleFavorite(favoriteButton);
      return;
    }

    const showMoreButton = e.target.closest(".show-more-buses-btn");
    if (showMoreButton) {
      const list = resultsBody.querySelector("#otherAvailableBusesList");
      const expanded = showMoreButton.getAttribute("aria-expanded") === "true";
      list.classList.toggle("d-none", expanded);
      showMoreButton.setAttribute("aria-expanded", String(!expanded));
      showMoreButton.textContent = expanded ? "Show More Buses" : "Hide Other Buses";
      return;
    }

    const missedButton = e.target.closest(".missed-buses-btn");
    if (missedButton) {
      missedButton.disabled = true;
      try {
        const result = await SmartBusAPI.searchJourneys({
          from: missedButton.dataset.from,
          to: "Kundapur",
          date: missedButton.dataset.date,
          preferredTime: missedButton.dataset.preferredTime,
          refresh: true
        });
        renderSearchResults(result, formatDisplayDate(missedButton.dataset.date));
        if (result.recommended.length) {
          showToast("Recommendations Updated", `Next ${result.recommended.length} upcoming bus(es), refreshed to current Asia/Kolkata time.`, "success");
        } else {
          showToast("No Upcoming Buses", "No timetable buses remain for this date.", "warning");
        }
      } catch (error) {
        showToast("Could Not Refresh", "Please check the connection and try again.", "danger");
      }
      return;
    }

    const btn = e.target.closest(".view-segment-btn");
    if (!btn) return;
    const bus = await SmartBusAPI.getScheduleById(btn.dataset.scheduleId);
    if (!bus) return;
    openModalWithStops({
      kicker: `${(bus.busType || "SERVICE").toUpperCase()} SCHEDULE`,
      title: bus.busName,
      subtitle: `${bus.from} → ${bus.to} · Departs ${bus.departure || "—"} · Duration ${bus.duration || "—"}`,
      stops: bus.stops,
      from: bus.from,
      to: bus.to,
      mapHref: `route-map.html?${new URLSearchParams({ busId: bus.busId || bus.id }).toString()}`
    });
  });

  favoriteRoutesList.addEventListener("click", async (e) => {
    const removeButton = e.target.closest(".favorite-remove-btn");
    if (removeButton) {
      await toggleFavorite(removeButton);
      return;
    }
    const searchButton = e.target.closest(".favorite-search-btn");
    if (!searchButton) return;
    fromInput.value = searchButton.dataset.from;
    toInput.value = searchButton.dataset.to;
    dateInput.value = todayIso;
    syncDatePills();
    updatePreferredDepartureVisibility();
    document.getElementById("plan").scrollIntoView({ behavior: "smooth", block: "start" });
    searchForm.dispatchEvent(new Event("submit", { cancelable: true }));
  });

  // ---------- B. Popular Routes Rendering ----------
  const popularRoutesGrid = document.getElementById("popularRoutesGrid");
  const popularRoutes = await SmartBusAPI.getPopularRoutes();

  popularRoutesGrid.innerHTML = popularRoutes
    .map(
      (route) => `
      <div class="col-md-6 col-lg-4">
        <article class="route-card">
          <div>
            <div class="journey-top mb-2">
              <span class="route-badge">${escapeHtml(route.badge)}</span>
              <span><i class="bi bi-signpost-split me-1"></i>${route.distanceKm} km · ${route.intermediateStops.length} stops</span>
            </div>
            <div class="journey-route">
              <div class="journey-stop">
                <strong>${escapeHtml(route.from)}</strong>
                <small>Origin</small>
              </div>
              <div class="journey-middle">
                ${escapeHtml(route.duration)}
                <div class="line"></div>
                <span>${escapeHtml(route.busType)}</span>
              </div>
              <div class="journey-stop text-end">
                <strong>${escapeHtml(route.to)}</strong>
                <small>Destination</small>
              </div>
            </div>
            <p class="small text-muted mb-3">${escapeHtml(route.summary)}</p>
          </div>
          <div class="journey-meta">
            <span><i class="bi bi-clock me-1"></i>${escapeHtml(route.frequency)}</span>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 view-route-btn" data-route-id="${escapeHtml(route.id)}">
                View Route
              </button>
              <a href="route-map.html?routeId=${encodeURIComponent(route.id)}" class="btn btn-sm btn-primary rounded-pill px-3" title="Open route on map">
                <i class="bi bi-map"></i>
              </a>
            </div>
          </div>
        </article>
      </div>`
    )
    .join("");

  popularRoutesGrid.addEventListener("click", async (e) => {
    const btn = e.target.closest(".view-route-btn");
    if (!btn) return;
    const route = await SmartBusAPI.getRouteById(btn.dataset.routeId);
    if (!route) return;
    openModalWithStops({
      kicker: `${route.busType.toUpperCase()} CORRIDOR`,
      title: `${route.from} → ${route.to}`,
      subtitle: `${route.duration} (${route.distanceKm} km) · ${route.frequency} · Sample window: ${route.sampleDeparture}`,
      stops: route.intermediateStops,
      from: route.from,
      to: route.to,
      mapHref: `route-map.html?routeId=${encodeURIComponent(route.id)}`
    });
  });

  // ---------- C. Upcoming Buses Rendering & Filter ----------
  const upcomingGrid = document.getElementById("upcomingBusesGrid");
  const upcomingContent = document.getElementById("upcomingBusesContent");
  const upcomingToggle = document.getElementById("toggleUpcomingBuses");
  const filterChips = document.querySelectorAll(".filter-chip");
  let upcomingLoaded = false;

  async function renderUpcomingBuses(filter = "all") {
    const schedules = await SmartBusAPI.getUpcomingSchedules(filter);
    if (!schedules.length) {
      upcomingGrid.innerHTML = `<div class="col-12"><div class="p-4 text-center bg-light-page rounded-4 border small text-muted">No buses arriving now or in the next 2 hours for this filter.</div></div>`;
      return;
    }

    upcomingGrid.innerHTML = schedules
      .map((bus) => {
        const isArrivingNow = bus.arrivalStatus === "Arriving now";
        const statusBadge = bus.arrivalStatus
          ? `<span class="badge ${isArrivingNow ? "bg-success" : "bg-primary-subtle text-primary-emphasis"} rounded-pill">${isArrivingNow ? '<i class="bi bi-broadcast me-1"></i>' : '<i class="bi bi-clock me-1"></i>'}${escapeHtml(bus.arrivalStatus)}</span>`
          : `<span class="bus-type-pill ${bus.busType.toLowerCase()}">${escapeHtml(bus.busType)}</span>`;
        return `
        <div class="col-md-6 col-lg-3">
          <article class="journey-card">
            <div>
              <div class="journey-top">
                ${statusBadge}
                <span>${escapeHtml(bus.busNumber || bus.id)}</span>
              </div>
              <h3 class="h6 fw-bold text-navy mt-2 mb-0">${escapeHtml(bus.busName)}</h3>
              <div class="journey-route my-3">
                <div class="journey-stop">
                  <strong>${escapeHtml(bus.departure)}</strong>
                  <small>${escapeHtml(bus.from)}</small>
                </div>
                <div class="journey-middle">
                  ${escapeHtml(bus.duration)}
                  <div class="line"></div>
                  <span>${bus.stops.length} stops</span>
                </div>
                <div class="journey-stop text-end">
                  <strong>${escapeHtml(bus.arrival)}</strong>
                  <small>${escapeHtml(bus.to)}</small>
                </div>
              </div>
            </div>
            <div class="journey-meta">
              <span><i class="bi bi-calendar2-week me-1"></i>${escapeHtml(bus.days)}</span>
              <div class="d-flex gap-1">
                <button type="button" class="btn btn-sm btn-light text-primary fw-semibold rounded-pill px-2 view-schedule-btn" data-schedule-id="${escapeHtml(bus.id)}">
                  Stops
                </button>
                <a href="route-map.html?busId=${encodeURIComponent(bus.id)}" class="btn btn-sm btn-outline-primary rounded-pill px-2" title="View on route map">
                  <i class="bi bi-map"></i>
                </a>
              </div>
            </div>
          </article>
        </div>`;
      })
      .join("");
  }

  async function showUpcomingBuses({ scroll = false } = {}) {
    if (!upcomingContent || !upcomingToggle) return;
    upcomingContent.classList.remove("d-none");
    upcomingToggle.setAttribute("aria-expanded", "true");
    if (!upcomingLoaded) {
      await renderUpcomingBuses("all");
      upcomingLoaded = true;
    }
    if (scroll) document.getElementById("upcoming-buses")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  upcomingToggle?.addEventListener("click", async () => {
    if (upcomingContent.classList.contains("d-none")) {
      await showUpcomingBuses();
    } else {
      upcomingContent.classList.add("d-none");
      upcomingToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.querySelectorAll("[data-show-upcoming]").forEach((link) => {
    link.addEventListener("click", () => showUpcomingBuses({ scroll: true }));
  });

  filterChips.forEach((chip) => {
    chip.addEventListener("click", async () => {
      filterChips.forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      await renderUpcomingBuses(chip.dataset.filter);
      upcomingLoaded = true;
    });
  });

  upcomingGrid?.addEventListener("click", async (e) => {
    const btn = e.target.closest(".view-schedule-btn");
    if (!btn) return;
    const bus = await SmartBusAPI.getScheduleById(btn.dataset.scheduleId, btn.dataset.from, btn.dataset.to);
    if (!bus) return;
    openModalWithStops({
      kicker: `${bus.busType.toUpperCase()} TIMETABLE`,
      title: bus.busName,
      subtitle: `${bus.from} → ${bus.to} · Departs ${bus.departure} · Arrives ${bus.arrival}`,
      stops: bus.stops,
      from: bus.from,
      to: bus.to,
      mapHref: `route-map.html?${new URLSearchParams({ busId: bus.busId || bus.id, from: btn.dataset.from, to: btn.dataset.to }).toString()}`
    });
  });

  // ---------- E. Nearby Bus Stops: explicit location request and verified coordinates ----------
  let selectedStopName = "";
  let selectedStopId = "";
  let nearbyMap = null;
  let nearbyInfoWindow = null;
  let nearbyMarkers = [];
  let selectedStopDetailMarker = null;
  let nearbyShowAll = false;
  let nearbyWatchId = null;
  let nearbySearchSequence = 0;
  const nearbyStatus = document.getElementById("locationStatus");
  const nearbyResults = document.getElementById("nearbyResults");
  const nearbyLoading = document.getElementById("nearbyLoading");

  function selectNearbyStop(stop, { pan = true } = {}) {
    selectedStopName = stop.name;
    selectedStopId = stop.id;
    document.getElementById("selectedStopCard").hidden = false;
    document.getElementById("stopAreaBadge").textContent = `${stop.distance_km.toFixed(2)} km away`;
    document.getElementById("stopTitle").textContent = stop.name;
    document.getElementById("stopLandmark").textContent = "Location shown on the map.";
    document.getElementById("stopRoutesCount").textContent = "Verified stop";
    document.getElementById("stopDeparturesPreview").textContent = "Straight-line distance; walking distance may differ.";
    if (pan && nearbyMap) {
      if (nearbyMap._leaflet_id) {
        nearbyMap.setView([stop.latitude, stop.longitude], Math.max(nearbyMap.getZoom() || 13, 15), { animate: true });
      } else {
        nearbyMap.panTo({ lat: stop.latitude, lng: stop.longitude });
        nearbyMap.setZoom(15);
      }
    }
  }

  document.getElementById("viewSelectedStopInfo").addEventListener("click", () => {
    if (selectedStopId) openStopInformation(selectedStopId, selectedStopName);
  });

  let nearbyAccuracyCircle = null;
  let nearbyWalkRenderer = null;
  let nearbyWalkPolyline = null;
  let lastNearbyAccuracy = null;

  function renderNearbyDebugPanel(userLat, userLng, accuracy, stops) {
    let debugWrap = document.getElementById("nearbyDebugPanelWrap");
    if (!debugWrap) {
      debugWrap = document.createElement("div");
      debugWrap.id = "nearbyDebugPanelWrap";
      debugWrap.className = "mt-2";
      debugWrap.innerHTML = `
        <button class="btn btn-outline-light btn-sm" id="toggleNearbyDebugBtn" type="button">Toggle Debug Info</button>
        <pre id="nearbyDebugPanel" class="mt-2 p-2 rounded bg-dark text-light small d-none" style="white-space:pre-wrap;"></pre>
      `;
      nearbyResults.parentElement?.appendChild(debugWrap);
      document.getElementById("toggleNearbyDebugBtn").addEventListener("click", () => {
        document.getElementById("nearbyDebugPanel").classList.toggle("d-none");
      });
    }
    const panel = document.getElementById("nearbyDebugPanel");
    if (!panel) return;
    const lines = [
      `User: lat=${Number(userLat).toFixed(6)}, lng=${Number(userLng).toFixed(6)}, accuracy=${accuracy != null ? Math.round(accuracy) + " m" : "manual/unknown"}`,
      "Top 5 stops:",
      ...(stops || []).slice(0, 5).map((s, i) => {
        const walk = s.walking_distance_text ? ` | walk: ${s.walking_distance_text} (${s.walking_duration_text})` : "";
        return `  ${i + 1}. ${s.name} — straight: ${s.distance_km.toFixed(3)} km${walk}`;
      })
    ];
    panel.textContent = lines.join("\n");
  }

  function renderNearbyCards(data) {
    const visibleStops = nearbyShowAll ? data.stops : data.stops.slice(0, 5);
    nearbyResults.innerHTML = visibleStops.map((stop, index) => {
      const distance = stop.walking_distance_text
        ? `${stop.walking_distance_text} walk (${stop.walking_duration_text})`
        : `${stop.distance_km.toFixed(2)} km away`;
      const servicesHtml = (stop.services && stop.services.length)
        ? `<div class="small text-white-50 mt-1">${stop.services.slice(0, 3).map((svc) => `${escapeHtml(svc.service_name)} (${escapeHtml(svc.next_departure || "—")})`).join(" · ")}</div>`
        : "";
      const destination = encodeURIComponent(`${stop.latitude},${stop.longitude}`);
      return `<div class="nearby-stop-card${index === 0 ? " nearest" : ""}">
        <button class="nearby-stop-select" type="button" data-nearby-index="${index}"><strong>${escapeHtml(stop.name)}</strong><small>${escapeHtml(distance)}</small>${servicesHtml}</button>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=walking" target="_blank" rel="noopener noreferrer" class="directions-link">Walk Directions</a>
      </div>`;
    }).join("");
    if (data.stops.length > 5) {
      nearbyResults.insertAdjacentHTML("beforeend", `<button class="btn btn-outline-light btn-sm mt-2" id="toggleNearbyStops" type="button">${nearbyShowAll ? "Show Fewer" : `Show More (${data.stops.length - 5})`}</button>`);
      document.getElementById("toggleNearbyStops").addEventListener("click", () => {
        nearbyShowAll = !nearbyShowAll;
        renderNearbyCards(data);
      });
    }
    nearbyResults.querySelectorAll("[data-nearby-index]").forEach((button) => button.addEventListener("click", () => {
      const stop = visibleStops[Number(button.dataset.nearbyIndex)];
      selectNearbyStop(stop);
      nearbyMap?.panTo({ lat: stop.latitude, lng: stop.longitude });
      if (nearbyMap) nearbyMap.setZoom(16);
    }));
  }

  async function enrichWithWalkingMatrix(userLat, userLng, stops) {
    const candidates = stops.slice(0, 10);
    if (!candidates.length || !window.google?.maps?.DistanceMatrixService) return stops;
    try {
      const service = new google.maps.DistanceMatrixService();
      const response = await new Promise((resolve, reject) => {
        service.getDistanceMatrix(
          {
            origins: [{ lat: userLat, lng: userLng }],
            destinations: candidates.map((s) => ({ lat: s.latitude, lng: s.longitude })),
            travelMode: google.maps.TravelMode.WALKING,
            unitSystem: google.maps.UnitSystem.METRIC,
          },
          (res, status) => (status === "OK" ? resolve(res) : reject(new Error(status)))
        );
      });
      const elements = response?.rows?.[0]?.elements || [];
      candidates.forEach((stop, idx) => {
        const el = elements[idx];
        if (el && el.status === "OK") {
          stop.walking_distance_m = el.distance.value;
          stop.walking_distance_text = el.distance.text;
          stop.walking_duration_text = el.duration.text;
        }
      });
      return [...candidates, ...stops.slice(10)];
    } catch (err) {
      console.warn("[SmartBus nearby] Distance Matrix fallback to straight-line:", err.message);
      return stops;
    }
  }

  function drawWalkToStop(userLat, userLng, stop) {
    if (!nearbyMap || !window.google?.maps) return;
    if (nearbyWalkPolyline) {
      nearbyWalkPolyline.setMap(null);
      nearbyWalkPolyline = null;
    }
    if (!nearbyWalkRenderer) {
      nearbyWalkRenderer = new google.maps.DirectionsRenderer({
        map: nearbyMap,
        suppressMarkers: true,
        preserveViewport: true,
        polylineOptions: { strokeColor: "#38bdf8", strokeWeight: 4, strokeOpacity: 0.9 }
      });
    }
    const directionsService = new google.maps.DirectionsService();
    directionsService.route(
      {
        origin: { lat: userLat, lng: userLng },
        destination: { lat: stop.latitude, lng: stop.longitude },
        travelMode: google.maps.TravelMode.WALKING
      },
      (result, status) => {
        if (status === "OK") {
          nearbyWalkRenderer.setDirections(result);
        } else {
          nearbyWalkRenderer.setDirections({ routes: [] });
          nearbyWalkPolyline = new google.maps.Polyline({
            map: nearbyMap,
            path: [{ lat: userLat, lng: userLng }, { lat: stop.latitude, lng: stop.longitude }],
            strokeColor: "#38bdf8",
            strokeOpacity: 0.85,
            strokeWeight: 3
          });
        }
      }
    );
  }

  async function renderNearby(data, userLat, userLng, searchSequence) {
    const missingNames = (data.missing_coordinates || []).map((item) => item.stop_name);
    document.getElementById("missingCoordinatesNotice").textContent = missingNames.length
      ? `Excluded stops without verified coordinates: ${missingNames.join(", ")}.`
      : "All database stops have coordinates.";
    if (!data.stops.length) {
      nearbyResults.innerHTML = '<p class="text-white mb-0">No bus stops with valid coordinates were found in the database.</p>';
      nearbyStatus.textContent = "No coordinate-verified bus stops were found.";
      return;
    }
    nearbyShowAll = false;
    renderNearbyCards(data);
    nearbyStatus.textContent = `Showing ${Math.min(5, data.stops.length)} closest coordinate-verified bus stops.`;
    try {
      const { maps, marker, config } = await SmartBusGoogleMaps.load(["maps", "marker"]);
      if (searchSequence !== nearbySearchSequence) return;
      if (!nearbyMap) {
        nearbyMap = new maps.Map(document.getElementById("interactiveMap"), {
          center: { lat: userLat, lng: userLng }, zoom: 14,
          mapId: config.mapId || "DEMO_MAP_ID",
          mapTypeControl: true,
          mapTypeControlOptions: { mapTypeIds: [google.maps.MapTypeId.HYBRID, google.maps.MapTypeId.ROADMAP, google.maps.MapTypeId.SATELLITE] },
          mapTypeId: google.maps.MapTypeId.HYBRID,
          streetViewControl: false, fullscreenControl: true
        });
      }
      data.stops = await enrichWithWalkingMatrix(userLat, userLng, data.stops);
      if (searchSequence !== nearbySearchSequence) return;
      renderNearbyCards(data);
      renderNearbyDebugPanel(userLat, userLng, lastNearbyAccuracy, data.stops);
      nearbyMarkers.forEach((item) => { item.marker.map = null; });
      nearbyMarkers = [];
      if (nearbyAccuracyCircle) {
        nearbyAccuracyCircle.setMap(null);
        nearbyAccuracyCircle = null;
      }
      const bounds = new google.maps.LatLngBounds();
      const userPosition = { lat: userLat, lng: userLng };
      bounds.extend(userPosition);
      if (lastNearbyAccuracy && Number.isFinite(lastNearbyAccuracy)) {
        nearbyAccuracyCircle = new google.maps.Circle({
          map: nearbyMap,
          center: userPosition,
          radius: lastNearbyAccuracy,
          fillColor: "#3b82f6",
          fillOpacity: 0.14,
          strokeColor: "#60a5fa",
          strokeOpacity: 0.5,
          strokeWeight: 1
        });
      }
      const userContent = document.createElement("div");
      userContent.className = "gmap-user-location-pin";
      userContent.setAttribute("aria-label", "Your current location");
      const userMarker = new marker.AdvancedMarkerElement({
        map: nearbyMap, position: userPosition, title: "Your location (drag to adjust)", content: userContent, zIndex: 1000, gmpDraggable: true
      });
      userMarker.addListener("dragend", (event) => {
        const pos = event.latLng;
        if (pos) {
          lastNearbyAccuracy = null;
          searchNearby(pos.lat(), pos.lng());
        }
      });
      const infoWindow = new google.maps.InfoWindow();
      nearbyInfoWindow = infoWindow;
      userMarker.addListener("click", () => { infoWindow.setContent("Your location (drag pin to adjust)"); infoWindow.open({ map: nearbyMap, anchor: userMarker }); });
      nearbyMarkers.push({ id: null, marker: userMarker });
      data.stops.slice(0, 5).forEach((stop) => {
        const position = { lat: stop.latitude, lng: stop.longitude };
        bounds.extend(position);
        const content = document.createElement("div");
        content.className = "gmap-nearby-stop-pin";
        content.innerHTML = '<i class="bi bi-bus-front-fill" aria-hidden="true"></i>';
        const mapMarker = new marker.AdvancedMarkerElement({ map: nearbyMap, position, title: stop.name, content });
        mapMarker.addListener("click", () => {
          selectNearbyStop(stop);
          drawWalkToStop(userLat, userLng, stop);
          const walkInfo = stop.walking_distance_text ? `${stop.walking_distance_text} (${stop.walking_duration_text})` : `${stop.distance_km.toFixed(2)} km away`;
          infoWindow.setContent(`<strong>${escapeHtml(stop.name)}</strong><br>${escapeHtml(walkInfo)}`);
          infoWindow.open({ map: nearbyMap, anchor: mapMarker });
        });
        nearbyMarkers.push({ id: stop.id, marker: mapMarker });
      });
      if (data.stops.length) {
        drawWalkToStop(userLat, userLng, data.stops[0]);
      }
      nearbyMap.fitBounds(bounds, 40);
      setTimeout(() => google.maps.event.trigger(nearbyMap, "resize"), 0);
    } catch (error) {
      if (window.L) {
        const mapElement = document.getElementById("interactiveMap");
        mapElement.classList.remove("map-config-message");
        if (!nearbyMap || !nearbyMap._leaflet_id) {
          mapElement.innerHTML = "";
          nearbyMap = L.map(mapElement, { zoomControl: true }).setView([userLat, userLng], 14);
          const streetLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
            maxZoom: 19,
            attribution: "Tiles &copy; Esri"
          });
          const satLayer = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
            maxZoom: 19,
            attribution: "Tiles &copy; Esri"
          });
          streetLayer.addTo(nearbyMap);
          L.control.layers({ "Street Map": streetLayer, "Satellite": satLayer }).addTo(nearbyMap);
        } else {
          nearbyMap.eachLayer((layer) => {
            if (layer instanceof L.Marker || layer instanceof L.Circle || layer instanceof L.Polyline) {
              nearbyMap.removeLayer(layer);
            }
          });
        }
        const bounds = [[userLat, userLng]];
        if (lastNearbyAccuracy && Number.isFinite(lastNearbyAccuracy) && lastNearbyAccuracy <= 5000) {
          L.circle([userLat, userLng], {
            radius: lastNearbyAccuracy, color: "#60a5fa", fillColor: "#3b82f6", fillOpacity: 0.14, weight: 1
          }).addTo(nearbyMap);
        }
        const userIcon = L.divIcon({
          className: "smartbus-leaflet-user-pin",
          html: `<div style="width:18px;height:18px;border-radius:50%;background:#0d6efd;border:3px solid #fff;box-shadow:0 0 0 4px rgba(13,110,253,0.35);"></div>`,
          iconSize: [18, 18], iconAnchor: [9, 9]
        });
        const userMarker = L.marker([userLat, userLng], { icon: userIcon, draggable: true, zIndexOffset: 1000 }).addTo(nearbyMap);
        userMarker.bindPopup("<strong>Your location</strong><br><small>Drag pin to adjust</small>");
        userMarker.on("dragend", () => {
          const p = userMarker.getLatLng();
          lastNearbyAccuracy = null;
          searchNearby(p.lat, p.lng);
        });
        const shownStops = data.stops.slice(0, 5);
        shownStops.forEach((stop, idx) => {
          bounds.push([stop.latitude, stop.longitude]);
          const stopIcon = L.divIcon({
            className: "smartbus-leaflet-stop-icon",
            html: `<div style="width:26px;height:26px;border-radius:50%;background:${idx === 0 ? "#198754" : "#0d6efd"};color:#fff;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;">${idx + 1}</div>`,
            iconSize: [26, 26], iconAnchor: [13, 13]
          });
          const m = L.marker([stop.latitude, stop.longitude], { icon: stopIcon }).addTo(nearbyMap);
          m.bindPopup(`<strong>${escapeHtml(stop.name)}</strong><br>${stop.distance_km.toFixed(2)} km away`);
          m.on("click", () => selectNearbyStop(stop, { pan: true }));
        });
        if (shownStops.length) {
          L.polyline([[userLat, userLng], [shownStops[0].latitude, shownStops[0].longitude]], {
            color: "#0d6efd", weight: 3, opacity: 0.75, dashArray: "6, 8"
          }).addTo(nearbyMap);
        }
        // Keep the map properly framed with comfortable zoom limits so tiles always load cleanly.
        if (bounds.length >= 2) {
          nearbyMap.fitBounds(bounds, { padding: [45, 45], maxZoom: 16 });
        } else {
          nearbyMap.setView([userLat, userLng], 14);
        }
        setTimeout(() => nearbyMap && nearbyMap.invalidateSize(), 60);
        setTimeout(() => nearbyMap && nearbyMap.invalidateSize(), 300);
      } else {
        const mapElement = document.getElementById("interactiveMap");
        mapElement.textContent = error.message;
        mapElement.classList.add("map-config-message");
        nearbyStatus.textContent += ` Google map unavailable: ${error.message}`;
      }
    }
  }

  async function viewStopOnNearbyMap(stop) {
    if (!Number.isFinite(stop.latitude) || !Number.isFinite(stop.longitude)) {
      showToast("Map Unavailable", "This stop has no verified coordinates in the database.", "warning");
      return;
    }
    document.getElementById("nearby").scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const { maps, marker, config } = await SmartBusGoogleMaps.load(["maps", "marker"]);
      if (!nearbyMap) {
        nearbyMap = new maps.Map(document.getElementById("interactiveMap"), {
          center: { lat: stop.latitude, lng: stop.longitude },
          zoom: 15,
          mapId: config.mapId || "DEMO_MAP_ID",
          mapTypeControl: true,
          mapTypeControlOptions: { mapTypeIds: [google.maps.MapTypeId.HYBRID, google.maps.MapTypeId.ROADMAP, google.maps.MapTypeId.SATELLITE] },
          mapTypeId: google.maps.MapTypeId.HYBRID,
          streetViewControl: false,
          fullscreenControl: true
        });
      }
      if (selectedStopDetailMarker) {
        if (selectedStopDetailMarker.setMap) selectedStopDetailMarker.setMap(null);
        else selectedStopDetailMarker.map = null;
      }
      nearbyInfoWindow = nearbyInfoWindow || new google.maps.InfoWindow();
      const position = { lat: stop.latitude, lng: stop.longitude };
      const content = document.createElement("div");
      content.className = "gmap-nearby-stop-pin";
      content.innerHTML = '<i class="bi bi-bus-front-fill" aria-hidden="true"></i>';
      selectedStopDetailMarker = marker.AdvancedMarkerElement
        ? new marker.AdvancedMarkerElement({ map: nearbyMap, position, title: stop.name, content, zIndex: 900 })
        : new maps.Marker({ map: nearbyMap, position, title: stop.name });
      selectedStopDetailMarker.addListener("click", () => {
        nearbyInfoWindow.setContent(`<strong>${escapeHtml(stop.name)}</strong><br><small>Stop ID: ${escapeHtml(stop.id)}</small><br><small>${stop.latitude.toFixed(6)}, ${stop.longitude.toFixed(6)}</small>`);
        nearbyInfoWindow.open({ map: nearbyMap, anchor: selectedStopDetailMarker });
      });
      nearbyMarkers.push({ id: stop.id, marker: selectedStopDetailMarker });
      nearbyMap.panTo(position);
      nearbyMap.setZoom(15);
      nearbyInfoWindow.setContent(`<strong>${escapeHtml(stop.name)}</strong><br><small>Stop ID: ${escapeHtml(stop.id)}</small><br><small>${stop.latitude.toFixed(6)}, ${stop.longitude.toFixed(6)}</small>`);
      nearbyInfoWindow.open({ map: nearbyMap, anchor: selectedStopDetailMarker });
      setTimeout(() => google.maps.event.trigger(nearbyMap, "resize"), 0);
    } catch (error) {
      if (window.L) {
        const mapElement = document.getElementById("interactiveMap");
        mapElement.classList.remove("map-config-message");
        if (!nearbyMap || !nearbyMap._leaflet_id) {
          mapElement.innerHTML = "";
          nearbyMap = L.map(mapElement).setView([stop.latitude, stop.longitude], 15);
          L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
            maxZoom: 19,
            attribution: "Tiles &copy; Esri"
          }).addTo(nearbyMap);
        }
        const stopIcon = L.divIcon({
          className: "smartbus-leaflet-stop-icon",
          html: `<div style="width:28px;height:28px;border-radius:50%;background:#0d6efd;color:#fff;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);font-size:13px;display:flex;align-items:center;justify-content:center;"><i class="bi bi-bus-front-fill"></i></div>`,
          iconSize: [28, 28], iconAnchor: [14, 14]
        });
        L.marker([stop.latitude, stop.longitude], { icon: stopIcon })
          .addTo(nearbyMap)
          .bindPopup(`<strong>${escapeHtml(stop.name)}</strong><br><small>${stop.latitude.toFixed(5)}, ${stop.longitude.toFixed(5)}</small>`)
          .openPopup();
        nearbyMap.setView([stop.latitude, stop.longitude], 15);
        setTimeout(() => nearbyMap.invalidateSize(), 60);
      } else {
        showToast("Map Unavailable", `The selected stop could not be shown on the map: ${error.message}`, "warning");
      }
    }
  }

  async function searchNearby(lat, lng, locationLabel = "") {
    const searchSequence = ++nearbySearchSequence;
    setNearbyBusy(true);
    if (!nearbyResults.querySelector(".nearby-stop-card")) {
      nearbyStatus.textContent = "Finding the nearest stops…";
      nearbyResults.innerHTML = '<p class="text-white mb-0">Searching for nearby stops…</p>';
      document.getElementById("missingCoordinatesNotice").textContent = "";
      document.getElementById("selectedStopCard").hidden = true;
    }
    try {
      const data = await SmartBusAPI.getNearbyStops(lat, lng, 100);
      if (searchSequence !== nearbySearchSequence) return;
      await renderNearby(data, lat, lng, searchSequence);
      if (searchSequence !== nearbySearchSequence) return;
      if (data.stops.length) selectNearbyStop(data.stops[0], { pan: false });
      if (locationLabel) {
        nearbyStatus.textContent = `${locationLabel} Showing the nearest ${Math.min(5, data.stops.length)} stops.`;
      } else if (nearbyWatchId !== null) {
        nearbyStatus.textContent = `Live tracking active. Showing the nearest ${Math.min(5, data.stops.length)} stops; results update as your location changes.`;
      }
    } catch (error) {
      if (searchSequence === nearbySearchSequence) {
        const message = error.message || "Nearby bus stops could not be loaded. Please try again.";
        nearbyStatus.textContent = message;
        if (!nearbyResults.querySelector(".nearby-stop-card")) {
          nearbyResults.innerHTML = `<p class="text-white mb-0">${escapeHtml(message)}</p>`;
        }
      }
    } finally {
      if (searchSequence === nearbySearchSequence) setNearbyBusy(false);
    }
  }

  function setNearbyBusy(isBusy) {
    nearbyLoading.classList.toggle("d-none", !isBusy);
  }

  function setNearbyTracking(isTracking) {
    document.getElementById("locationButtonLabel").textContent = isTracking
      ? "Stop Live Tracking" : "Track My Live Location";
    document.getElementById("locationButton").setAttribute("aria-pressed", String(isTracking));
    if (!isTracking) setNearbyBusy(false);
  }

  function stopNearbyTracking(message = "Live location tracking stopped.") {
    if (nearbyWatchId === null || !navigator.geolocation) return;
    navigator.geolocation.clearWatch(nearbyWatchId);
    nearbyWatchId = null;
    nearbySearchSequence += 1;
    setNearbyTracking(false);
    nearbyStatus.textContent = message;
  }

  document.getElementById("locationButton").addEventListener("click", () => {
    if (nearbyWatchId !== null) {
      stopNearbyTracking();
      return;
    }
    if (!window.isSecureContext) {
      nearbyStatus.textContent = "Location access requires HTTPS or localhost. Open this site on localhost during development or use its HTTPS address.";
      return;
    }
    if (!navigator.geolocation) {
      nearbyStatus.textContent = "This browser does not support location detection. Try a browser or device with location services.";
      return;
    }
    setNearbyTracking(true);
    setNearbyBusy(true);
    nearbyStatus.textContent = "Starting live location tracking…";
    nearbyWatchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        lastNearbyAccuracy = accuracy;
        console.debug("[SmartBus nearby] Browser location:", { latitude, longitude, accuracy_m: accuracy });
        nearbyStatus.textContent = accuracy > 100
          ? `Improving location accuracy… (${Math.round(accuracy)} m)`
          : `Live location received (accuracy about ${Math.round(accuracy)} m). Updating nearby stops…`;
        searchNearby(latitude, longitude);
      },
      (error) => {
        const message = error.code === 1
          ? "Location permission denied. Drag the pin on the map to pick your location manually."
          : error.code === 2 ? "Location unavailable. Drag the pin on the map to pick your location manually."
          : "Location request timed out. Drag the pin on the map or retry.";
        if (error.code === 1) {
          stopNearbyTracking(`${message} Showing sample results near SMVITM Bantakal instead.`);
          lastNearbyAccuracy = null;
          searchNearby(13.255312, 74.785412, "Demo location at SMVITM Bantakal (not your live location).");
        } else {
          nearbyStatus.textContent = `${message} Live tracking will keep trying.`;
          if (!nearbyResults.querySelector(".nearby-stop-card")) {
            nearbyResults.innerHTML = `<p class="text-white mb-0">${escapeHtml(message)} Check location permission and try again.</p>`;
          }
          setNearbyBusy(false);
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  });

  window.addEventListener("pagehide", () => stopNearbyTracking(), { once: true });

  document.getElementById("setStopAsFrom").addEventListener("click", () => {
    if (!selectedStopName) return;
    fromInput.value = selectedStopName;
    document.getElementById("plan").scrollIntoView({ behavior: "smooth" });
    showToast("Origin Updated", `Boarding stop set to ${selectedStopName}.`, "primary");
  });
  document.getElementById("setStopAsTo").addEventListener("click", () => {
    if (!selectedStopName) return;
    toInput.value = selectedStopName;
    document.getElementById("plan").scrollIntoView({ behavior: "smooth" });
    showToast("Destination Updated", `Destination stop set to ${selectedStopName}.`, "primary");
  });
  // ---------- Animated Counters ----------
  const counterEls = document.querySelectorAll(".counter-value");
  const animateCounter = (el) => {
    const target = parseInt(el.dataset.target, 10) || 0;
    const duration = 900;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counterEls.forEach((el) => observer.observe(el));
  } else {
    counterEls.forEach((el) => (el.textContent = el.dataset.target));
  }

  // ---------- Footer Feedback Form ----------
  document.getElementById("feedbackForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("feedbackName").value.trim();
    const message = document.getElementById("feedbackText").value.trim();
    if (!name || !message) {
      showToast("Feedback Incomplete", "Please enter your name and route suggestion.", "warning");
      return;
    }
    e.target.reset();
    showToast(
      "Feedback Recorded",
      `Thank you, ${name}! Your suggestion has been noted for the Udupi–Mangaluru pilot.`,
      "success"
    );
  });

  // ---------- Restore Search Results When Returning from Route Map ----------
  const urlQuery = new URLSearchParams(window.location.search);
  const qFrom = urlQuery.get("from");
  const qTo = urlQuery.get("to");
  const qDate = urlQuery.get("date");
  if (qFrom && qTo) {
    fromInput.value = qFrom;
    toInput.value = qTo;
    if (qDate && qDate >= todayIso) {
      dateInput.value = qDate;
      syncDatePills();
    }
    searchForm.dispatchEvent(new Event("submit", { cancelable: true }));
  }
});
