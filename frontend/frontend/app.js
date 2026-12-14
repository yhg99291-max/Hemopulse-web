(() => {
  const API_ORIGIN = (window.HemoPulseConfig?.apiOrigin || "http://127.0.0.1:8000").replace(/\/$/, "");
  const i18n = window.HemoPulseI18n;
  const english = i18n.english;
  const fallbackStrings = { accountCreated: "Account created. Check your email if confirmation is required.", analyzing: "Processing your request…", call: "Call", connecting: "Connecting…", facilitiesFound: "facilities found", healthFacility: "Healthcare facility", imageTooLarge: "Choose an image no larger than 5 MB.", invalidImage: "Choose a JPEG or PNG image.", language: "Language", level: "Level", loadingFacilities: "Loading facilities…", locationDenied: "Location access was not available. You can view all facilities instead.", locationUnavailable: "Location lookup is not available in this browser.", modelCategory: "Provisional model category", noFacilities: "No facilities matched this search.", openMap: "Open map", processing: "Working…", requestFailed: "The request could not be completed.", requestingLocation: "Finding your location…", resultReady: "Your output is ready.", screeningOutputOnly: "This is a provisional model output, not a clinical assessment.", selectPhotoFirst: "Choose a photo to continue.", serviceConnected: "Local service connected", serviceOffline: "Local service is offline", serviceUnavailable: "Could not reach the local HemoPulse service. Start the backend and try again.", supabaseAuthSetup: "Account access is not configured yet. Add your Supabase URL and anon key to the local .env file, then restart the backend.", supabaseFacilitiesSetup: "The directory needs a Supabase connection and read access. Check the local .env values and facility read policy.", signedIn: "You are signed in.", uncalibratedScore: "Uncalibrated model score", unknown: "Unknown", working: "Working…" };
  let activeLanguage = "en";
  let authMode = "signin";
  let selectedPhotoUrl = null;
  let toastTimer;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const locale = () => i18n.languages.find((item) => item.code === activeLanguage) || i18n.languages[0];
  const t = (key) => locale().strings[key] || english[key] || fallbackStrings[key] || key;

  function populateLanguages() {
    const select = $("#language-select");
    for (const language of i18n.languages) {
      const option = document.createElement("option");
      option.value = language.code;
      option.textContent = language.name;
      select.append(option);
    }
    const saved = localStorage.getItem("hemopulse-language");
    activeLanguage = i18n.languages.some((item) => item.code === saved) ? saved : "en";
    select.value = activeLanguage;
    applyLanguage();
  }

  function applyLanguage() {
    const current = locale();
    document.documentElement.lang = current.code;
    document.documentElement.dir = current.dir;
    document.title = `HemoPulse — ${t("heroTitle")}`;
    $$('[data-i18n]').forEach((node) => {
      const key = node.dataset.i18n;
      const translation = locale().strings[key] || english[key];
      if (translation) node.textContent = translation;
    });
    const submitLabel = $("#auth-submit-label");
    if (submitLabel) submitLabel.textContent = authMode === "signin" ? t("signIn") : t("createAccount");
    const password = $('#auth-form [name="password"]');
    if (password) password.autocomplete = authMode === "signin" ? "current-password" : "new-password";
    const languageLabel = $("#language-select");
    languageLabel.setAttribute("aria-label", t("language"));
    $("#menu-toggle").setAttribute("aria-label", activeLanguage === "en" ? "Open navigation" : t("home"));
  }

  function setStatus(element, message = "", type = "") {
    element.textContent = message;
    element.className = `form-status${type ? ` ${type}` : ""}`;
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3600);
  }

  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(`${API_ORIGIN}${path}`, options);
    } catch {
      throw new Error(t("serviceUnavailable"));
    }
    const raw = await response.text();
    let body = {};
    try { body = raw ? JSON.parse(raw) : {}; } catch { body = { detail: raw }; }
    if (!response.ok) {
      if (response.status === 503 && path.includes("/api/v1/auth/")) throw new Error(t("supabaseAuthSetup"));
      if (response.status === 500 && path.startsWith("/api/v1/facilities/")) throw new Error(t("supabaseFacilitiesSetup"));
      const detail = typeof body.detail === "string" ? body.detail : t("requestFailed");
      throw new Error(detail || t("requestFailed"));
    }
    return body;
  }

  function updateApiStatus(online) {
    const indicator = $("#api-indicator");
    indicator.classList.toggle("offline", !online);
    $("#api-status-text").textContent = online ? t("serviceConnected") : t("serviceOffline");
  }

  async function checkApi() {
    try {
      await request("/");
      updateApiStatus(true);
    } catch {
      updateApiStatus(false);
    }
  }

  function setBusy(button, busy, label) {
    button.disabled = busy;
    button.setAttribute("aria-busy", String(busy));
    if (label) button.querySelector("span:first-child").textContent = label;
  }

  function localizedRisk(value) {
    const key = `risk_${String(value || "").toLowerCase()}`;
    return t(key) === key ? String(value || t("unknown")) : t(key);
  }

  function showPrediction(result) {
    const card = $("#result-card");
    const score = Number(result.confidence_score);
    const displayScore = Number.isFinite(score) ? `${Math.round(score * 100)}%` : "—";
    const risk = localizedRisk(result.risk_level);
    const category = String(result.risk_level || "").toLowerCase();
    card.innerHTML = "";
    card.className = `result-card risk-${category}`;
    const top = document.createElement("div");
    top.className = "result-top";
    const left = document.createElement("div");
    left.innerHTML = `<div class="result-kicker">${escapeHtml(t("modelCategory"))}</div>`;
    const riskText = document.createElement("p");
    riskText.className = "result-risk";
    riskText.textContent = risk;
    left.append(riskText);
    const scoreNode = document.createElement("div");
    scoreNode.className = "result-score";
    scoreNode.textContent = displayScore;
    const scoreLabel = document.createElement("small");
    scoreLabel.textContent = t("uncalibratedScore");
    scoreNode.append(scoreLabel);
    top.append(left, scoreNode);
    const detail = document.createElement("p");
    detail.className = "result-detail";
    detail.textContent = t("screeningOutputOnly");
    const caution = document.createElement("p");
    caution.className = "result-caution";
    caution.textContent = t("medicalNotice");
    card.append(top, detail, caution);
    card.hidden = false;
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  }

  function selectScreeningTab(tab) {
    $$(".tab").forEach((item) => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
      const panel = document.getElementById(item.dataset.panel);
      panel.hidden = !active;
    });
    setStatus($("#screening-status"));
  }

  $$(".tab").forEach((tab) => tab.addEventListener("click", () => selectScreeningTab(tab)));
  $("#language-select").addEventListener("change", (event) => {
    activeLanguage = event.target.value;
    localStorage.setItem("hemopulse-language", activeLanguage);
    applyLanguage();
    checkApi();
  });

  $("#menu-toggle").addEventListener("click", () => {
    const open = $(".main-nav").classList.toggle("open");
    $("#menu-toggle").setAttribute("aria-expanded", String(open));
  });
  $$(".main-nav a").forEach((link) => link.addEventListener("click", () => {
    $(".main-nav").classList.remove("open");
    $("#menu-toggle").setAttribute("aria-expanded", "false");
  }));

  const photoInput = $("#photo-input");
  const uploadZone = $("#upload-zone");
  photoInput.addEventListener("change", () => {
    const file = photoInput.files?.[0];
    $("#upload-filename").textContent = file?.name || "";
    if (selectedPhotoUrl) URL.revokeObjectURL(selectedPhotoUrl);
    if (!file) {
      $("#photo-preview").hidden = true;
      return;
    }
    if (!new Set(["image/jpeg", "image/png"]).has(file.type)) {
      photoInput.value = "";
      $("#upload-filename").textContent = "";
      setStatus($("#screening-status"), t("invalidImage"), "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      photoInput.value = "";
      $("#upload-filename").textContent = "";
      setStatus($("#screening-status"), t("imageTooLarge"), "error");
      return;
    }
    selectedPhotoUrl = URL.createObjectURL(file);
    const preview = $("#photo-preview");
    preview.src = selectedPhotoUrl;
    preview.hidden = false;
    setStatus($("#screening-status"));
  });
  ["dragenter", "dragover"].forEach((name) => uploadZone.addEventListener(name, (event) => {
    event.preventDefault(); uploadZone.classList.add("drag-over");
  }));
  ["dragleave", "drop"].forEach((name) => uploadZone.addEventListener(name, (event) => {
    event.preventDefault(); uploadZone.classList.remove("drag-over");
  }));
  uploadZone.addEventListener("drop", (event) => {
    const file = event.dataTransfer?.files?.[0];
    if (!file) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    photoInput.files = transfer.files;
    photoInput.dispatchEvent(new Event("change", { bubbles: true }));
  });

  $("#analyze-photo").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const file = photoInput.files?.[0];
    if (!file) {
      photoInput.click();
      setStatus($("#screening-status"), t("selectPhotoFirst"));
      return;
    }
    const form = new FormData();
    form.append("photo", file, file.name);
    setBusy(button, true, t("processing"));
    setStatus($("#screening-status"), t("analyzing"), "loading");
    $("#result-card").hidden = true;
    try {
      const result = await request("/api/v1/predict/eyelid/image", { method: "POST", body: form });
      showPrediction(result);
      setStatus($("#screening-status"), t("resultReady"), "success");
    } catch (error) {
      setStatus($("#screening-status"), error.message, "error");
    } finally {
      setBusy(button, false, t("continue"));
    }
  });

  $("#values-panel").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    const payload = {
      red_ratio: Number(values.red_ratio),
      green_ratio: Number(values.green_ratio),
      blue_ratio: Number(values.blue_ratio),
      patient_age: values.patient_age === "" ? null : Number(values.patient_age),
      patient_gender: values.patient_gender || null
    };
    const button = form.querySelector("button[type=submit]");
    setBusy(button, true, t("processing"));
    setStatus($("#screening-status"), t("analyzing"), "loading");
    $("#result-card").hidden = true;
    try {
      const result = await request("/api/v1/predict/eyelid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      showPrediction(result);
      setStatus($("#screening-status"), t("resultReady"), "success");
    } catch (error) {
      setStatus($("#screening-status"), error.message, "error");
    } finally {
      setBusy(button, false, t("runScreening"));
    }
  });

  function facilityCard(facility) {
    const card = document.createElement("article");
    card.className = "facility-card";
    const level = document.createElement("span");
    level.className = "facility-level";
    level.textContent = facility.referral_level ? `${t("level")} ${facility.referral_level}` : t("healthFacility");
    const name = document.createElement("h3");
    name.textContent = facility.name || t("healthFacility");
    const type = document.createElement("p");
    type.className = "facility-type";
    type.textContent = facility.facility_type || "";
    const address = document.createElement("p");
    address.className = "facility-address";
    address.textContent = facility.address || "";
    card.append(level, name, type, address);
    if (Number.isFinite(Number(facility.distance_km))) {
      const distance = document.createElement("p");
      distance.className = "facility-distance";
      distance.textContent = `${Number(facility.distance_km).toFixed(1)} km`;
      card.append(distance);
    }
    const links = document.createElement("div");
    links.className = "facility-links";
    if (facility.phone) {
      const phone = document.createElement("a");
      phone.href = `tel:${String(facility.phone).replace(/[^+\d]/g, "")}`;
      phone.textContent = `${t("call")} ${facility.phone}`;
      links.append(phone);
    }
    if (facility.google_maps_url) {
      const map = document.createElement("a");
      map.href = facility.google_maps_url;
      map.target = "_blank";
      map.rel = "noreferrer";
      map.textContent = t("openMap");
      links.append(map);
    }
    if (links.childElementCount) card.append(links);
    return card;
  }

  async function loadFacilities(nearby = false) {
    const status = $("#facility-status");
    const list = $("#facility-list");
    list.innerHTML = "";
    status.className = "location-status";
    status.textContent = t("loadingFacilities");
    const params = new URLSearchParams();
    const level = $("#facility-level").value;
    if (level) params.set("level", level);
    if (nearby) {
      if (!navigator.geolocation) {
        status.textContent = t("locationUnavailable");
        status.classList.add("error");
        return;
      }
      status.textContent = t("requestingLocation");
      navigator.geolocation.getCurrentPosition(async (position) => {
        params.set("latitude", position.coords.latitude);
        params.set("longitude", position.coords.longitude);
        params.set("radius_km", $("#facility-radius").value);
        await fetchFacilities(params, status, list);
      }, () => {
        status.textContent = t("locationDenied");
        status.classList.add("error");
      }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 60000 });
      return;
    }
    await fetchFacilities(params, status, list);
  }

  async function fetchFacilities(params, status, list) {
    try {
      const query = params.toString();
      const facilities = await request(`/api/v1/facilities/${query ? `?${query}` : ""}`);
      if (!Array.isArray(facilities) || facilities.length === 0) {
        status.textContent = t("noFacilities");
        return;
      }
      status.textContent = `${facilities.length} ${t("facilitiesFound")}`;
      for (const facility of facilities) list.append(facilityCard(facility));
    } catch (error) {
      status.textContent = error.message;
      status.classList.add("error");
    }
  }
  $("#find-nearby").addEventListener("click", () => loadFacilities(true));
  $("#load-facilities").addEventListener("click", () => loadFacilities(false));

  function openAccount() {
    const dialog = $("#account-dialog");
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    $("#auth-status").textContent = "";
  }
  $("#account-open").addEventListener("click", openAccount);
  $("#account-band-open").addEventListener("click", openAccount);
  $("#header-signin").addEventListener("click", openAccount);
  $("#account-dialog").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  $$(".auth-tab").forEach((tab) => tab.addEventListener("click", () => {
    authMode = tab.dataset.authMode;
    $$(".auth-tab").forEach((item) => item.classList.toggle("is-active", item === tab));
    applyLanguage();
    setStatus($("#auth-status"));
  }));
  $("#auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const submit = form.querySelector("button[type=submit]");
    const payload = Object.fromEntries(new FormData(form));
    setBusy(submit, true, t("working"));
    setStatus($("#auth-status"), t("connecting"), "loading");
    try {
      const response = await request(`/api/v1/auth/${authMode === "signup" ? "signup" : "signin"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (response.access_token) sessionStorage.setItem("hemopulse_session", response.access_token);
      const message = authMode === "signup" ? (response.message || t("accountCreated")) : t("signedIn");
      setStatus($("#auth-status"), message, "success");
      showToast(message);
      if (authMode === "signin") setTimeout(() => $("#account-dialog").close(), 900);
      form.reset();
    } catch (error) {
      setStatus($("#auth-status"), error.message, "error");
    } finally {
      setBusy(submit, false, authMode === "signin" ? t("signIn") : t("createAccount"));
    }
  });

  populateLanguages();
  checkApi();
})();



