var MedicalArrowMain = (() => {
  // js/runtime.js
  function createRuntime(options = {}) {
    const {
      errorAlert,
      errorMessage,
      errorAlertId = "errorAlert",
      errorMessageId = "errorMessage",
      errorBlob,
      errorBlobIcon,
      errorFireflies
    } = options;
    const alertEl = errorAlert || document.getElementById(errorAlertId);
    const messageEl = errorMessage || document.getElementById(errorMessageId);
    const errorBlobEl = errorBlob || document.getElementById("errorBlob");
    const errorBlobShape = errorBlobIcon || (errorBlobEl ? errorBlobEl.querySelector(".blob-shape") : null);
    const errorFirefliesEl = errorFireflies || document.getElementById("errorFireflies");
    const ERROR_BLOB_VISIBLE_CLASS = "error-blob-visible";
    const ERROR_BLOB_SHAKE_CLASS = "error-blob-shake";
    const ERROR_BLOB_FADE_CLASS = "error-blob-fade";
    const ERROR_BLOB_TONE_CLASS = "blob-error-tone";
    const SUCCESS_BLOB_VISIBLE_CLASS = "success-blob-visible";
    const SUCCESS_BLOB_BOUNCE_CLASS = "success-blob-bounce";
    const SUCCESS_BLOB_FADE_CLASS = "success-blob-fade";
    const FIREFLY_VISIBLE_CLASS = "fireflies-visible";
    const FIREFLY_ALERT_CLASS = "fireflies-alert";
    const FIREFLY_CELEBRATE_CLASS = "fireflies-celebrate";
    const FIREFLY_PATTERN_CHECK_CLASS = "fireflies-pattern-check";
    const FIREFLY_PATTERN_EXCL_CLASS = "fireflies-pattern-exclamation";
    const FIREFLY_FADE_CLASS = "fireflies-fade";
    const FIREFLY_STATUS_LABEL = "Glowing constellation status glyph";
    const FIREFLY_SUCCESS_LABEL = "Fireflies arranging into a confirmation mark";
    const FIREFLY_ERROR_LABEL = "Fireflies flashing an alert exclamation mark";
    const ERROR_BLOB_VISIBLE_MS = 2600;
    const ERROR_BLOB_FADE_MS = 1500;
    const SUCCESS_BLOB_VISIBLE_MS = 4800;
    const SUCCESS_BLOB_FADE_MS = 1600;
    const SUCCESS_MESSAGE_AUTO_HIDE_MS = SUCCESS_BLOB_VISIBLE_MS + SUCCESS_BLOB_FADE_MS;
    const blobTimers = { errorFade: null, errorHide: null, successFade: null, successHide: null };
    const fireflyTimers = { errorFade: null, errorHide: null, successFade: null, successHide: null };
    function clearGlyphTimers(timerBag) {
      if (!timerBag) return;
      Object.keys(timerBag).forEach((key) => {
        if (timerBag[key]) {
          clearTimeout(timerBag[key]);
          timerBag[key] = null;
        }
      });
    }
    function clearBlobTimers() {
      clearGlyphTimers(blobTimers);
    }
    function clearFireflyTimers() {
      clearGlyphTimers(fireflyTimers);
    }
    function hideBlobImmediate() {
      if (!errorBlobEl) return;
      clearBlobTimers();
      errorBlobEl.classList.remove(
        ERROR_BLOB_VISIBLE_CLASS,
        ERROR_BLOB_SHAKE_CLASS,
        ERROR_BLOB_FADE_CLASS,
        SUCCESS_BLOB_VISIBLE_CLASS,
        SUCCESS_BLOB_BOUNCE_CLASS,
        SUCCESS_BLOB_FADE_CLASS
      );
      if (!errorBlobEl.classList.contains("d-none")) {
        errorBlobEl.classList.add("d-none");
      }
      if (errorBlobShape) {
        errorBlobShape.classList.remove(ERROR_BLOB_TONE_CLASS);
      }
    }
    function hideFireflyImmediate() {
      if (!errorFirefliesEl) return;
      clearFireflyTimers();
      errorFirefliesEl.classList.remove(
        FIREFLY_VISIBLE_CLASS,
        FIREFLY_ALERT_CLASS,
        FIREFLY_CELEBRATE_CLASS,
        FIREFLY_PATTERN_CHECK_CLASS,
        FIREFLY_PATTERN_EXCL_CLASS,
        FIREFLY_FADE_CLASS
      );
      if (!errorFirefliesEl.classList.contains("d-none")) {
        errorFirefliesEl.classList.add("d-none");
      }
      errorFirefliesEl.setAttribute("aria-label", FIREFLY_STATUS_LABEL);
    }
    function hideErrorBlobImmediate() {
      hideBlobImmediate();
      hideFireflyImmediate();
    }
    function triggerBlobErrorEffect() {
      if (!errorBlobEl) return;
      clearBlobTimers();
      errorBlobEl.classList.remove("d-none", ERROR_BLOB_FADE_CLASS);
      errorBlobEl.classList.add(ERROR_BLOB_VISIBLE_CLASS);
      if (errorBlobShape) {
        errorBlobShape.classList.add(ERROR_BLOB_TONE_CLASS);
      }
      errorBlobEl.classList.remove(ERROR_BLOB_SHAKE_CLASS, SUCCESS_BLOB_VISIBLE_CLASS, SUCCESS_BLOB_BOUNCE_CLASS, SUCCESS_BLOB_FADE_CLASS);
      void errorBlobEl.offsetWidth;
      errorBlobEl.classList.add(ERROR_BLOB_SHAKE_CLASS);
      blobTimers.errorFade = setTimeout(() => {
        errorBlobEl.classList.remove(ERROR_BLOB_SHAKE_CLASS);
        errorBlobEl.classList.add(ERROR_BLOB_FADE_CLASS);
      }, ERROR_BLOB_VISIBLE_MS);
      blobTimers.errorHide = setTimeout(() => {
        hideBlobImmediate();
      }, ERROR_BLOB_VISIBLE_MS + ERROR_BLOB_FADE_MS);
    }
    function triggerBlobSuccessEffect() {
      if (!errorBlobEl) return;
      clearBlobTimers();
      errorBlobEl.classList.remove("d-none", ERROR_BLOB_VISIBLE_CLASS, ERROR_BLOB_SHAKE_CLASS, ERROR_BLOB_FADE_CLASS, SUCCESS_BLOB_FADE_CLASS);
      errorBlobEl.classList.add(SUCCESS_BLOB_VISIBLE_CLASS);
      if (errorBlobShape) {
        errorBlobShape.classList.remove(ERROR_BLOB_TONE_CLASS);
      }
      errorBlobEl.classList.remove(SUCCESS_BLOB_BOUNCE_CLASS);
      void errorBlobEl.offsetWidth;
      errorBlobEl.classList.add(SUCCESS_BLOB_BOUNCE_CLASS);
      blobTimers.successFade = setTimeout(() => {
        errorBlobEl.classList.remove(SUCCESS_BLOB_BOUNCE_CLASS);
        errorBlobEl.classList.add(SUCCESS_BLOB_FADE_CLASS);
      }, SUCCESS_BLOB_VISIBLE_MS);
      blobTimers.successHide = setTimeout(() => {
        hideBlobImmediate();
      }, SUCCESS_BLOB_VISIBLE_MS + SUCCESS_BLOB_FADE_MS);
    }
    function triggerFireflyErrorEffect() {
      if (!errorFirefliesEl) return;
      clearFireflyTimers();
      errorFirefliesEl.classList.remove("d-none", FIREFLY_FADE_CLASS, FIREFLY_CELEBRATE_CLASS, FIREFLY_PATTERN_CHECK_CLASS);
      errorFirefliesEl.classList.add(FIREFLY_VISIBLE_CLASS, FIREFLY_ALERT_CLASS);
      errorFirefliesEl.classList.remove(FIREFLY_PATTERN_EXCL_CLASS);
      void errorFirefliesEl.offsetWidth;
      errorFirefliesEl.classList.add(FIREFLY_PATTERN_EXCL_CLASS);
      errorFirefliesEl.setAttribute("aria-label", FIREFLY_ERROR_LABEL);
      fireflyTimers.errorFade = setTimeout(() => {
        errorFirefliesEl.classList.add(FIREFLY_FADE_CLASS);
      }, ERROR_BLOB_VISIBLE_MS);
      fireflyTimers.errorHide = setTimeout(() => {
        hideFireflyImmediate();
      }, ERROR_BLOB_VISIBLE_MS + ERROR_BLOB_FADE_MS);
    }
    function triggerFireflySuccessEffect() {
      if (!errorFirefliesEl) return;
      clearFireflyTimers();
      errorFirefliesEl.classList.remove("d-none", FIREFLY_FADE_CLASS, FIREFLY_ALERT_CLASS, FIREFLY_PATTERN_EXCL_CLASS);
      errorFirefliesEl.classList.add(FIREFLY_VISIBLE_CLASS, FIREFLY_CELEBRATE_CLASS);
      errorFirefliesEl.classList.remove(FIREFLY_PATTERN_CHECK_CLASS);
      void errorFirefliesEl.offsetWidth;
      errorFirefliesEl.classList.add(FIREFLY_PATTERN_CHECK_CLASS);
      errorFirefliesEl.setAttribute("aria-label", FIREFLY_SUCCESS_LABEL);
      fireflyTimers.successFade = setTimeout(() => {
        errorFirefliesEl.classList.add(FIREFLY_FADE_CLASS);
      }, SUCCESS_BLOB_VISIBLE_MS);
      fireflyTimers.successHide = setTimeout(() => {
        hideFireflyImmediate();
      }, SUCCESS_BLOB_VISIBLE_MS + SUCCESS_BLOB_FADE_MS);
    }
    function getActiveGlyphStyle() {
      if (typeof document !== "undefined" && document.documentElement) {
        const style = document.documentElement.dataset.loadingStyle;
        if (style === "fireflies" && errorFirefliesEl) {
          return "fireflies";
        }
      }
      if (errorBlobEl) return "blob";
      if (errorFirefliesEl) return "fireflies";
      return "blob";
    }
    function triggerErrorGlyph() {
      const style = getActiveGlyphStyle();
      if (style === "fireflies") {
        triggerFireflyErrorEffect();
      } else {
        triggerBlobErrorEffect();
      }
    }
    function triggerSuccessGlyph() {
      const style = getActiveGlyphStyle();
      if (style === "fireflies") {
        triggerFireflySuccessEffect();
      } else {
        triggerBlobSuccessEffect();
      }
    }
    function safeShowError(message) {
      try {
        triggerErrorGlyph();
        if (alertEl && messageEl) {
          messageEl.textContent = String(message || "Unexpected error");
          alertEl.classList.remove("d-none");
        } else {
          console.error("[LLM UI ERROR]", message);
        }
      } catch (err) {
        console.error("[LLM UI ERROR Fallback]", err, message);
      }
    }
    function showError(message) {
      if (!alertEl || !messageEl) {
        safeShowError(message);
        return;
      }
      triggerErrorGlyph();
      messageEl.innerHTML = message;
      alertEl.classList.remove("d-none");
      alertEl.classList.remove("alert-success");
      if (!alertEl.classList.contains("alert-danger")) {
        alertEl.classList.add("alert-danger");
      }
    }
    function hideError() {
      if (!alertEl) return;
      hideErrorBlobImmediate();
      alertEl.classList.add("d-none");
      alertEl.classList.remove("alert-success");
      if (!alertEl.classList.contains("alert-danger")) {
        alertEl.classList.add("alert-danger");
      }
    }
    function showSuccess(message) {
      if (!alertEl || !messageEl) return;
      triggerSuccessGlyph();
      alertEl.classList.remove("d-none", "alert-danger");
      alertEl.classList.add("alert-success");
      messageEl.textContent = String(message || "Success");
      setTimeout(() => {
        alertEl.classList.add("d-none");
        alertEl.classList.remove("alert-success");
        if (!alertEl.classList.contains("alert-danger")) {
          alertEl.classList.add("alert-danger");
        }
      }, SUCCESS_MESSAGE_AUTO_HIDE_MS);
    }
    function attachGlobalErrorHandlers() {
      window.addEventListener("error", (event) => {
        const message = event && event.message ? event.message : "Script error";
        safeShowError(message);
      });
      window.addEventListener("unhandledrejection", (event) => {
        const reason = event && event.reason ? event.reason : "Unhandled promise rejection";
        const message = reason && reason.message ? reason.message : reason;
        safeShowError(message || "Unhandled promise rejection");
      });
    }
    function minifyPrompt(text) {
      try {
        if (!text) return text;
        return String(text).replace(/\r/g, "").replace(/[\t ]{2,}/g, " ");
      } catch (_) {
        return text;
      }
    }
    function sanitizeModelForGuided(model) {
      try {
        const copy = JSON.parse(JSON.stringify(model || {}));
        (function stripPositions(obj) {
          if (!obj || typeof obj !== "object") return;
          if (Object.prototype.hasOwnProperty.call(obj, "position")) {
            delete obj.position;
          }
          if (Array.isArray(obj)) {
            obj.forEach(stripPositions);
          } else {
            for (const key in obj) {
              if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
              const value = obj[key];
              if (value && typeof value === "object") {
                stripPositions(value);
              }
            }
          }
        })(copy);
        return copy;
      } catch (_) {
        return model;
      }
    }
    if (typeof window !== "undefined") {
      window.addEventListener("loading-style-change", (event) => {
        const style = event && event.detail ? event.detail.style : null;
        if (style === "fireflies") {
          hideBlobImmediate();
        } else {
          hideFireflyImmediate();
        }
      });
    }
    return {
      attachGlobalErrorHandlers,
      hideError,
      minifyPrompt,
      sanitizeModelForGuided,
      showError,
      showSuccess
    };
  }

  // js/theme.js
  var STORAGE_KEYS = {
    ACTIVE_THEME: "theme",
    CUSTOM_THEMES: "customThemesV2"
  };
  var THEME_VARIABLE_KEYS = [
    "--dark-bg",
    "--darker-bg",
    "--card-bg",
    "--border-color",
    "--text-primary",
    "--text-secondary",
    "--accent-color",
    "--accent-hover",
    "--project-pill-bg",
    "--project-pill-color",
    "--project-pill-shadow",
    "--project-pill-indicator",
    "--project-pill-indicator-ring",
    "--heading-color",
    "--danger-color",
    "--success-color",
    "--warning-color",
    "--list-item-bg",
    "--modal-bg",
    "--diagram-component-bg",
    "--diagram-component-border",
    "--diagram-component-highlight",
    "--diagram-component-font",
    "--diagram-asset-bg",
    "--diagram-asset-border",
    "--diagram-asset-highlight",
    "--diagram-asset-font",
    "--diagram-threat-bg",
    "--diagram-threat-border",
    "--diagram-threat-highlight",
    "--diagram-threat-font",
    "--diagram-trust-bg",
    "--diagram-trust-border",
    "--diagram-trust-highlight",
    "--diagram-trust-font",
    "--diagram-trust-fill",
    "--diagram-trust-label",
    "--diagram-dataflow-color",
    "--diagram-dataflow-highlight",
    "--diagram-label-text",
    "--diagram-label-bg",
    "--diagram-label-stroke",
    "--diagram-label-stroke-width",
    "--attack-tree-and-bg",
    "--attack-tree-and-border",
    "--attack-tree-or-bg",
    "--attack-tree-or-border",
    "--attack-tree-leaf-bg",
    "--attack-tree-leaf-border",
    "--attack-tree-root-border",
    "--attack-tree-root-glow",
    "--attack-tree-promoted-border",
    "--attack-tree-promoted-glow",
    "--attack-tree-edge-color",
    "--attack-tree-edge-highlight"
  ];
  var LEGACY_VARIABLE_MAPPINGS = {
    "--attack-tree-label-color": "--diagram-label-text"
  };
  var DEFAULT_THEMES = [
    {
      id: "dark",
      name: "Dark",
      icon: "bi-moon",
      className: "theme-dark",
      aliases: ["theme-dark"],
      variables: {
        "--dark-bg": "#1a1a1a",
        "--darker-bg": "#141414",
        "--card-bg": "#242424",
        "--border-color": "#333333",
        "--text-primary": "#ffffff",
        "--text-secondary": "#b3b3b3",
        "--accent-color": "#3A7A74",
        "--accent-hover": "#2F625E",
        "--heading-color": "#62ffd2",
        "--danger-color": "#f44336",
        "--success-color": "#4CAF50",
        "--warning-color": "#FFC107",
        "--list-item-bg": "#2a2a2a",
        "--modal-bg": "#2a2a2a",
        "--diagram-component-bg": "#198754",
        "--diagram-component-border": "#157347",
        "--diagram-component-highlight": "#429D73",
        "--diagram-component-font": "#ffffff",
        "--diagram-asset-bg": "#ffb300",
        "--diagram-asset-border": "#fb8c00",
        "--diagram-asset-highlight": "#ffc947",
        "--diagram-asset-font": "#1f1f1f",
        "--diagram-threat-bg": "#f44336",
        "--diagram-threat-border": "#d32f2f",
        "--diagram-threat-highlight": "#ef5350",
        "--diagram-threat-font": "#ffffff",
        "--diagram-trust-bg": "#ff3b30",
        "--diagram-trust-border": "#ff3b30",
        "--diagram-trust-highlight": "#ff6b61",
        "--diagram-trust-font": "#ffffff",
        "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
        "--diagram-trust-label": "#ff3b30",
        "--diagram-dataflow-color": "#3a7a74",
        "--diagram-dataflow-highlight": "#5d928d",
        "--diagram-label-text": "#f4fbff",
        "--diagram-label-bg": "rgba(33, 33, 33, 0.9)",
        "--diagram-label-stroke": "#000000",
        "--diagram-label-stroke-width": "2",
        "--attack-tree-and-bg": "#283593",
        "--attack-tree-and-border": "#1E3A8A",
        "--attack-tree-or-bg": "#1565C0",
        "--attack-tree-or-border": "#0D47A1",
        "--attack-tree-leaf-bg": "#0E7490",
        "--attack-tree-leaf-border": "#0B5C73",
        "--attack-tree-root-border": "#E53935",
        "--attack-tree-root-glow": "rgba(229, 57, 53, 0.55)",
        "--attack-tree-promoted-border": "#F97316",
        "--attack-tree-promoted-glow": "rgba(249, 115, 22, 0.4)",
        "--attack-tree-edge-color": "#3a7a74",
        "--attack-tree-edge-highlight": "#5d928d"
      }
    },
    {
      id: "bright",
      name: "Bright",
      icon: "bi-sun",
      className: "theme-bright",
      aliases: ["theme-light", "light-theme"],
      variables: {
        "--dark-bg": "#ffffff",
        "--darker-bg": "#f8f9fa",
        "--card-bg": "#ffffff",
        "--border-color": "#dee2e6",
        "--text-primary": "#212529",
        "--text-secondary": "#6c757d",
        "--accent-color": "#1F6FEB",
        "--accent-hover": "#1A5AC7",
        "--heading-color": "#1D4ED8",
        "--danger-color": "#dc3545",
        "--success-color": "#198754",
        "--warning-color": "#ffc107",
        "--list-item-bg": "#ffffff",
        "--modal-bg": "#ffffff",
        "--diagram-component-bg": "#198754",
        "--diagram-component-border": "#157347",
        "--diagram-component-highlight": "#429D73",
        "--diagram-component-font": "#ffffff",
        "--diagram-asset-bg": "#ffb300",
        "--diagram-asset-border": "#fb8c00",
        "--diagram-asset-highlight": "#ffc947",
        "--diagram-asset-font": "#1f1f1f",
        "--diagram-threat-bg": "#f44336",
        "--diagram-threat-border": "#d32f2f",
        "--diagram-threat-highlight": "#ef5350",
        "--diagram-threat-font": "#ffffff",
        "--diagram-trust-bg": "#ff3b30",
        "--diagram-trust-border": "#ff3b30",
        "--diagram-trust-highlight": "#ff6b61",
        "--diagram-trust-font": "#ffffff",
        "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
        "--diagram-trust-label": "#ff3b30",
        "--diagram-dataflow-color": "#1f6feb",
        "--diagram-dataflow-highlight": "#4789ef",
        "--diagram-label-text": "#0f2741",
        "--diagram-label-bg": "rgba(255, 255, 255, 0.9)",
        "--diagram-label-stroke": "transparent",
        "--diagram-label-stroke-width": "0",
        "--attack-tree-and-bg": "#1d4ed8",
        "--attack-tree-and-border": "#1e3a8a",
        "--attack-tree-or-bg": "#2563eb",
        "--attack-tree-or-border": "#1d4ed8",
        "--attack-tree-leaf-bg": "#0ea5e9",
        "--attack-tree-leaf-border": "#0284c7",
        "--attack-tree-root-border": "#dc2626",
        "--attack-tree-root-glow": "rgba(220, 38, 38, 0.45)",
        "--attack-tree-promoted-border": "#fb923c",
        "--attack-tree-promoted-glow": "rgba(251, 146, 60, 0.4)",
        "--attack-tree-edge-color": "#1f6feb",
        "--attack-tree-edge-highlight": "#4789ef"
      }
    },
    {
      id: "startrek",
      name: "Star Trek",
      icon: "bi-stars",
      className: "theme-startrek",
      aliases: [],
      variables: {
        "--dark-bg": "#020813",
        "--darker-bg": "#07142a",
        "--card-bg": "rgba(10, 24, 45, 0.92)",
        "--border-color": "#1e335a",
        "--text-primary": "#d9e8ff",
        "--text-secondary": "#8bb6ff",
        "--accent-color": "#38d9ff",
        "--accent-hover": "#15b6ff",
        "--heading-color": "#4fffd3",
        "--danger-color": "#ff6b81",
        "--success-color": "#3ef3c5",
        "--warning-color": "#ffd369",
        "--list-item-bg": "rgba(6, 18, 36, 0.95)",
        "--modal-bg": "rgba(4, 12, 26, 0.96)",
        "--diagram-component-bg": "#198754",
        "--diagram-component-border": "#157347",
        "--diagram-component-highlight": "#429D73",
        "--diagram-component-font": "#ffffff",
        "--diagram-asset-bg": "#ffb300",
        "--diagram-asset-border": "#fb8c00",
        "--diagram-asset-highlight": "#ffc947",
        "--diagram-asset-font": "#1f1f1f",
        "--diagram-threat-bg": "#f44336",
        "--diagram-threat-border": "#d32f2f",
        "--diagram-threat-highlight": "#ef5350",
        "--diagram-threat-font": "#ffffff",
        "--diagram-trust-bg": "#ff3b30",
        "--diagram-trust-border": "#ff3b30",
        "--diagram-trust-highlight": "#ff6b61",
        "--diagram-trust-font": "#ffffff",
        "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
        "--diagram-trust-label": "#ff3b30",
        "--diagram-dataflow-color": "#38d9ff",
        "--diagram-dataflow-highlight": "#5ce0ff",
        "--diagram-label-text": "#e6fff6",
        "--diagram-label-bg": "rgba(10, 24, 45, 0.92)",
        "--diagram-label-stroke": "#000000",
        "--diagram-label-stroke-width": "2",
        "--attack-tree-and-bg": "#283593",
        "--attack-tree-and-border": "#1E3A8A",
        "--attack-tree-or-bg": "#1565C0",
        "--attack-tree-or-border": "#0D47A1",
        "--attack-tree-leaf-bg": "#0E7490",
        "--attack-tree-leaf-border": "#0B5C73",
        "--attack-tree-root-border": "#E53935",
        "--attack-tree-root-glow": "rgba(229, 57, 53, 0.55)",
        "--attack-tree-promoted-border": "#F97316",
        "--attack-tree-promoted-glow": "rgba(249, 115, 22, 0.4)",
        "--attack-tree-edge-color": "#38d9ff",
        "--attack-tree-edge-highlight": "#5ce0ff"
      }
    },
    {
      id: "starwars",
      name: "Star Wars",
      icon: "bi-rocket-takeoff",
      className: "theme-starwars",
      aliases: [],
      variables: {
        "--dark-bg": "#05070f",
        "--darker-bg": "#03040a",
        "--card-bg": "rgba(9, 12, 25, 0.92)",
        "--border-color": "#1c1f2a",
        "--text-primary": "#f5f7ff",
        "--text-secondary": "#c0c7ff",
        "--accent-color": "#ffe81f",
        "--accent-hover": "#ffca1f",
        "--heading-color": "#7cc9ff",
        "--danger-color": "#ff6b6b",
        "--success-color": "#63f7c5",
        "--warning-color": "#ffd166",
        "--list-item-bg": "rgba(7, 9, 20, 0.95)",
        "--modal-bg": "rgba(5, 7, 18, 0.96)",
        "--diagram-component-bg": "#198754",
        "--diagram-component-border": "#157347",
        "--diagram-component-highlight": "#429D73",
        "--diagram-component-font": "#ffffff",
        "--diagram-asset-bg": "#ffb300",
        "--diagram-asset-border": "#fb8c00",
        "--diagram-asset-highlight": "#ffc947",
        "--diagram-asset-font": "#1f1f1f",
        "--diagram-threat-bg": "#f44336",
        "--diagram-threat-border": "#d32f2f",
        "--diagram-threat-highlight": "#ef5350",
        "--diagram-threat-font": "#ffffff",
        "--diagram-trust-bg": "#ff3b30",
        "--diagram-trust-border": "#ff3b30",
        "--diagram-trust-highlight": "#ff6b61",
        "--diagram-trust-font": "#ffffff",
        "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
        "--diagram-trust-label": "#ff3b30",
        "--diagram-dataflow-color": "#ffe81f",
        "--diagram-dataflow-highlight": "#fff26b",
        "--diagram-label-text": "#fdfbd6",
        "--diagram-label-bg": "rgba(9, 12, 25, 0.92)",
        "--diagram-label-stroke": "#000000",
        "--diagram-label-stroke-width": "2",
        "--attack-tree-and-bg": "#283593",
        "--attack-tree-and-border": "#1E3A8A",
        "--attack-tree-or-bg": "#1565C0",
        "--attack-tree-or-border": "#0D47A1",
        "--attack-tree-leaf-bg": "#0E7490",
        "--attack-tree-leaf-border": "#0B5C73",
        "--attack-tree-root-border": "#E53935",
        "--attack-tree-root-glow": "rgba(229, 57, 53, 0.55)",
        "--attack-tree-promoted-border": "#F97316",
        "--attack-tree-promoted-glow": "rgba(249, 115, 22, 0.4)",
        "--attack-tree-edge-color": "#ffe81f",
        "--attack-tree-edge-highlight": "#fff26b"
      }
    },
    {
      id: "cyberpunk",
      name: "Cyberpunk",
      icon: "bi-lightning-charge",
      className: "theme-cyberpunk",
      aliases: [],
      variables: {
        "--dark-bg": "#05010b",
        "--darker-bg": "#12001f",
        "--card-bg": "rgba(22, 5, 43, 0.92)",
        "--border-color": "#3a0ca3",
        "--text-primary": "#f8f4ff",
        "--text-secondary": "#ff8fab",
        "--accent-color": "#ff3f8e",
        "--accent-hover": "#ff1e6e",
        "--heading-color": "#7bfffb",
        "--danger-color": "#ff6b6b",
        "--success-color": "#7cfb81",
        "--warning-color": "#ffd166",
        "--list-item-bg": "rgba(35, 0, 70, 0.82)",
        "--modal-bg": "rgba(20, 0, 45, 0.94)",
        "--diagram-component-bg": "#198754",
        "--diagram-component-border": "#157347",
        "--diagram-component-highlight": "#429D73",
        "--diagram-component-font": "#ffffff",
        "--diagram-asset-bg": "#ffb300",
        "--diagram-asset-border": "#fb8c00",
        "--diagram-asset-highlight": "#ffc947",
        "--diagram-asset-font": "#1f1f1f",
        "--diagram-threat-bg": "#f44336",
        "--diagram-threat-border": "#d32f2f",
        "--diagram-threat-highlight": "#ef5350",
        "--diagram-threat-font": "#ffffff",
        "--diagram-trust-bg": "#ff3b30",
        "--diagram-trust-border": "#ff3b30",
        "--diagram-trust-highlight": "#ff6b61",
        "--diagram-trust-font": "#ffffff",
        "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
        "--diagram-trust-label": "#ff3b30",
        "--diagram-dataflow-color": "#ff3f8e",
        "--diagram-dataflow-highlight": "#ff62a2",
        "--diagram-label-text": "#ffe6ff",
        "--diagram-label-bg": "rgba(22, 5, 43, 0.92)",
        "--diagram-label-stroke": "#000000",
        "--diagram-label-stroke-width": "2",
        "--attack-tree-and-bg": "#283593",
        "--attack-tree-and-border": "#1E3A8A",
        "--attack-tree-or-bg": "#1565C0",
        "--attack-tree-or-border": "#0D47A1",
        "--attack-tree-leaf-bg": "#0E7490",
        "--attack-tree-leaf-border": "#0B5C73",
        "--attack-tree-root-border": "#E53935",
        "--attack-tree-root-glow": "rgba(229, 57, 53, 0.55)",
        "--attack-tree-promoted-border": "#F97316",
        "--attack-tree-promoted-glow": "rgba(249, 115, 22, 0.4)",
        "--attack-tree-edge-color": "#ff3f8e",
        "--attack-tree-edge-highlight": "#ff62a2"
      }
    },
    {
      id: "doctorwho",
      name: "Doctor Who",
      icon: "bi-rocket-takeoff",
      className: "theme-doctorwho",
      aliases: [],
      variables: {
        "--dark-bg": "#040b2e",
        "--darker-bg": "#0c1b4d",
        "--card-bg": "rgba(11, 23, 61, 0.92)",
        "--border-color": "#1d2d6b",
        "--text-primary": "#e8f1ff",
        "--text-secondary": "#8fb1ff",
        "--accent-color": "#5b8cff",
        "--accent-hover": "#4673e5",
        "--heading-color": "#9ad0ff",
        "--danger-color": "#ff6f91",
        "--success-color": "#63f7c5",
        "--warning-color": "#ffe066",
        "--list-item-bg": "rgba(7, 17, 45, 0.92)",
        "--modal-bg": "rgba(6, 14, 38, 0.95)",
        "--diagram-component-bg": "#198754",
        "--diagram-component-border": "#157347",
        "--diagram-component-highlight": "#429D73",
        "--diagram-component-font": "#ffffff",
        "--diagram-asset-bg": "#ffb300",
        "--diagram-asset-border": "#fb8c00",
        "--diagram-asset-highlight": "#ffc947",
        "--diagram-asset-font": "#1f1f1f",
        "--diagram-threat-bg": "#f44336",
        "--diagram-threat-border": "#d32f2f",
        "--diagram-threat-highlight": "#ef5350",
        "--diagram-threat-font": "#ffffff",
        "--diagram-trust-bg": "#ff3b30",
        "--diagram-trust-border": "#ff3b30",
        "--diagram-trust-highlight": "#ff6b61",
        "--diagram-trust-font": "#ffffff",
        "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
        "--diagram-trust-label": "#ff3b30",
        "--diagram-dataflow-color": "#5b8cff",
        "--diagram-dataflow-highlight": "#79a1ff",
        "--diagram-label-text": "#f3f8ff",
        "--diagram-label-bg": "rgba(11, 23, 61, 0.92)",
        "--diagram-label-stroke": "#000000",
        "--diagram-label-stroke-width": "2",
        "--attack-tree-and-bg": "#283593",
        "--attack-tree-and-border": "#1E3A8A",
        "--attack-tree-or-bg": "#1565C0",
        "--attack-tree-or-border": "#0D47A1",
        "--attack-tree-leaf-bg": "#0E7490",
        "--attack-tree-leaf-border": "#0B5C73",
        "--attack-tree-root-border": "#E53935",
        "--attack-tree-root-glow": "rgba(229, 57, 53, 0.55)",
        "--attack-tree-promoted-border": "#F97316",
        "--attack-tree-promoted-glow": "rgba(249, 115, 22, 0.4)",
        "--attack-tree-edge-color": "#5b8cff",
        "--attack-tree-edge-highlight": "#79a1ff"
      }
    },
    {
      id: "lotr",
      name: "Lord of the Rings",
      icon: "bi-tree-fill",
      className: "theme-lotr",
      aliases: [],
      variables: {
        "--dark-bg": "#0f1a0f",
        "--darker-bg": "#142815",
        "--card-bg": "rgba(21, 36, 22, 0.94)",
        "--border-color": "#2e4730",
        "--text-primary": "#f4f1e1",
        "--text-secondary": "#c6d1b4",
        "--accent-color": "#c5a572",
        "--accent-hover": "#b08946",
        "--heading-color": "#f8e3a1",
        "--danger-color": "#ff8264",
        "--success-color": "#7ccf8a",
        "--warning-color": "#f2c879",
        "--list-item-bg": "rgba(19, 31, 20, 0.9)",
        "--modal-bg": "rgba(14, 24, 15, 0.94)",
        "--diagram-component-bg": "#198754",
        "--diagram-component-border": "#157347",
        "--diagram-component-highlight": "#429D73",
        "--diagram-component-font": "#ffffff",
        "--diagram-asset-bg": "#ffb300",
        "--diagram-asset-border": "#fb8c00",
        "--diagram-asset-highlight": "#ffc947",
        "--diagram-asset-font": "#1f1f1f",
        "--diagram-threat-bg": "#f44336",
        "--diagram-threat-border": "#d32f2f",
        "--diagram-threat-highlight": "#ef5350",
        "--diagram-threat-font": "#ffffff",
        "--diagram-trust-bg": "#ff3b30",
        "--diagram-trust-border": "#ff3b30",
        "--diagram-trust-highlight": "#ff6b61",
        "--diagram-trust-font": "#ffffff",
        "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
        "--diagram-trust-label": "#ff3b30",
        "--diagram-dataflow-color": "#c5a572",
        "--diagram-dataflow-highlight": "#cfb58b",
        "--diagram-label-text": "#fff6d5",
        "--diagram-label-bg": "rgba(21, 36, 22, 0.94)",
        "--diagram-label-stroke": "#000000",
        "--diagram-label-stroke-width": "2",
        "--attack-tree-and-bg": "#283593",
        "--attack-tree-and-border": "#1E3A8A",
        "--attack-tree-or-bg": "#1565C0",
        "--attack-tree-or-border": "#0D47A1",
        "--attack-tree-leaf-bg": "#0E7490",
        "--attack-tree-leaf-border": "#0B5C73",
        "--attack-tree-root-border": "#E53935",
        "--attack-tree-root-glow": "rgba(229, 57, 53, 0.55)",
        "--attack-tree-promoted-border": "#F97316",
        "--attack-tree-promoted-glow": "rgba(249, 115, 22, 0.4)",
        "--attack-tree-edge-color": "#c5a572",
        "--attack-tree-edge-highlight": "#cfb58b"
      }
    },
    {
      id: "fireflyserenity",
      name: "Firefly Serenity",
      icon: "bi-airplane",
      className: "theme-firefly",
      aliases: ["serenity"],
      variables: {
        "--dark-bg": "#0d0a07",
        "--darker-bg": "#070503",
        "--card-bg": "rgba(26, 18, 12, 0.92)",
        "--border-color": "#3b2a1f",
        "--text-primary": "#f8e0c2",
        "--text-secondary": "#d0b89a",
        "--accent-color": "#d17f1f",
        "--accent-hover": "#b66712",
        "--heading-color": "#ffdd8b",
        "--danger-color": "#ff715b",
        "--success-color": "#73c299",
        "--warning-color": "#e9b949",
        "--list-item-bg": "rgba(35, 24, 16, 0.9)",
        "--modal-bg": "rgba(20, 14, 9, 0.95)",
        "--diagram-component-bg": "#2f6d3f",
        "--diagram-component-border": "#255435",
        "--diagram-component-highlight": "#4b8658",
        "--diagram-component-font": "#f2f7ed",
        "--diagram-asset-bg": "#c58f3d",
        "--diagram-asset-border": "#a96f1d",
        "--diagram-asset-highlight": "#ddb56c",
        "--diagram-asset-font": "#20140a",
        "--diagram-threat-bg": "#a5402d",
        "--diagram-threat-border": "#7f2f20",
        "--diagram-threat-highlight": "#c25a44",
        "--diagram-threat-font": "#fff2ec",
        "--diagram-trust-bg": "#5f7f99",
        "--diagram-trust-border": "#4a6275",
        "--diagram-trust-highlight": "#7b9bb2",
        "--diagram-trust-font": "#f8faff",
        "--diagram-trust-fill": "rgba(95, 127, 153, 0.12)",
        "--diagram-trust-label": "#7b9bb2",
        "--diagram-dataflow-color": "#d17f1f",
        "--diagram-dataflow-highlight": "#e8a34b",
        "--diagram-label-text": "#fbeed9",
        "--diagram-label-bg": "rgba(26, 18, 12, 0.92)",
        "--diagram-label-stroke": "#000000",
        "--diagram-label-stroke-width": "2",
        "--attack-tree-and-bg": "#5c3f1b",
        "--attack-tree-and-border": "#452f12",
        "--attack-tree-or-bg": "#7b5024",
        "--attack-tree-or-border": "#5d3a17",
        "--attack-tree-leaf-bg": "#35624c",
        "--attack-tree-leaf-border": "#274b39",
        "--attack-tree-root-border": "#a5402d",
        "--attack-tree-root-glow": "rgba(165, 64, 45, 0.55)",
        "--attack-tree-promoted-border": "#d17f1f",
        "--attack-tree-promoted-glow": "rgba(209, 127, 31, 0.45)",
        "--attack-tree-edge-color": "#d17f1f",
        "--attack-tree-edge-highlight": "#e8a34b"
      }
    }
  ];
  var AUTO_THEME = {
    id: "system",
    name: "Auto (System)",
    icon: "bi-circle-half",
    className: "",
    aliases: ["theme-system"],
    variables: {},
    isAuto: true
  };
  var DEFAULT_THEME_MAP = new Map(DEFAULT_THEMES.map((theme) => [theme.id, theme]));
  var DIAGRAM_VARIABLE_KEYS = THEME_VARIABLE_KEYS.filter((key) => key.startsWith("--diagram-"));
  var DIAGRAM_PRESET_GROUP_BY_THEME_ID = {
    dark: "dark",
    bright: "bright",
    startrek: "dark",
    starwars: "dark",
    cyberpunk: "dark",
    doctorwho: "dark",
    lotr: "dark",
    fireflyserenity: "dark"
  };
  var DIAGRAM_THEME_PRESETS = {
    bright: [
      {
        id: "diagram-bright-classic",
        name: "Bright Classic",
        description: "Original bright palette with navy flows and warm threat colors.",
        variables: {
          "--diagram-component-bg": "#198754",
          "--diagram-component-border": "#157347",
          "--diagram-component-highlight": "#429D73",
          "--diagram-component-font": "#ffffff",
          "--diagram-asset-bg": "#ffb300",
          "--diagram-asset-border": "#fb8c00",
          "--diagram-asset-highlight": "#ffc947",
          "--diagram-asset-font": "#1f1f1f",
          "--diagram-threat-bg": "#f44336",
          "--diagram-threat-border": "#d32f2f",
          "--diagram-threat-highlight": "#ef5350",
          "--diagram-threat-font": "#ffffff",
          "--diagram-trust-bg": "#ff3b30",
          "--diagram-trust-border": "#ff3b30",
          "--diagram-trust-highlight": "#ff6b61",
          "--diagram-trust-font": "#ffffff",
          "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
          "--diagram-trust-label": "#ff3b30",
          "--diagram-dataflow-color": "#1f6feb",
          "--diagram-dataflow-highlight": "#4789ef",
          "--diagram-label-text": "#0f2741",
          "--diagram-label-bg": "rgba(255, 255, 255, 0.9)",
          "--diagram-label-stroke": "transparent",
          "--diagram-label-stroke-width": "0"
        }
      },
      {
        id: "diagram-bright-pastel",
        name: "Bright Pastel",
        description: "Soft pastel nodes with sky-blue flows for calmer diagrams.",
        variables: {
          "--diagram-component-bg": "#6cb2ff",
          "--diagram-component-border": "#3a8dde",
          "--diagram-component-highlight": "#9bd1ff",
          "--diagram-component-font": "#0f1b3d",
          "--diagram-asset-bg": "#ffd27f",
          "--diagram-asset-border": "#ffb347",
          "--diagram-asset-highlight": "#ffe6b0",
          "--diagram-asset-font": "#3b2600",
          "--diagram-threat-bg": "#ff8aa6",
          "--diagram-threat-border": "#ff6b89",
          "--diagram-threat-highlight": "#ffadc1",
          "--diagram-threat-font": "#3d0f1f",
          "--diagram-trust-bg": "#38bdf8",
          "--diagram-trust-border": "#0ea5e9",
          "--diagram-trust-highlight": "#7dd3fc",
          "--diagram-trust-font": "#083344",
          "--diagram-trust-fill": "rgba(14, 165, 233, 0.08)",
          "--diagram-trust-label": "#0ea5e9",
          "--diagram-dataflow-color": "#4c51bf",
          "--diagram-dataflow-highlight": "#818cf8",
          "--diagram-label-text": "#1e293b",
          "--diagram-label-bg": "rgba(241, 245, 249, 0.94)",
          "--diagram-label-stroke": "#dbeafe",
          "--diagram-label-stroke-width": "1"
        }
      },
      {
        id: "diagram-bright-contrast",
        name: "Bright Contrast",
        description: "High-contrast blues, greens, and ambers for maximum clarity.",
        variables: {
          "--diagram-component-bg": "#2563eb",
          "--diagram-component-border": "#1d4ed8",
          "--diagram-component-highlight": "#60a5fa",
          "--diagram-component-font": "#ffffff",
          "--diagram-asset-bg": "#16a34a",
          "--diagram-asset-border": "#15803d",
          "--diagram-asset-highlight": "#4ade80",
          "--diagram-asset-font": "#ffffff",
          "--diagram-threat-bg": "#dc2626",
          "--diagram-threat-border": "#b91c1c",
          "--diagram-threat-highlight": "#f87171",
          "--diagram-threat-font": "#ffffff",
          "--diagram-trust-bg": "#f97316",
          "--diagram-trust-border": "#ea580c",
          "--diagram-trust-highlight": "#fb923c",
          "--diagram-trust-font": "#1f2937",
          "--diagram-trust-fill": "rgba(249, 115, 22, 0.12)",
          "--diagram-trust-label": "#ea580c",
          "--diagram-dataflow-color": "#7c3aed",
          "--diagram-dataflow-highlight": "#a855f7",
          "--diagram-label-text": "#111827",
          "--diagram-label-bg": "rgba(255, 255, 255, 0.94)",
          "--diagram-label-stroke": "#e5e7eb",
          "--diagram-label-stroke-width": "1.5"
        }
      }
    ],
    dark: [
      {
        id: "diagram-dark-classic",
        name: "Dark Classic",
        description: "Balanced teal, amber, and crimson accents tuned for dark mode.",
        variables: {
          "--diagram-component-bg": "#198754",
          "--diagram-component-border": "#157347",
          "--diagram-component-highlight": "#429D73",
          "--diagram-component-font": "#ffffff",
          "--diagram-asset-bg": "#ffb300",
          "--diagram-asset-border": "#fb8c00",
          "--diagram-asset-highlight": "#ffc947",
          "--diagram-asset-font": "#1f1f1f",
          "--diagram-threat-bg": "#f44336",
          "--diagram-threat-border": "#d32f2f",
          "--diagram-threat-highlight": "#ef5350",
          "--diagram-threat-font": "#ffffff",
          "--diagram-trust-bg": "#ff3b30",
          "--diagram-trust-border": "#ff3b30",
          "--diagram-trust-highlight": "#ff6b61",
          "--diagram-trust-font": "#ffffff",
          "--diagram-trust-fill": "rgba(255, 59, 48, 0.06)",
          "--diagram-trust-label": "#ff3b30",
          "--diagram-dataflow-color": "#3a7a74",
          "--diagram-dataflow-highlight": "#5d928d",
          "--diagram-label-text": "#f4fbff",
          "--diagram-label-bg": "rgba(33, 33, 33, 0.9)",
          "--diagram-label-stroke": "#000000",
          "--diagram-label-stroke-width": "2"
        }
      },
      {
        id: "diagram-dark-neon",
        name: "Dark Neon",
        description: "Electric cyan components with magenta highlights for night-ready diagrams.",
        variables: {
          "--diagram-component-bg": "#12c2e9",
          "--diagram-component-border": "#0f9ed0",
          "--diagram-component-highlight": "#5be4ff",
          "--diagram-component-font": "#082f49",
          "--diagram-asset-bg": "#f53844",
          "--diagram-asset-border": "#d81b2d",
          "--diagram-asset-highlight": "#ff6b75",
          "--diagram-asset-font": "#1f0a0c",
          "--diagram-threat-bg": "#ff5f1f",
          "--diagram-threat-border": "#e0490d",
          "--diagram-threat-highlight": "#ff834d",
          "--diagram-threat-font": "#1f0700",
          "--diagram-trust-bg": "#6a5af9",
          "--diagram-trust-border": "#4c38f8",
          "--diagram-trust-highlight": "#8e83ff",
          "--diagram-trust-font": "#f8f7ff",
          "--diagram-trust-fill": "rgba(74, 58, 248, 0.12)",
          "--diagram-trust-label": "#6a5af9",
          "--diagram-dataflow-color": "#2dd4bf",
          "--diagram-dataflow-highlight": "#5eead4",
          "--diagram-label-text": "#e0f2fe",
          "--diagram-label-bg": "rgba(6, 20, 38, 0.9)",
          "--diagram-label-stroke": "#000000",
          "--diagram-label-stroke-width": "2"
        }
      },
      {
        id: "diagram-dark-ember",
        name: "Dark Ember",
        description: "Warm ember tones with cool cyan flows for strong contrast.",
        variables: {
          "--diagram-component-bg": "#d97706",
          "--diagram-component-border": "#b45309",
          "--diagram-component-highlight": "#fbbf24",
          "--diagram-component-font": "#1f1300",
          "--diagram-asset-bg": "#7c3aed",
          "--diagram-asset-border": "#5b21b6",
          "--diagram-asset-highlight": "#a855f7",
          "--diagram-asset-font": "#f5f3ff",
          "--diagram-threat-bg": "#dc2626",
          "--diagram-threat-border": "#991b1b",
          "--diagram-threat-highlight": "#f87171",
          "--diagram-threat-font": "#fff5f5",
          "--diagram-trust-bg": "#f97316",
          "--diagram-trust-border": "#ea580c",
          "--diagram-trust-highlight": "#fb923c",
          "--diagram-trust-font": "#1f1300",
          "--diagram-trust-fill": "rgba(234, 88, 12, 0.12)",
          "--diagram-trust-label": "#ea580c",
          "--diagram-dataflow-color": "#22d3ee",
          "--diagram-dataflow-highlight": "#67e8f9",
          "--diagram-label-text": "#fff7ed",
          "--diagram-label-bg": "rgba(28, 16, 4, 0.92)",
          "--diagram-label-stroke": "#000000",
          "--diagram-label-stroke-width": "2"
        }
      }
    ]
  };
  var ATTACK_TREE_VARIABLE_KEYS = THEME_VARIABLE_KEYS.filter((key) => key.startsWith("--attack-tree-"));
  var ATTACK_TREE_PRESET_GROUP_BY_THEME_ID = {
    dark: "dark",
    bright: "bright",
    startrek: "dark",
    starwars: "dark",
    cyberpunk: "dark",
    doctorwho: "dark",
    lotr: "dark",
    fireflyserenity: "dark"
  };
  var ATTACK_TREE_THEME_PRESETS = {
    bright: [
      {
        id: "attack-bright-classic",
        name: "Bright Classic",
        description: "Crisp blues and teals that complement light mode accents.",
        variables: {
          "--attack-tree-and-bg": "#1d4ed8",
          "--attack-tree-and-border": "#1e3a8a",
          "--attack-tree-or-bg": "#2563eb",
          "--attack-tree-or-border": "#1d4ed8",
          "--attack-tree-leaf-bg": "#0ea5e9",
          "--attack-tree-leaf-border": "#0284c7",
          "--attack-tree-root-border": "#dc2626",
          "--attack-tree-root-glow": "rgba(220, 38, 38, 0.45)",
          "--attack-tree-promoted-border": "#fb923c",
          "--attack-tree-promoted-glow": "rgba(251, 146, 60, 0.4)",
          "--attack-tree-edge-color": "#1f6feb",
          "--attack-tree-edge-highlight": "#4789ef"
        }
      },
      {
        id: "attack-bright-pastel",
        name: "Bright Pastel",
        description: "Soft pastel gates with aqua edges for relaxed diagrams.",
        variables: {
          "--attack-tree-and-bg": "#60a5fa",
          "--attack-tree-and-border": "#1d4ed8",
          "--attack-tree-or-bg": "#a855f7",
          "--attack-tree-or-border": "#7c3aed",
          "--attack-tree-leaf-bg": "#34d399",
          "--attack-tree-leaf-border": "#059669",
          "--attack-tree-root-border": "#f97316",
          "--attack-tree-root-glow": "rgba(249, 115, 22, 0.45)",
          "--attack-tree-promoted-border": "#ec4899",
          "--attack-tree-promoted-glow": "rgba(236, 72, 153, 0.35)",
          "--attack-tree-edge-color": "#0ea5e9",
          "--attack-tree-edge-highlight": "#38bdf8"
        }
      },
      {
        id: "attack-bright-contrast",
        name: "Bright Contrast",
        description: "High-contrast gates and plum edges for maximum clarity.",
        variables: {
          "--attack-tree-and-bg": "#1e3a8a",
          "--attack-tree-and-border": "#111c44",
          "--attack-tree-or-bg": "#facc15",
          "--attack-tree-or-border": "#ca8a04",
          "--attack-tree-leaf-bg": "#22c55e",
          "--attack-tree-leaf-border": "#15803d",
          "--attack-tree-root-border": "#dc2626",
          "--attack-tree-root-glow": "rgba(220, 38, 38, 0.4)",
          "--attack-tree-promoted-border": "#ea580c",
          "--attack-tree-promoted-glow": "rgba(234, 88, 12, 0.35)",
          "--attack-tree-edge-color": "#7c3aed",
          "--attack-tree-edge-highlight": "#a855f7"
        }
      }
    ],
    dark: [
      {
        id: "attack-dark-classic",
        name: "Dark Classic",
        description: "Original indigo, navy, and teal palette used today.",
        variables: {
          "--attack-tree-and-bg": "#283593",
          "--attack-tree-and-border": "#1E3A8A",
          "--attack-tree-or-bg": "#1565C0",
          "--attack-tree-or-border": "#0D47A1",
          "--attack-tree-leaf-bg": "#0E7490",
          "--attack-tree-leaf-border": "#0B5C73",
          "--attack-tree-root-border": "#E53935",
          "--attack-tree-root-glow": "rgba(229, 57, 53, 0.55)",
          "--attack-tree-promoted-border": "#F97316",
          "--attack-tree-promoted-glow": "rgba(249, 115, 22, 0.4)",
          "--attack-tree-edge-color": "#3a7a74",
          "--attack-tree-edge-highlight": "#5d928d"
        }
      },
      {
        id: "attack-dark-neon",
        name: "Dark Neon",
        description: "Neon blues and teals with magenta highlights for cyber vibes.",
        variables: {
          "--attack-tree-and-bg": "#4f46e5",
          "--attack-tree-and-border": "#312e81",
          "--attack-tree-or-bg": "#14b8a6",
          "--attack-tree-or-border": "#0f766e",
          "--attack-tree-leaf-bg": "#f97316",
          "--attack-tree-leaf-border": "#c2410c",
          "--attack-tree-root-border": "#f43f5e",
          "--attack-tree-root-glow": "rgba(244, 63, 94, 0.5)",
          "--attack-tree-promoted-border": "#a855f7",
          "--attack-tree-promoted-glow": "rgba(168, 85, 247, 0.4)",
          "--attack-tree-edge-color": "#22d3ee",
          "--attack-tree-edge-highlight": "#67e8f9"
        }
      },
      {
        id: "attack-dark-ember",
        name: "Dark Ember",
        description: "Ember oranges and forest greens with molten edges.",
        variables: {
          "--attack-tree-and-bg": "#b45309",
          "--attack-tree-and-border": "#92400e",
          "--attack-tree-or-bg": "#d97706",
          "--attack-tree-or-border": "#b45309",
          "--attack-tree-leaf-bg": "#065f46",
          "--attack-tree-leaf-border": "#064e3b",
          "--attack-tree-root-border": "#f97316",
          "--attack-tree-root-glow": "rgba(249, 115, 22, 0.5)",
          "--attack-tree-promoted-border": "#facc15",
          "--attack-tree-promoted-glow": "rgba(250, 204, 21, 0.4)",
          "--attack-tree-edge-color": "#ef4444",
          "--attack-tree-edge-highlight": "#f87171"
        }
      }
    ]
  };
  function emitThemeChange(theme) {
    if (typeof document === "undefined" || !document || !theme) {
      return;
    }
    try {
      const detail = {
        id: theme.id,
        name: theme.name,
        icon: theme.icon,
        className: theme.className,
        aliases: Array.isArray(theme.aliases) ? [...theme.aliases] : [],
        variables: { ...theme.variables || {} },
        isDefault: !!theme.isDefault,
        isCustom: !!theme.isCustom
      };
      document.dispatchEvent(new CustomEvent("theme:change", { detail }));
    } catch (err) {
      console.warn("[ThemeManager] Failed to emit theme change event", err);
    }
  }
  function normaliseStoredTheme(theme) {
    if (!theme) {
      return "dark";
    }
    const value = String(theme).toLowerCase();
    if (value === "light" || value === "medical") {
      return "bright";
    }
    return value;
  }
  function safeStorageGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch (err) {
      console.warn("[ThemeManager] Failed to read storage", err);
      return null;
    }
  }
  function safeStorageSet(storage, key, value) {
    try {
      storage.setItem(key, value);
    } catch (err) {
      console.warn("[ThemeManager] Failed to write storage", err);
    }
  }
  function loadCustomThemes(storage) {
    const raw = storage ? safeStorageGet(storage, STORAGE_KEYS.CUSTOM_THEMES) : null;
    if (!raw) {
      return {};
    }
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const map = {};
        parsed.forEach((theme) => {
          if (theme && theme.id) {
            map[theme.id] = {
              ...theme,
              variables: upgradeLegacyVariables(theme.variables || {})
            };
          }
        });
        return map;
      }
      if (parsed && typeof parsed === "object") {
        const upgraded = {};
        Object.keys(parsed).forEach((id) => {
          const entry = parsed[id];
          if (!entry) return;
          upgraded[id] = {
            ...entry,
            variables: upgradeLegacyVariables(entry.variables || {})
          };
        });
        return upgraded;
      }
    } catch (err) {
      console.warn("[ThemeManager] Failed to parse stored themes", err);
    }
    return {};
  }
  function saveCustomThemes(storage, themes) {
    if (!storage) return;
    const serialisable = {};
    Object.keys(themes || {}).forEach((key) => {
      const theme = themes[key];
      if (theme && theme.id) {
        serialisable[key] = {
          id: theme.id,
          name: theme.name,
          icon: theme.icon,
          className: theme.className,
          aliases: theme.aliases || [],
          variables: theme.variables || {},
          isCustom: theme.isCustom || !DEFAULT_THEME_MAP.has(theme.id)
        };
      }
    });
    safeStorageSet(storage, STORAGE_KEYS.CUSTOM_THEMES, JSON.stringify(serialisable));
  }
  function mergeThemeVariables(base = {}, override = {}) {
    const merged = { ...base };
    Object.keys(override || {}).forEach((key) => {
      const value = override[key];
      if (typeof value === "string" && value.trim() !== "") {
        merged[key] = value;
      }
    });
    return merged;
  }
  function upgradeLegacyVariables(variables = {}) {
    const upgraded = { ...variables || {} };
    Object.entries(LEGACY_VARIABLE_MAPPINGS).forEach(([legacyKey, newKey]) => {
      if (Object.prototype.hasOwnProperty.call(upgraded, legacyKey)) {
        const legacyValue = upgraded[legacyKey];
        if (!upgraded[newKey] && typeof legacyValue === "string" && legacyValue.trim() !== "") {
          upgraded[newKey] = legacyValue;
        }
        delete upgraded[legacyKey];
      }
    });
    return upgraded;
  }
  function sanitizeThemeId(name, existingIds) {
    const base = (name || "custom-theme").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    let candidate = base || "custom-theme";
    let counter = 1;
    while (existingIds.has(candidate)) {
      candidate = `${base || "custom-theme"}-${counter}`;
      counter += 1;
    }
    return candidate;
  }
  function colorStringToHex(value) {
    if (!value) return null;
    const text = String(value).trim();
    if (!text) return null;
    const hexMatch = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hexMatch) {
      const hex = hexMatch[0];
      if (hex.length === 4) {
        return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
      }
      return hex.toLowerCase();
    }
    const rgbMatch = text.match(/^rgba?\(([^)]+)\)$/i);
    if (rgbMatch) {
      const [r, g, b] = rgbMatch[1].split(",").map((part) => parseInt(part.trim(), 10));
      if ([r, g, b].every((component) => Number.isFinite(component) && component >= 0 && component <= 255)) {
        return `#${[r, g, b].map((component) => component.toString(16).padStart(2, "0")).join("")}`;
      }
    }
    return null;
  }
  function hexToRgbTuple(hex) {
    const normalized = colorStringToHex(hex);
    if (!normalized) return null;
    const value = normalized.replace("#", "");
    const r = parseInt(value.slice(0, 2), 16);
    const g = parseInt(value.slice(2, 4), 16);
    const b = parseInt(value.slice(4, 6), 16);
    return { r, g, b };
  }
  function hexToRgba(hex, alpha = 1) {
    const rgb = hexToRgbTuple(hex);
    if (!rgb) return null;
    const clampedAlpha = Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 1;
    return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${clampedAlpha})`;
  }
  function adjustHex(hex, amount) {
    const rgb = hexToRgbTuple(hex);
    if (!rgb) return null;
    const clamp = (x) => Math.max(0, Math.min(255, Math.round(x)));
    const adjusted = {
      r: clamp(rgb.r + (255 - rgb.r) * amount),
      g: clamp(rgb.g + (255 - rgb.g) * amount),
      b: clamp(rgb.b + (255 - rgb.b) * amount)
    };
    return `#${adjusted.r.toString(16).padStart(2, "0")}${adjusted.g.toString(16).padStart(2, "0")}${adjusted.b.toString(16).padStart(2, "0")}`;
  }
  function mixHexColors(colorA, colorB, weightA = 0.5) {
    const hexA = colorStringToHex(colorA);
    const hexB = colorStringToHex(colorB);
    if (!hexA || !hexB) return null;
    const rgbA = hexToRgbTuple(hexA);
    const rgbB = hexToRgbTuple(hexB);
    if (!rgbA || !rgbB) return null;
    const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));
    const ratioA = Number.isFinite(weightA) ? Math.max(0, Math.min(1, weightA)) : 0.5;
    const ratioB = 1 - ratioA;
    const r = clamp(rgbA.r * ratioA + rgbB.r * ratioB);
    const g = clamp(rgbA.g * ratioA + rgbB.g * ratioB);
    const b = clamp(rgbA.b * ratioA + rgbB.b * ratioB);
    return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
  }
  function normalizeTheme(theme) {
    if (!theme) return null;
    const aliases = Array.isArray(theme.aliases) ? theme.aliases : [];
    return {
      id: theme.id,
      name: theme.name || theme.id,
      icon: theme.icon || "bi-palette2",
      className: theme.className || "",
      aliases,
      variables: upgradeLegacyVariables(mergeThemeVariables({}, theme.variables || {})),
      isCustom: !!theme.isCustom
    };
  }
  function createThemeManager(options = {}) {
    const {
      button = null,
      icon = null,
      body = document.body,
      storage = window.localStorage,
      menuButton = null,
      modal = null,
      themeList = null,
      nameInput = null,
      colorGroups = [],
      saveButton = null,
      saveAsButton = null,
      resetButton = null,
      deleteButton = null,
      createButton = null,
      previewSwatch = null,
      diagramPresetSelect = null,
      attackTreePresetSelect = null,
      quickSelect: quickSelectElement = null
    } = options;
    const colorGroupElements = Array.from(colorGroups || []);
    const colorGroupMap = /* @__PURE__ */ new Map();
    colorGroupElements.forEach((group) => {
      const key = group?.dataset?.themeVariable;
      if (key) {
        colorGroupMap.set(key, group);
      }
    });
    let customThemes = loadCustomThemes(storage);
    let activeThemeId = normaliseStoredTheme(safeStorageGet(storage, STORAGE_KEYS.ACTIVE_THEME));
    let appliedThemeId = null;
    let editingThemeId = null;
    const allKnownClassNames = /* @__PURE__ */ new Set();
    DEFAULT_THEMES.forEach((theme) => {
      if (theme.className) allKnownClassNames.add(theme.className);
      (theme.aliases || []).forEach((alias) => allKnownClassNames.add(alias));
    });
    allKnownClassNames.add("light-theme");
    allKnownClassNames.add("theme-light");
    allKnownClassNames.add("theme-dark");
    allKnownClassNames.add("theme-system");
    let modalController = null;
    let currentDiagramPresets = [];
    let currentAttackTreePresets = [];
    let systemPreferenceMediaQuery = null;
    let systemPreferenceHandler = null;
    let systemPreferenceListenerAttached = false;
    function getBootstrapGlobal() {
      if (typeof window === "undefined") {
        return void 0;
      }
      return window.bootstrap;
    }
    function getDiagramPresetGroupForTheme(theme) {
      if (!theme) return null;
      if (theme.id && DIAGRAM_PRESET_GROUP_BY_THEME_ID[theme.id]) {
        return DIAGRAM_PRESET_GROUP_BY_THEME_ID[theme.id];
      }
      const aliasText = [theme.className || "", ...Array.isArray(theme.aliases) ? theme.aliases : []].join(" ").toLowerCase();
      if (aliasText.includes("bright") || aliasText.includes("light")) {
        return "bright";
      }
      if (aliasText.includes("dark")) {
        return "dark";
      }
      const variables = theme.variables || {};
      const baseHex = colorStringToHex(variables["--dark-bg"] || variables["--card-bg"] || "");
      const rgb = hexToRgbTuple(baseHex);
      if (rgb) {
        const luminance = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
        if (Number.isFinite(luminance)) {
          return luminance > 0.55 ? "bright" : "dark";
        }
      }
      return null;
    }
    function getSystemPreferredThemeId() {
      if (typeof window !== "undefined" && window.matchMedia) {
        try {
          const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
          return prefersDark.matches ? "dark" : "bright";
        } catch (err) {
          console.warn("[ThemeManager] Failed to detect system theme preference", err);
        }
      }
      return "dark";
    }
    function ensureSystemPreferenceMediaQuery() {
      if (typeof window === "undefined" || !window.matchMedia) {
        return null;
      }
      if (!systemPreferenceMediaQuery) {
        systemPreferenceMediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      }
      return systemPreferenceMediaQuery;
    }
    function attachSystemPreferenceListener() {
      const mediaQuery = ensureSystemPreferenceMediaQuery();
      if (!mediaQuery) return;
      if (!systemPreferenceHandler) {
        systemPreferenceHandler = () => {
          if (activeThemeId === "system") {
            applyTheme("system", { persist: false });
          }
        };
      }
      if (systemPreferenceListenerAttached) return;
      if (typeof mediaQuery.addEventListener === "function") {
        mediaQuery.addEventListener("change", systemPreferenceHandler);
      } else if (typeof mediaQuery.addListener === "function") {
        mediaQuery.addListener(systemPreferenceHandler);
      }
      systemPreferenceListenerAttached = true;
    }
    function detachSystemPreferenceListener() {
      if (!systemPreferenceListenerAttached) return;
      if (systemPreferenceMediaQuery && systemPreferenceHandler) {
        if (typeof systemPreferenceMediaQuery.removeEventListener === "function") {
          systemPreferenceMediaQuery.removeEventListener("change", systemPreferenceHandler);
        } else if (typeof systemPreferenceMediaQuery.removeListener === "function") {
          systemPreferenceMediaQuery.removeListener(systemPreferenceHandler);
        }
      }
      systemPreferenceListenerAttached = false;
    }
    function getDiagramPresetsForTheme(theme) {
      const group = getDiagramPresetGroupForTheme(theme);
      const seen = /* @__PURE__ */ new Set();
      const presets = [];
      const append = (entries = []) => {
        entries.forEach((preset) => {
          if (!preset || !preset.id || seen.has(preset.id)) return;
          presets.push(preset);
          seen.add(preset.id);
        });
      };
      if (group && DIAGRAM_THEME_PRESETS[group]) {
        append(DIAGRAM_THEME_PRESETS[group]);
      } else {
        Object.keys(DIAGRAM_THEME_PRESETS).forEach((key) => append(DIAGRAM_THEME_PRESETS[key]));
      }
      return presets;
    }
    function getAttackTreePresetGroupForTheme(theme) {
      if (!theme) return null;
      if (theme.id && ATTACK_TREE_PRESET_GROUP_BY_THEME_ID[theme.id]) {
        return ATTACK_TREE_PRESET_GROUP_BY_THEME_ID[theme.id];
      }
      const aliasText = [theme.className || "", ...Array.isArray(theme.aliases) ? theme.aliases : []].join(" ").toLowerCase();
      if (aliasText.includes("bright") || aliasText.includes("light")) {
        return "bright";
      }
      if (aliasText.includes("dark")) {
        return "dark";
      }
      const variables = theme.variables || {};
      const baseHex = colorStringToHex(variables["--attack-tree-edge-color"] || variables["--accent-color"] || "");
      const rgb = hexToRgbTuple(baseHex);
      if (rgb) {
        const luminance = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
        if (Number.isFinite(luminance)) {
          return luminance > 0.55 ? "bright" : "dark";
        }
      }
      return null;
    }
    function getAttackTreePresetsForTheme(theme) {
      const group = getAttackTreePresetGroupForTheme(theme);
      const seen = /* @__PURE__ */ new Set();
      const presets = [];
      const append = (entries = []) => {
        entries.forEach((preset) => {
          if (!preset || !preset.id || seen.has(preset.id)) return;
          presets.push(preset);
          seen.add(preset.id);
        });
      };
      if (group && ATTACK_TREE_THEME_PRESETS[group]) {
        append(ATTACK_TREE_THEME_PRESETS[group]);
      } else {
        Object.keys(ATTACK_TREE_THEME_PRESETS).forEach((key) => append(ATTACK_TREE_THEME_PRESETS[key]));
      }
      return presets;
    }
    function findMatchingPreset(values = {}, presets = [], keys = []) {
      if (!values || !keys || !keys.length) return null;
      const normalise = (value) => typeof value === "string" ? value.trim() : "";
      return presets.find((preset) => {
        if (!preset || !preset.variables) return false;
        return keys.every((key) => {
          const currentValue = normalise(values[key]);
          const presetValue = normalise(preset.variables[key]);
          return currentValue === presetValue;
        });
      }) || null;
    }
    function findMatchingDiagramPreset(values = {}, presets = []) {
      return findMatchingPreset(values, presets, DIAGRAM_VARIABLE_KEYS);
    }
    function findMatchingAttackTreePreset(values = {}, presets = []) {
      return findMatchingPreset(values, presets, ATTACK_TREE_VARIABLE_KEYS);
    }
    function syncDiagramPresetSelection(values = null) {
      if (!diagramPresetSelect || !diagramPresetSelect.options) return;
      if (!currentDiagramPresets.length) {
        diagramPresetSelect.value = "";
        return;
      }
      const workingValues = values || collectFormValues();
      const match = findMatchingDiagramPreset(workingValues, currentDiagramPresets);
      const desiredValue = match ? match.id : "";
      if (diagramPresetSelect.value !== desiredValue) {
        diagramPresetSelect.value = desiredValue;
      }
    }
    function syncAttackTreePresetSelection(values = null) {
      if (!attackTreePresetSelect || !attackTreePresetSelect.options) return;
      if (!currentAttackTreePresets.length) {
        attackTreePresetSelect.value = "";
        return;
      }
      const workingValues = values || collectFormValues();
      const match = findMatchingAttackTreePreset(workingValues, currentAttackTreePresets);
      const desiredValue = match ? match.id : "";
      if (attackTreePresetSelect.value !== desiredValue) {
        attackTreePresetSelect.value = desiredValue;
      }
    }
    function applyDiagramPresetToForm(preset) {
      if (!preset || !preset.variables) return;
      DIAGRAM_VARIABLE_KEYS.forEach((key) => {
        if (!colorGroupMap.has(key)) return;
        if (!Object.prototype.hasOwnProperty.call(preset.variables, key)) return;
        setGroupValue(colorGroupMap.get(key), preset.variables[key]);
      });
      updatePreviewFromForm();
    }
    function applyAttackTreePresetToForm(preset) {
      if (!preset || !preset.variables) return;
      ATTACK_TREE_VARIABLE_KEYS.forEach((key) => {
        if (!colorGroupMap.has(key)) return;
        if (!Object.prototype.hasOwnProperty.call(preset.variables, key)) return;
        setGroupValue(colorGroupMap.get(key), preset.variables[key]);
      });
      updatePreviewFromForm();
    }
    function updateDiagramPresetOptions(theme) {
      if (!diagramPresetSelect) return;
      const presets = getDiagramPresetsForTheme(theme);
      currentDiagramPresets = presets;
      diagramPresetSelect.innerHTML = "";
      if (!presets.length) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No diagram presets available";
        diagramPresetSelect.appendChild(option);
        diagramPresetSelect.disabled = true;
        diagramPresetSelect.value = "";
        return;
      }
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Choose diagram preset\u2026";
      diagramPresetSelect.appendChild(placeholder);
      presets.forEach((preset) => {
        const option = document.createElement("option");
        option.value = preset.id;
        option.textContent = preset.name;
        if (preset.description) {
          option.title = preset.description;
        }
        diagramPresetSelect.appendChild(option);
      });
      diagramPresetSelect.disabled = false;
      syncDiagramPresetSelection(collectFormValues());
    }
    function updateAttackTreePresetOptions(theme) {
      if (!attackTreePresetSelect) return;
      const presets = getAttackTreePresetsForTheme(theme);
      currentAttackTreePresets = presets;
      attackTreePresetSelect.innerHTML = "";
      if (!presets.length) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No attack tree presets available";
        attackTreePresetSelect.appendChild(option);
        attackTreePresetSelect.disabled = true;
        attackTreePresetSelect.value = "";
        return;
      }
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "Choose attack tree preset\u2026";
      attackTreePresetSelect.appendChild(placeholder);
      presets.forEach((preset) => {
        const option = document.createElement("option");
        option.value = preset.id;
        option.textContent = preset.name;
        if (preset.description) {
          option.title = preset.description;
        }
        attackTreePresetSelect.appendChild(option);
      });
      attackTreePresetSelect.disabled = false;
      syncAttackTreePresetSelection(collectFormValues());
    }
    function ensureModalController() {
      if (!modal) {
        return null;
      }
      if (modalController) {
        return modalController;
      }
      const bootstrapGlobal = getBootstrapGlobal();
      if (!bootstrapGlobal || !bootstrapGlobal.Modal) {
        return null;
      }
      if (typeof bootstrapGlobal.Modal.getOrCreateInstance === "function") {
        modalController = bootstrapGlobal.Modal.getOrCreateInstance(modal, { focus: true });
      } else {
        modalController = new bootstrapGlobal.Modal(modal, { focus: true });
      }
      return modalController;
    }
    function getAllThemes() {
      const overrides = customThemes || {};
      const defaults = DEFAULT_THEMES.map((theme) => {
        const override = overrides[theme.id];
        if (override) {
          const normalizedOverride = normalizeTheme(override);
          return {
            ...theme,
            name: normalizedOverride.name || theme.name,
            icon: normalizedOverride.icon || theme.icon,
            className: normalizedOverride.className || theme.className,
            aliases: normalizedOverride.aliases && normalizedOverride.aliases.length > 0 ? normalizedOverride.aliases : theme.aliases,
            variables: mergeThemeVariables(theme.variables, normalizedOverride.variables),
            isDefault: true,
            isOverride: true,
            isCustom: !!normalizedOverride.isCustom
          };
        }
        return { ...theme, isDefault: true, isOverride: false, isCustom: false };
      });
      const customOnly = Object.keys(overrides).filter((id) => !DEFAULT_THEME_MAP.has(id)).map((id) => ({ ...normalizeTheme(overrides[id]), isDefault: false, isOverride: false, isCustom: true })).sort((a, b) => a.name.localeCompare(b.name));
      return [...defaults, ...customOnly];
    }
    function getThemeById(id) {
      if (!id) return null;
      const defaults = DEFAULT_THEME_MAP.get(id);
      const override = customThemes[id];
      if (defaults) {
        if (override) {
          const normalizedOverride = normalizeTheme(override);
          return {
            ...defaults,
            name: normalizedOverride.name || defaults.name,
            icon: normalizedOverride.icon || defaults.icon,
            className: normalizedOverride.className || defaults.className,
            aliases: normalizedOverride.aliases && normalizedOverride.aliases.length > 0 ? normalizedOverride.aliases : defaults.aliases,
            variables: mergeThemeVariables(defaults.variables, normalizedOverride.variables),
            isDefault: true,
            isOverride: true,
            isCustom: !!normalizedOverride.isCustom
          };
        }
        return { ...defaults, isDefault: true, isOverride: false, isCustom: false };
      }
      if (override) {
        return { ...normalizeTheme(override), isDefault: false, isOverride: false, isCustom: true };
      }
      return null;
    }
    function clearInlineVariables() {
      THEME_VARIABLE_KEYS.forEach((key) => {
        body.style.removeProperty(key);
      });
      Object.keys(LEGACY_VARIABLE_MAPPINGS).forEach((legacyKey) => {
        body.style.removeProperty(legacyKey);
      });
      body.style.removeProperty("--bs-primary");
      body.style.removeProperty("--bs-primary-rgb");
      body.style.removeProperty("--bs-link-color");
      body.style.removeProperty("--bs-link-hover-color");
      body.style.removeProperty("--theme-quickselect-bg");
      body.style.removeProperty("--theme-quickselect-color");
      body.style.removeProperty("--theme-quickselect-border");
      body.style.removeProperty("--theme-quickselect-focus");
      body.style.removeProperty("--theme-quickselect-option-bg");
      body.style.removeProperty("--theme-quickselect-option-color");
    }
    function getThemeVariableValue(variables, key) {
      const value = variables && typeof variables[key] === "string" ? variables[key].trim() : "";
      if (value) return value;
      if (!body || typeof window === "undefined" || !window.getComputedStyle) return "";
      try {
        const computed = window.getComputedStyle(body).getPropertyValue(key);
        return computed ? computed.trim() : "";
      } catch (_) {
        return "";
      }
    }
    function applyProjectPillVariablesFromTheme(variables = {}) {
      if (!body) return;
      const accent = getThemeVariableValue(variables, "--accent-color");
      const accentHover = getThemeVariableValue(variables, "--accent-hover") || accent;
      const accentContrast = getThemeVariableValue(variables, "--accent-contrast-color");
      const hasCustomBg = Object.prototype.hasOwnProperty.call(variables, "--project-pill-bg");
      const hasCustomColor = Object.prototype.hasOwnProperty.call(variables, "--project-pill-color");
      const hasCustomShadow = Object.prototype.hasOwnProperty.call(variables, "--project-pill-shadow");
      const hasCustomIndicator = Object.prototype.hasOwnProperty.call(variables, "--project-pill-indicator");
      const hasCustomRing = Object.prototype.hasOwnProperty.call(variables, "--project-pill-indicator-ring");
      if (!hasCustomBg) {
        if (accent && accentHover) {
          body.style.setProperty("--project-pill-bg", `linear-gradient(135deg, ${accent}, ${accentHover})`);
        } else if (accent) {
          body.style.setProperty("--project-pill-bg", accent);
        } else {
          body.style.removeProperty("--project-pill-bg");
        }
      }
      if (!hasCustomColor) {
        if (accentContrast) {
          body.style.setProperty("--project-pill-color", accentContrast);
        } else {
          body.style.removeProperty("--project-pill-color");
        }
      }
      const accentHex = colorStringToHex(accent);
      if (!hasCustomShadow) {
        const shadowColor = accentHex ? hexToRgba(accentHex, 0.2) : null;
        if (shadowColor) {
          body.style.setProperty("--project-pill-shadow", shadowColor);
        } else {
          body.style.removeProperty("--project-pill-shadow");
        }
      }
      if (!hasCustomIndicator) {
        const indicatorHex = accentHex ? mixHexColors(accentHex, "#ffffff", 0.25) : null;
        if (indicatorHex) {
          body.style.setProperty("--project-pill-indicator", indicatorHex);
        } else {
          body.style.removeProperty("--project-pill-indicator");
        }
      }
      if (!hasCustomRing) {
        const ringColor = accentHex ? hexToRgba(accentHex, 0.2) : null;
        if (ringColor) {
          body.style.setProperty("--project-pill-indicator-ring", ringColor);
        } else {
          body.style.removeProperty("--project-pill-indicator-ring");
        }
      }
    }
    function applyBootstrapAccent(accentColor) {
      const hex = colorStringToHex(accentColor);
      if (!hex) return;
      body.style.setProperty("--bs-primary", hex);
      body.style.setProperty("--bs-link-color", hex);
      const rgb = hexToRgbTuple(hex);
      if (rgb) {
        body.style.setProperty("--bs-primary-rgb", `${rgb.r}, ${rgb.g}, ${rgb.b}`);
      }
      const hover = adjustHex(hex, -0.15);
      if (hover) {
        body.style.setProperty("--bs-link-hover-color", hover);
      }
    }
    function updateToggleIcon(theme) {
      if (!icon) return;
      const candidates = ["bi-moon", "bi-sun", "bi-stars", "bi-lightning-charge", "bi-rocket-takeoff", "bi-tree-fill", "bi-palette2"];
      icon.classList.remove(...candidates);
      icon.classList.add(theme?.icon || "bi-palette2");
    }
    function applyTheme(themeId, { persist = true } = {}) {
      const candidateId = normaliseStoredTheme(themeId);
      const isSystem = candidateId === "system";
      const resolvedId = isSystem ? getSystemPreferredThemeId() : candidateId;
      const theme = getThemeById(resolvedId) || getThemeById("dark");
      if (!theme) return;
      const classesToRemove = new Set(allKnownClassNames);
      getAllThemes().forEach((t) => {
        if (t.className) classesToRemove.add(t.className);
        (t.aliases || []).forEach((alias) => classesToRemove.add(alias));
      });
      body.classList.remove(...classesToRemove);
      const themeClasses = [];
      if (theme.className) themeClasses.push(theme.className);
      if (Array.isArray(theme.aliases)) themeClasses.push(...theme.aliases);
      if (themeClasses.length > 0) {
        body.classList.add(...themeClasses);
      }
      clearInlineVariables();
      const variables = theme.variables || {};
      Object.keys(variables).forEach((key) => {
        const value = variables[key];
        if (typeof value === "string" && value.trim() !== "") {
          body.style.setProperty(key, value);
        }
      });
      applyProjectPillVariablesFromTheme(variables);
      if (!theme.className) {
        body.classList.add("theme-dark");
      }
      applyBootstrapAccent(variables["--accent-color"]);
      const accentHex = colorStringToHex(variables["--accent-color"] || "#3A7A74");
      const baseBg = theme.id === "bright" ? "#ffffff" : "#141b2f";
      const quickBg = accentHex ? mixHexColors(accentHex, baseBg, theme.id === "bright" ? 0.18 : 0.38) : baseBg;
      const quickColor = theme.id === "bright" ? "#152032" : "#f8fafc";
      const quickBorder = accentHex ? mixHexColors(accentHex, theme.id === "bright" ? "#9ca3af" : "#2f3b4f", theme.id === "bright" ? 0.28 : 0.45) : theme.id === "bright" ? "#cbd5e1" : "#3f4c61";
      const quickFocus = accentHex ? hexToRgba(accentHex, theme.id === "bright" ? 0.22 : 0.32) : theme.id === "bright" ? "rgba(29, 78, 216, 0.18)" : "rgba(58, 122, 116, 0.32)";
      const optionBg = theme.id === "bright" ? "#ffffff" : "#1f2937";
      const optionColor = theme.id === "bright" ? "#1f2937" : "#f8fafc";
      body.style.setProperty("--theme-quickselect-bg", quickBg);
      body.style.setProperty("--theme-quickselect-color", quickColor);
      body.style.setProperty("--theme-quickselect-border", quickBorder);
      body.style.setProperty("--theme-quickselect-focus", quickFocus);
      body.style.setProperty("--theme-quickselect-option-bg", optionBg);
      body.style.setProperty("--theme-quickselect-option-color", optionColor);
      updateToggleIcon(isSystem ? AUTO_THEME : theme);
      activeThemeId = isSystem ? "system" : theme.id;
      appliedThemeId = theme.id;
      if (persist && storage) {
        safeStorageSet(storage, STORAGE_KEYS.ACTIVE_THEME, activeThemeId);
      }
      renderThemeList();
      renderQuickSelect();
      if (isSystem) {
        attachSystemPreferenceListener();
      } else {
        detachSystemPreferenceListener();
      }
      emitThemeChange(theme);
      return theme;
    }
    function cycleTheme() {
      const themes = getAllThemes();
      if (themes.length === 0) return;
      const currentIndex = themes.findIndex((theme) => theme.id === activeThemeId);
      const nextIndex = currentIndex >= 0 ? (currentIndex + 1) % themes.length : 0;
      const nextTheme = themes[nextIndex];
      applyTheme(nextTheme.id);
    }
    function setGroupValue(group, value) {
      if (!group) return;
      const textInput = group.querySelector(".theme-color-text");
      const colorInput = group.querySelector(".theme-color-picker");
      if (textInput) {
        textInput.value = typeof value === "string" ? value : "";
      }
      if (colorInput) {
        const hex = colorStringToHex(value) || "#000000";
        colorInput.value = hex;
      }
    }
    function readGroupValue(group) {
      if (!group) return "";
      const textInput = group.querySelector(".theme-color-text");
      if (!textInput) return "";
      return textInput.value.trim();
    }
    function populateForm(theme) {
      if (!theme) return;
      if (nameInput) {
        nameInput.value = theme.name || "";
      }
      const variables = theme.variables || {};
      colorGroupElements.forEach((group) => {
        const key = group?.dataset?.themeVariable;
        if (!key) return;
        setGroupValue(group, variables[key] || "");
      });
      updatePreview(theme.variables);
      updateDiagramPresetOptions(theme);
      updateAttackTreePresetOptions(theme);
      updateFormButtons(theme);
    }
    function collectFormValues() {
      const result = {};
      colorGroupElements.forEach((group) => {
        const key = group?.dataset?.themeVariable;
        if (!key) return;
        const value = readGroupValue(group);
        if (value) {
          result[key] = value;
        }
      });
      return result;
    }
    function updatePreview(values) {
      if (!previewSwatch) return;
      const chips = previewSwatch.querySelectorAll(".preview-chip");
      const accent = values?.["--accent-color"] || "#3A7A74";
      const heading = values?.["--heading-color"] || "#62ffd2";
      if (chips[0]) chips[0].style.background = accent;
      if (chips[1]) chips[1].style.background = heading;
    }
    function updatePreviewFromForm() {
      const currentValues = collectFormValues();
      updatePreview(currentValues);
      syncDiagramPresetSelection(currentValues);
      syncAttackTreePresetSelection(currentValues);
    }
    function updateFormButtons(theme) {
      const themeId = theme?.id;
      const isDefault = !!theme?.isDefault;
      const hasStoredEntry = themeId ? !!customThemes[themeId] : false;
      if (deleteButton) {
        deleteButton.disabled = !themeId || isDefault || !hasStoredEntry;
      }
      if (resetButton) {
        if (!themeId) {
          resetButton.disabled = true;
        } else if (isDefault) {
          resetButton.disabled = !hasStoredEntry;
        } else {
          resetButton.disabled = !hasStoredEntry;
        }
      }
      if (saveButton) {
        saveButton.disabled = !themeId;
      }
      if (saveAsButton) {
        saveAsButton.disabled = false;
      }
    }
    function startEditTheme(themeId) {
      const targetId = themeId === "system" ? getSystemPreferredThemeId() : themeId;
      const theme = getThemeById(targetId);
      if (!theme) return;
      editingThemeId = theme.id;
      populateForm(theme);
      renderThemeList();
    }
    function startCreateTheme(baseId = activeThemeId) {
      const effectiveBaseId = baseId === "system" ? getSystemPreferredThemeId() : baseId;
      const baseTheme = getThemeById(effectiveBaseId) || getThemeById("dark");
      editingThemeId = null;
      if (nameInput) {
        nameInput.value = "";
      }
      const variables = baseTheme?.variables || {};
      colorGroupElements.forEach((group) => {
        const key = group?.dataset?.themeVariable;
        if (!key) return;
        setGroupValue(group, variables[key] || "");
      });
      updatePreview(variables);
      updateDiagramPresetOptions({ ...baseTheme || {}, variables });
      updateAttackTreePresetOptions({ ...baseTheme || {}, variables });
      updateFormButtons(null);
      renderThemeList();
    }
    function getQuickSelectThemes() {
      return [AUTO_THEME, ...getAllThemes()];
    }
    function renderQuickSelect() {
      if (!quickSelectElement) return;
      const themes = getQuickSelectThemes();
      const selectedId = activeThemeId === "system" ? "system" : activeThemeId || appliedThemeId;
      quickSelectElement.innerHTML = "";
      let hasSelection = false;
      themes.forEach((theme) => {
        if (!theme || !theme.id) return;
        const option = document.createElement("option");
        option.value = theme.id;
        option.textContent = theme.name;
        if (theme.id === selectedId) {
          option.selected = true;
          hasSelection = true;
        }
        quickSelectElement.appendChild(option);
      });
      if (hasSelection) {
        quickSelectElement.value = selectedId;
      } else if (themes.length) {
        quickSelectElement.value = themes[0].id;
      }
    }
    function renderThemeList() {
      renderQuickSelect();
      if (!themeList) return;
      const themes = getAllThemes();
      themeList.innerHTML = "";
      const highlightId = editingThemeId || (activeThemeId === "system" ? appliedThemeId : activeThemeId);
      themes.forEach((theme) => {
        const item = document.createElement("div");
        item.className = "list-group-item list-group-item-action d-flex justify-content-between align-items-center gap-2";
        item.dataset.themeId = theme.id;
        if (theme.id === highlightId) {
          item.classList.add("active");
        }
        const left = document.createElement("div");
        left.className = "d-flex align-items-center gap-2";
        const iconEl = document.createElement("i");
        iconEl.className = `bi ${theme.icon || "bi-palette2"}`;
        left.appendChild(iconEl);
        const nameEl = document.createElement("span");
        nameEl.textContent = theme.name;
        left.appendChild(nameEl);
        if (theme.isOverride || !theme.isDefault && theme.isCustom) {
          const badge = document.createElement("span");
          badge.className = "badge rounded-pill";
          badge.textContent = theme.isOverride ? "Override" : "Custom";
          left.appendChild(badge);
        }
        item.appendChild(left);
        const applyBtn = document.createElement("button");
        applyBtn.type = "button";
        applyBtn.className = "btn btn-sm btn-outline-primary";
        applyBtn.dataset.action = "apply";
        applyBtn.dataset.themeId = theme.id;
        applyBtn.innerHTML = '<i class="bi bi-check2-circle me-1"></i>Use';
        item.appendChild(applyBtn);
        themeList.appendChild(item);
      });
    }
    function saveTheme() {
      const targetId = editingThemeId || activeThemeId;
      const baseTheme = getThemeById(targetId);
      if (!baseTheme) return;
      const nameValue = nameInput ? nameInput.value.trim() : baseTheme.name;
      const variables = collectFormValues();
      const entry = {
        id: baseTheme.id,
        name: nameValue || baseTheme.name,
        icon: baseTheme.icon,
        className: baseTheme.className,
        aliases: baseTheme.aliases,
        variables,
        isCustom: baseTheme.isCustom || !baseTheme.isDefault
      };
      customThemes = {
        ...customThemes,
        [baseTheme.id]: entry
      };
      if (!baseTheme.isDefault) {
        entry.isCustom = true;
      }
      saveCustomThemes(storage, customThemes);
      renderThemeList();
      startEditTheme(baseTheme.id);
      applyTheme(baseTheme.id);
    }
    function saveThemeAsNew() {
      const nameValue = nameInput ? nameInput.value.trim() : "";
      const themes = getAllThemes();
      const existingIds = new Set(themes.map((theme) => theme.id));
      const newId = sanitizeThemeId(nameValue, existingIds);
      const variables = collectFormValues();
      const entry = {
        id: newId,
        name: nameValue || `Custom Theme ${existingIds.size + 1}`,
        icon: "bi-palette2",
        className: "",
        aliases: [],
        variables,
        isCustom: true
      };
      customThemes = {
        ...customThemes,
        [newId]: entry
      };
      saveCustomThemes(storage, customThemes);
      renderThemeList();
      startEditTheme(newId);
      applyTheme(newId);
    }
    function resetTheme() {
      if (!editingThemeId) {
        startCreateTheme();
        return;
      }
      const isDefault = DEFAULT_THEME_MAP.has(editingThemeId);
      if (isDefault && customThemes[editingThemeId]) {
        const updated = { ...customThemes };
        delete updated[editingThemeId];
        customThemes = updated;
        saveCustomThemes(storage, customThemes);
        const base = getThemeById(editingThemeId);
        populateForm(base);
        renderThemeList();
        applyTheme(editingThemeId);
      } else if (!isDefault && customThemes[editingThemeId]) {
        const theme = getThemeById(editingThemeId);
        populateForm(theme);
      }
    }
    function deleteTheme() {
      if (!editingThemeId) return;
      if (DEFAULT_THEME_MAP.has(editingThemeId)) {
        return;
      }
      if (!customThemes[editingThemeId]) return;
      const updated = { ...customThemes };
      delete updated[editingThemeId];
      customThemes = updated;
      saveCustomThemes(storage, customThemes);
      const fallback = getThemeById("dark");
      startEditTheme(fallback.id);
      applyTheme(fallback.id);
    }
    function attachEventHandlers() {
      if (button) {
        button.addEventListener("click", cycleTheme);
        try {
          button.dataset.themeManagerBound = "true";
        } catch (_) {
        }
      }
      if (menuButton) {
        menuButton.addEventListener("click", () => {
          const controller = ensureModalController();
          if (!controller) {
            return;
          }
          renderThemeList();
          if (editingThemeId) {
            startEditTheme(editingThemeId);
          } else {
            startEditTheme(activeThemeId);
          }
          controller.show();
        });
      }
      if (themeList) {
        themeList.addEventListener("click", (event) => {
          const applyBtn = event.target.closest('[data-action="apply"]');
          if (applyBtn) {
            const themeId = applyBtn.dataset.themeId;
            applyTheme(themeId);
            const controller = ensureModalController();
            if (controller) {
              controller.hide();
            }
            return;
          }
          const item = event.target.closest(".list-group-item");
          if (item && item.dataset.themeId) {
            startEditTheme(item.dataset.themeId);
          }
        });
      }
      if (quickSelectElement) {
        quickSelectElement.addEventListener("change", (event) => {
          const selectedValue = normaliseStoredTheme(event.target.value || "");
          if (selectedValue) {
            applyTheme(selectedValue);
          }
        });
      }
      if (colorGroupElements.length > 0) {
        colorGroupElements.forEach((group) => {
          const colorInput = group.querySelector(".theme-color-picker");
          const textInput = group.querySelector(".theme-color-text");
          if (colorInput && textInput) {
            colorInput.addEventListener("input", () => {
              textInput.value = colorInput.value;
              updatePreviewFromForm();
            });
            textInput.addEventListener("input", () => {
              const hex = colorStringToHex(textInput.value);
              if (hex) {
                colorInput.value = hex;
              }
              updatePreviewFromForm();
            });
          } else if (textInput) {
            textInput.addEventListener("input", updatePreviewFromForm);
          }
        });
      }
      if (diagramPresetSelect) {
        diagramPresetSelect.addEventListener("change", () => {
          const selectedId = diagramPresetSelect.value;
          const preset = currentDiagramPresets.find((entry) => entry.id === selectedId);
          if (preset) {
            applyDiagramPresetToForm(preset);
          } else {
            updatePreviewFromForm();
          }
        });
      }
      if (attackTreePresetSelect) {
        attackTreePresetSelect.addEventListener("change", () => {
          const selectedId = attackTreePresetSelect.value;
          const preset = currentAttackTreePresets.find((entry) => entry.id === selectedId);
          if (preset) {
            applyAttackTreePresetToForm(preset);
          } else {
            updatePreviewFromForm();
          }
        });
      }
      if (saveButton) {
        saveButton.addEventListener("click", (event) => {
          event.preventDefault();
          saveTheme();
        });
      }
      if (saveAsButton) {
        saveAsButton.addEventListener("click", (event) => {
          event.preventDefault();
          saveThemeAsNew();
        });
      }
      if (resetButton) {
        resetButton.addEventListener("click", (event) => {
          event.preventDefault();
          resetTheme();
        });
      }
      if (deleteButton) {
        deleteButton.addEventListener("click", (event) => {
          event.preventDefault();
          deleteTheme();
        });
      }
      if (createButton) {
        createButton.addEventListener("click", (event) => {
          event.preventDefault();
          startCreateTheme();
        });
      }
    }
    function initialise() {
      ensureModalController();
      const theme = applyTheme(activeThemeId);
      if (!theme) {
        applyTheme("dark");
      }
      attachEventHandlers();
      renderQuickSelect();
      if (modal) {
        modal.addEventListener("shown.bs.modal", () => {
          const targetId = editingThemeId || activeThemeId;
          startEditTheme(targetId);
        });
      }
    }
    return {
      applyTheme,
      cycleTheme,
      initialise,
      startEditTheme,
      startCreateTheme,
      getAllThemes
    };
  }

  // js/iec-functional-tool.mjs
  var DEFAULT_DATA_URL = "/iec-tr-60601-4-5";
  var STORAGE_VERSION = "v2";
  var STORAGE_KEY = `iec-tr-60601-4-5::checks::${STORAGE_VERSION}`;
  var COMPONENT_STORAGE_KEY = `iec-tr-60601-4-5::components::${STORAGE_VERSION}`;
  var COMPONENT_TYPES = ["EDR", "HDR", "NDR", "SAR"];
  var COMPONENT_TYPE_SET = new Set(COMPONENT_TYPES);
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
  function baseKey(categoryId, baseId) {
    return `${categoryId || "category"}::${baseId || "base"}`;
  }
  function entryKey(categoryId, baseId, entryId) {
    return `${categoryId || "category"}::${baseId || "base"}::${entryId || "entry"}`;
  }
  function queryDataElement(root, attribute, value) {
    if (!root || value == null) return null;
    const attrName = String(attribute);
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
      try {
        return root.querySelector(`[${attrName}="${CSS.escape(String(value))}"]`);
      } catch (err) {
        console.warn("[Security Capability Level Tool] Failed to query selector", attrName, value, err);
      }
    }
    const candidates = root.querySelectorAll(`[${attrName}]`);
    for (const candidate of candidates) {
      if (candidate.getAttribute(attrName) === String(value)) {
        return candidate;
      }
    }
    return null;
  }
  function normaliseBoolean(value) {
    return value === true || value === "true" || value === 1;
  }
  function createIecFunctionalTool(options = {}) {
    const {
      runtime = {},
      dataUrl = DEFAULT_DATA_URL,
      modal: providedModal = document.getElementById("iecFunctionalModal")
    } = options;
    const { showError, showSuccess } = runtime;
    if (!providedModal) {
      console.warn("[Security Capability Level Tool] Modal element not found; skipping initialisation.");
      return null;
    }
    const modal = providedModal;
    const requirementsContainer = modal.querySelector("[data-iec-requirements]");
    const loadingIndicator = modal.querySelector("[data-iec-loading]");
    const statusEl = modal.querySelector("[data-iec-status]");
    const vectorEl = modal.querySelector("[data-iec-vector]");
    const categorySummaryEl = modal.querySelector("[data-iec-category-summary]");
    const filterSelect = modal.querySelector("[data-iec-filter]");
    const componentInputs = modal.querySelectorAll("[data-iec-component]");
    const componentInputsList = Array.from(componentInputs || []);
    const exportBtn = modal.querySelector("[data-iec-export]");
    const resetBtn = modal.querySelector("[data-iec-reset]");
    const copyBtn = modal.querySelector("[data-iec-copy]");
    const state = {
      dataset: null,
      initialised: false,
      loading: false,
      filter: "all",
      dataPromise: null,
      lastEvaluation: null,
      selections: /* @__PURE__ */ new Map(),
      componentTypes: new Set(COMPONENT_TYPES)
    };
    function loadSelections() {
      try {
        const raw = window.localStorage ? window.localStorage.getItem(STORAGE_KEY) : null;
        if (!raw) {
          state.selections = /* @__PURE__ */ new Map();
          return;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") {
          state.selections = /* @__PURE__ */ new Map();
          return;
        }
        const map = /* @__PURE__ */ new Map();
        Object.entries(parsed).forEach(([key, value]) => {
          if (normaliseBoolean(value)) {
            map.set(String(key), true);
          }
        });
        state.selections = map;
      } catch (err) {
        console.warn("[Security Capability Level Tool] Failed to load saved selections:", err);
        state.selections = /* @__PURE__ */ new Map();
      }
    }
    function saveSelections() {
      try {
        if (!window.localStorage) return;
        const entries = {};
        state.selections.forEach((value, key) => {
          if (value) entries[key] = true;
        });
        const keys = Object.keys(entries);
        if (keys.length) {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        } else {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      } catch (err) {
        console.warn("[Security Capability Level Tool] Failed to save selections:", err);
      }
    }
    function loadComponentSelections() {
      try {
        if (!window.localStorage) {
          state.componentTypes = new Set(COMPONENT_TYPES);
          return;
        }
        const raw = window.localStorage.getItem(COMPONENT_STORAGE_KEY);
        if (!raw) {
          state.componentTypes = new Set(COMPONENT_TYPES);
          return;
        }
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          state.componentTypes = new Set(COMPONENT_TYPES);
          return;
        }
        const selected = parsed.map((value) => String(value || "").toUpperCase()).filter((value) => COMPONENT_TYPE_SET.has(value));
        state.componentTypes = new Set(selected);
      } catch (err) {
        console.warn("[Security Capability Level Tool] Failed to load component selections:", err);
        state.componentTypes = new Set(COMPONENT_TYPES);
      }
    }
    function saveComponentSelections() {
      try {
        if (!window.localStorage) return;
        const values = Array.from(state.componentTypes).filter((value) => COMPONENT_TYPE_SET.has(value)).sort();
        window.localStorage.setItem(COMPONENT_STORAGE_KEY, JSON.stringify(values));
      } catch (err) {
        console.warn("[Security Capability Level Tool] Failed to save component selections:", err);
      }
    }
    function updateComponentInputs() {
      if (!componentInputsList.length) return;
      componentInputsList.forEach((input) => {
        const type = String(input.value || "").toUpperCase();
        const checked = state.componentTypes.has(type);
        if (input.checked !== checked) {
          input.checked = checked;
        }
        const wrapper = input.closest("[data-iec-component-item]");
        if (wrapper) {
          wrapper.classList.toggle("active", checked);
        }
      });
    }
    function isEntryApplicable(entry) {
      if (!entry || !entry.type) return true;
      const type = String(entry.type).toUpperCase();
      if (COMPONENT_TYPE_SET.has(type)) {
        return state.componentTypes.has(type);
      }
      return true;
    }
    loadSelections();
    loadComponentSelections();
    updateComponentInputs();
    function showLoading() {
      state.loading = true;
      if (loadingIndicator) loadingIndicator.classList.remove("d-none");
      if (requirementsContainer) requirementsContainer.classList.add("d-none");
      if (statusEl) {
        statusEl.classList.remove("text-danger");
        statusEl.classList.add("text-muted");
        statusEl.textContent = "Loading Security Capability Level foundational requirements\u2026";
      }
    }
    function hideLoading() {
      state.loading = false;
      if (loadingIndicator) loadingIndicator.classList.add("d-none");
      if (requirementsContainer) requirementsContainer.classList.remove("d-none");
    }
    function handleLoadError(err) {
      hideLoading();
      if (statusEl) {
        statusEl.classList.remove("text-muted");
        statusEl.classList.add("text-danger");
        statusEl.textContent = err && err.message ? String(err.message) : "Failed to load foundational requirements.";
      }
      if (showError) {
        showError(err && err.message ? err.message : "Failed to load Security Capability Level dataset");
      } else {
        console.error("[Security Capability Level Tool] Load error:", err);
      }
    }
    async function fetchDataset(force = false) {
      if (state.dataset && !force) return state.dataset;
      if (state.dataPromise && !force) return state.dataPromise;
      state.dataPromise = fetch(dataUrl, {
        headers: { Accept: "application/json" }
      }).then(async (response) => {
        if (!response.ok) {
          const message = `Failed to load dataset (${response.status})`;
          throw new Error(message);
        }
        return response.json();
      }).then((data) => {
        if (!data || typeof data !== "object" || !Array.isArray(data.categories)) {
          throw new Error("Dataset format not recognised.");
        }
        state.dataset = data;
        state.dataPromise = null;
        return data;
      }).catch((err) => {
        state.dataPromise = null;
        throw err;
      });
      return state.dataPromise;
    }
    function isEntryImplemented(entryKeyValue) {
      return state.selections.has(entryKeyValue);
    }
    function evaluateBase(categoryId, base) {
      const baseKeyValue = baseKey(categoryId, base.baseId);
      const entryStates = base.entries.map((entry) => {
        const entryKeyValue = entryKey(categoryId, base.baseId, entry.id);
        const applicable = isEntryApplicable(entry);
        const implemented = applicable && isEntryImplemented(entryKeyValue);
        const requiredLevels = Array.isArray(entry.levels) ? entry.levels.map((flag) => flag === 1) : [false, false, false, false];
        const pendingLevels = [];
        if (applicable) {
          requiredLevels.forEach((flag, index) => {
            if (flag && !implemented) pendingLevels.push(index + 1);
          });
        }
        return {
          key: entryKeyValue,
          entry,
          implemented,
          requiredLevels,
          pendingLevels,
          applicable
        };
      });
      let achievedLevel = 0;
      for (let level = 4; level >= 1; level -= 1) {
        let meetsLevel = true;
        for (const stateEntry of entryStates) {
          if (!stateEntry.applicable) continue;
          const requiredUpToLevel = stateEntry.requiredLevels.slice(0, level).some(Boolean);
          if (requiredUpToLevel && !stateEntry.implemented) {
            meetsLevel = false;
            break;
          }
        }
        if (meetsLevel) {
          achievedLevel = level;
          break;
        }
      }
      const applicableEntries = entryStates.filter(
        (stateEntry) => stateEntry.applicable && stateEntry.requiredLevels.some(Boolean)
      );
      const implementedCount = applicableEntries.filter((stateEntry) => stateEntry.implemented).length;
      return {
        key: baseKeyValue,
        base,
        level: achievedLevel,
        implemented: implementedCount,
        total: applicableEntries.length,
        entryStates
      };
    }
    function computeEvaluation(dataset) {
      const categories = [];
      const baseMap = /* @__PURE__ */ new Map();
      const entryMap = /* @__PURE__ */ new Map();
      let totalEntries = 0;
      let implementedEntries = 0;
      dataset.categories.forEach((category) => {
        const categoryId = category.id || category.name || "";
        const categoryName = category.name || categoryId;
        const shortName = category.shortName || categoryId;
        const baseSummaries = [];
        let categoryLevel = null;
        category.requirements.forEach((base) => {
          const summary = evaluateBase(categoryId, base);
          baseSummaries.push({
            key: summary.key,
            baseId: base.baseId,
            title: base.title,
            description: base.description,
            maxLevel: base.maxLevel || 0,
            level: summary.level,
            implemented: summary.implemented,
            total: summary.total
          });
          baseMap.set(summary.key, summary);
          summary.entryStates.forEach((entryState) => {
            entryMap.set(entryState.key, entryState);
            if (entryState.applicable && entryState.requiredLevels.some(Boolean)) {
              totalEntries += 1;
              if (entryState.implemented) implementedEntries += 1;
            }
          });
          if (categoryLevel === null) {
            categoryLevel = summary.level;
          } else {
            categoryLevel = Math.min(categoryLevel, summary.level);
          }
        });
        categories.push({
          id: categoryId,
          name: categoryName,
          shortName,
          level: categoryLevel === null ? 0 : categoryLevel,
          bases: baseSummaries
        });
      });
      const vector = categories.map((category) => category.level);
      return {
        categories,
        vector,
        baseMap,
        entryMap,
        totals: {
          implemented: implementedEntries,
          total: totalEntries
        }
      };
    }
    function updateSummary(evaluation) {
      if (vectorEl) {
        if (evaluation.vector.length) {
          const vectorText = `[${evaluation.vector.join(", ")}]`;
          vectorEl.textContent = vectorText;
          vectorEl.setAttribute("data-vector", vectorText);
        } else {
          vectorEl.textContent = "\u2014";
          vectorEl.removeAttribute("data-vector");
        }
      }
      if (categorySummaryEl) {
        const chips = evaluation.categories.map(
          (category) => `
                        <div class="iec-sl-category-chip" data-level="${category.level}">
                            <span class="iec-sl-category-name" title="${escapeHtml(category.name)}">${escapeHtml(
            category.shortName
          )}</span>
                            <span class="badge iec-sl-level-badge" data-level="${category.level}">SL${category.level}</span>
                        </div>
                    `
        ).join("");
        categorySummaryEl.innerHTML = chips || '<div class="text-muted small">No categories available.</div>';
      }
      if (copyBtn) {
        copyBtn.disabled = !evaluation.vector.length;
      }
      if (exportBtn) {
        exportBtn.disabled = !evaluation.vector.length;
      }
    }
    function updateBaseDisplays(evaluation) {
      if (!requirementsContainer) return;
      evaluation.baseMap.forEach((summary) => {
        const sectionEl = queryDataElement(requirementsContainer, "data-base-key", summary.key);
        if (!sectionEl) return;
        const badge = sectionEl.querySelector("[data-base-level]");
        const levelValue = summary.level || 0;
        if (badge) {
          badge.textContent = `SL${levelValue}`;
          badge.setAttribute("data-level", String(levelValue));
        }
        const status = sectionEl.querySelector("[data-base-status]");
        if (status) {
          if (summary.total > 0) {
            status.textContent = `${summary.implemented} of ${summary.total} applicable requirement${summary.total === 1 ? "" : "s"} implemented.`;
          } else {
            status.textContent = "No applicable requirements for this foundational requirement under the current filters.";
          }
        }
        const body = sectionEl.querySelector(".accordion-body");
        if (body) {
          body.classList.toggle(
            "iec-sl-base-complete",
            summary.total > 0 && summary.implemented >= summary.total
          );
        }
      });
    }
    function updateCategoryBadges(evaluation) {
      if (!requirementsContainer) return;
      evaluation.categories.forEach((category) => {
        const section = queryDataElement(requirementsContainer, "data-category-id", category.id);
        if (!section) return;
        const badge = section.querySelector("[data-category-level]");
        if (badge) {
          badge.textContent = `SL${category.level}`;
          badge.setAttribute("data-level", String(category.level));
        }
      });
    }
    function getEntryStatusInfo(entryState, requiredLevelsPresent) {
      const hasRequiredLevels = typeof requiredLevelsPresent === "boolean" ? requiredLevelsPresent : entryState.requiredLevels.some(Boolean);
      if (!entryState.applicable) {
        return {
          state: "filtered",
          text: "Not applicable for selected component types"
        };
      }
      if (hasRequiredLevels) {
        if (entryState.implemented) {
          return {
            state: "implemented",
            text: "Implemented"
          };
        }
        return {
          state: "pending",
          text: "Pending implementation"
        };
      }
      if (entryState.implemented) {
        return {
          state: "implemented",
          text: "Implemented (optional)"
        };
      }
      return {
        state: "optional",
        text: "Optional (not required)"
      };
    }
    function updateEntryRows(evaluation) {
      if (!requirementsContainer) return;
      evaluation.entryMap.forEach((entryState) => {
        const row = queryDataElement(requirementsContainer, "data-entry-key", entryState.key);
        if (!row) return;
        const hasRequiredLevels = entryState.requiredLevels.some(Boolean);
        row.classList.toggle("iec-sl-entry-implemented", entryState.applicable && entryState.implemented);
        row.classList.toggle(
          "iec-sl-entry-missing",
          entryState.applicable && !entryState.implemented && hasRequiredLevels
        );
        row.classList.toggle("iec-sl-entry-inapplicable", !entryState.applicable);
        row.setAttribute("data-entry-applicable", entryState.applicable ? "true" : "false");
        if (entryState.applicable && entryState.pendingLevels.length) {
          row.setAttribute("data-pending-levels", entryState.pendingLevels.join(","));
        } else {
          row.removeAttribute("data-pending-levels");
        }
        const toggle = row.querySelector("[data-entry-toggle]");
        if (toggle && toggle.checked !== entryState.implemented) {
          toggle.checked = entryState.implemented;
        }
        if (toggle) {
          toggle.disabled = !entryState.applicable;
          toggle.setAttribute("aria-disabled", entryState.applicable ? "false" : "true");
        }
        const status = row.querySelector("[data-entry-status]");
        if (status) {
          const { state: statusState, text: statusText } = getEntryStatusInfo(entryState, hasRequiredLevels);
          status.textContent = statusText;
          status.dataset.statusState = statusState;
          status.setAttribute("data-status-state", statusState);
        }
        const levelChips = row.querySelectorAll("[data-level-index]");
        levelChips.forEach((chip) => {
          chip.classList.remove("pending", "met");
          const levelValue = parseInt(chip.getAttribute("data-level-index") || "0", 10);
          if (Number.isNaN(levelValue) || levelValue < 1) return;
          const idx = levelValue - 1;
          if (entryState.applicable && idx >= 0 && idx < entryState.requiredLevels.length && entryState.requiredLevels[idx]) {
            chip.classList.add(entryState.implemented ? "met" : "pending");
          }
        });
        const startLabel = row.querySelector("[data-entry-start-label]");
        if (startLabel) {
          if (entryState.entry.startLevel) {
            startLabel.textContent = `Starts at SL${entryState.entry.startLevel}`;
          } else {
            startLabel.textContent = "Not mapped to a specific starting level";
          }
        }
      });
    }
    function applyFilter() {
      if (!requirementsContainer) return;
      const filterValue = state.filter;
      const targetLevel = filterValue === "all" ? null : parseInt(filterValue, 10);
      const rows = requirementsContainer.querySelectorAll("[data-entry-key]");
      rows.forEach((row) => {
        const startAttr = row.getAttribute("data-entry-start");
        const startLevel = parseInt(startAttr || "0", 10);
        const matches = targetLevel === null || startLevel === targetLevel;
        row.classList.toggle("d-none", !matches);
      });
      const baseSections = requirementsContainer.querySelectorAll("[data-base-key]");
      baseSections.forEach((section) => {
        const visibleRows = Array.from(section.querySelectorAll("[data-entry-key]")).filter(
          (row) => !row.classList.contains("d-none")
        );
        const emptyMessage = section.querySelector("[data-empty-message]");
        if (emptyMessage) {
          emptyMessage.classList.toggle("d-none", visibleRows.length > 0);
        }
        const hasMatches = visibleRows.length > 0;
        if (!hasMatches) {
          const collapseEl = section.querySelector(".accordion-collapse");
          if (collapseEl) {
            if (typeof window !== "undefined" && window.bootstrap && window.bootstrap.Collapse) {
              const collapseInstance = window.bootstrap.Collapse.getInstance(collapseEl);
              if (collapseInstance) {
                collapseInstance.hide();
              }
            }
            collapseEl.classList.remove("show");
          }
          const toggleBtn = section.querySelector(".accordion-button");
          if (toggleBtn) {
            toggleBtn.classList.add("collapsed");
            toggleBtn.setAttribute("aria-expanded", "false");
          }
        }
        section.classList.toggle("d-none", !hasMatches);
      });
      const categorySections = requirementsContainer.querySelectorAll("[data-category-id]");
      categorySections.forEach((category) => {
        const visibleBases = Array.from(category.querySelectorAll("[data-base-key]")).filter(
          (base) => !base.classList.contains("d-none")
        );
        category.classList.toggle("d-none", visibleBases.length === 0);
      });
    }
    function updateStatus(evaluation) {
      if (!statusEl) return;
      statusEl.classList.remove("text-danger");
      statusEl.classList.add("text-muted");
      if (evaluation.totals.total > 0) {
        statusEl.textContent = `${evaluation.totals.implemented} of ${evaluation.totals.total} applicable requirements marked as implemented. Selections and component filters are stored locally in this browser.`;
      } else {
        statusEl.textContent = "Dataset loaded. Use the toggles to record implemented requirements.";
      }
    }
    function updateUi() {
      if (!state.dataset) return;
      const evaluation = computeEvaluation(state.dataset);
      state.lastEvaluation = evaluation;
      updateSummary(evaluation);
      updateCategoryBadges(evaluation);
      updateBaseDisplays(evaluation);
      updateEntryRows(evaluation);
      applyFilter();
      updateStatus(evaluation);
    }
    function buildExportPayload() {
      if (!state.dataset || !state.lastEvaluation) return null;
      const evaluation = state.lastEvaluation;
      const selections = {};
      state.selections.forEach((value, key) => {
        if (value) selections[key] = true;
      });
      const categories = evaluation.categories.map((category) => ({
        id: category.id,
        name: category.name,
        shortName: category.shortName,
        achievedLevel: category.level,
        bases: category.bases.map((base) => {
          const baseSummary = evaluation.baseMap.get(base.key);
          const entries = baseSummary ? baseSummary.entryStates.map((entryState) => ({
            id: entryState.entry.id,
            title: entryState.entry.title,
            type: entryState.entry.type,
            implemented: entryState.implemented,
            applicable: entryState.applicable,
            startLevel: entryState.entry.startLevel,
            levels: entryState.entry.levels,
            pendingLevels: entryState.pendingLevels
          })) : [];
          return {
            baseId: base.baseId,
            title: base.title,
            maxLevel: base.maxLevel,
            achievedLevel: base.level,
            implemented: base.implemented,
            total: base.total,
            entries
          };
        })
      }));
      return {
        generatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        dataset: {
          name: state.dataset.name || "Security Capability Level",
          levels: state.dataset.levels || [1, 2, 3, 4],
          sourceGeneratedAt: state.dataset.generatedAt || null
        },
        vector: evaluation.vector,
        categories,
        selections,
        filter: state.filter,
        componentTypes: COMPONENT_TYPES.filter((type) => state.componentTypes.has(type))
      };
    }
    function exportResults() {
      const payload = buildExportPayload();
      if (!payload) return;
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const timestamp = (/* @__PURE__ */ new Date()).toISOString().replace(/[:]/g, "-");
      const filename = `iec-4-5-security-capability-${timestamp}.json`;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        URL.revokeObjectURL(link.href);
        link.remove();
      }, 0);
      if (showSuccess) {
        showSuccess("Exported Security Capability Level evaluation.");
      }
    }
    function copyVectorToClipboard() {
      if (!state.lastEvaluation || !state.lastEvaluation.vector.length) return;
      const text = `[${state.lastEvaluation.vector.join(", ")}]`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          if (showSuccess) {
            showSuccess("Security Capability Level vector copied to clipboard.");
          }
        }).catch((err) => {
          if (showError) {
            showError("Failed to copy Security Capability Level vector.");
          }
          console.error("[Security Capability Level Tool] Clipboard error:", err);
        });
      } else {
        const temp = document.createElement("textarea");
        temp.value = text;
        temp.setAttribute("readonly", "true");
        temp.style.position = "absolute";
        temp.style.left = "-9999px";
        document.body.appendChild(temp);
        temp.select();
        try {
          document.execCommand("copy");
          if (showSuccess) {
            showSuccess("Security Capability Level vector copied to clipboard.");
          }
        } catch (err) {
          if (showError) {
            showError("Failed to copy Security Capability Level vector.");
          }
          console.error("[Security Capability Level Tool] Clipboard fallback error:", err);
        }
        document.body.removeChild(temp);
      }
    }
    function renderDataset(dataset) {
      if (!requirementsContainer) return;
      const categorySections = dataset.categories.map((category, catIndex) => {
        const categoryId = category.id || `category-${catIndex}`;
        const accordionId = `iecAcc-${catIndex}`;
        const baseItems = category.requirements.map((base, baseIndex) => {
          const collapseId = `iecBase-${catIndex}-${baseIndex}`;
          const headingId = `${collapseId}-heading`;
          const baseKeyValue = baseKey(categoryId, base.baseId);
          const rows = base.entries.map((entry, entryIndex) => {
            const entryKeyValue = entryKey(categoryId, base.baseId, entry.id);
            const toggleId = `iecEntry-${catIndex}-${baseIndex}-${entryIndex}`;
            const isImplemented = isEntryImplemented(entryKeyValue);
            const levelBadges = Array.isArray(entry.levels) ? entry.levels.map(
              (flag, levelIndex) => `
                                                <span class="iec-sl-level-chip${flag === 1 ? " active" : ""}" data-level-index="${levelIndex + 1}">SL${levelIndex + 1}</span>
                                            `
            ).join("") : "";
            const startLabel = entry.startLevel ? `Starts at SL${entry.startLevel}` : "Not mapped to a specific starting level";
            return `
                                    <tr class="iec-sl-entry" data-entry-key="${entryKeyValue}" data-entry-start="${entry.startLevel || 0}" data-entry-type="${escapeHtml(entry.type || "CR")}">
                                        <td class="iec-sl-entry-type">
                                            <span class="badge bg-secondary text-uppercase">${escapeHtml(
              entry.type || "CR"
            )}</span>
                                        </td>
                                        <td>
                                            <div class="iec-sl-entry-title">${escapeHtml(entry.title || entry.code)}</div>
                                            ${entry.description ? `<div class="iec-sl-entry-desc text-muted small">${escapeHtml(
              entry.description
            )}</div>` : ""}
                                        </td>
                                        <td>
                                            <div class="iec-sl-level-chips" data-entry-levels>${levelBadges}</div>
                                            <div class="iec-sl-entry-start text-muted small" data-entry-start-label>${escapeHtml(
              startLabel
            )}</div>
                                        </td>
                                        <td class="text-end">
                                            <div class="form-check form-switch d-inline-flex align-items-center">
                                                <input class="form-check-input" type="checkbox" id="${toggleId}" data-entry-toggle ${isImplemented ? "checked" : ""}>
                                                <label class="form-check-label small ms-2 iec-sl-status-label" for="${toggleId}" data-entry-status data-status-state="${isImplemented ? "implemented" : "pending"}">${isImplemented ? "Implemented" : "Pending implementation"}</label>
                                            </div>
                                        </td>
                                    </tr>
                                `;
          }).join("");
          const description = base.description ? `<p class="text-muted small mb-3">${escapeHtml(base.description)}</p>` : "";
          return `
                            <div class="accordion-item iec-sl-base" data-base-key="${baseKeyValue}">
                                <h2 class="accordion-header" id="${headingId}">
                                    <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#${collapseId}" aria-expanded="false" aria-controls="${collapseId}">
                                        <div class="iec-sl-base-header">
                                            <div class="iec-sl-base-info">
                                                <span class="iec-sl-base-code badge me-2">${escapeHtml(
            base.baseId
          )}</span>
                                                <span class="iec-sl-base-title">${escapeHtml(base.title || base.baseId)}</span>
                                            </div>
                                            <div class="badge iec-sl-level-badge" data-base-level data-level="0">SL0</div>
                                        </div>
                                    </button>
                                </h2>
                                <div id="${collapseId}" class="accordion-collapse collapse" aria-labelledby="${headingId}" data-bs-parent="#${accordionId}">
                                    <div class="accordion-body">
                                        ${description}
                                        <div class="table-responsive">
                                            <table class="table table-sm align-middle iec-sl-table">
                                                <thead>
                                                    <tr>
                                                        <th scope="col">Type</th>
                                                        <th scope="col">Requirement</th>
                                                        <th scope="col">Levels</th>
                                                        <th scope="col" class="text-end">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    ${rows}
                                                </tbody>
                                            </table>
                                        </div>
                                        <div class="iec-sl-empty text-muted small d-none" data-empty-message>No requirements match the current level filter.</div>
                                        <div class="iec-sl-base-status text-muted small mt-2" data-base-status></div>
                                    </div>
                                </div>
                            </div>
                        `;
        }).join("");
        return `
                    <section class="iec-sl-category" data-category-id="${categoryId}">
                        <header class="iec-sl-category-header">
                            <h6 class="iec-sl-category-title">${escapeHtml(category.name || categoryId)}</h6>
                            <span class="badge iec-sl-level-badge" data-level="0" data-category-level>SL0</span>
                        </header>
                        <div class="accordion iec-sl-accordion" id="${accordionId}">
                            ${baseItems}
                        </div>
                    </section>
                `;
      }).join("");
      requirementsContainer.innerHTML = categorySections || '<div class="text-muted">No foundational requirements available.</div>';
      state.initialised = true;
    }
    function ensureDatasetLoaded(force = false) {
      if (state.dataset && state.initialised && !force) {
        hideLoading();
        updateUi();
        return Promise.resolve(state.dataset);
      }
      showLoading();
      return fetchDataset(force).then((data) => {
        hideLoading();
        if (!state.initialised || force) {
          renderDataset(data);
        }
        if (resetBtn) resetBtn.disabled = false;
        updateUi();
        return data;
      }).catch((err) => {
        handleLoadError(err);
        throw err;
      });
    }
    if (filterSelect) {
      filterSelect.addEventListener("change", () => {
        state.filter = filterSelect.value || "all";
        applyFilter();
      });
    }
    if (componentInputsList.length) {
      componentInputsList.forEach((input) => {
        input.addEventListener("change", () => {
          const type = String(input.value || "").toUpperCase();
          if (!COMPONENT_TYPE_SET.has(type)) return;
          if (input.checked) {
            state.componentTypes.add(type);
          } else {
            state.componentTypes.delete(type);
          }
          saveComponentSelections();
          updateComponentInputs();
          updateUi();
        });
      });
    }
    if (requirementsContainer) {
      requirementsContainer.addEventListener("change", (event) => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement)) return;
        if (!target.matches("[data-entry-toggle]")) return;
        const row = target.closest("[data-entry-key]");
        if (!row) return;
        const key = row.getAttribute("data-entry-key");
        if (!key) return;
        if (target.checked) {
          state.selections.set(key, true);
        } else {
          state.selections.delete(key);
        }
        saveSelections();
        updateUi();
      });
    }
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        if (!state.dataset) return;
        exportResults();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (!state.dataset) return;
        const confirmed = window.confirm("Clear all Security Capability Level selections?");
        if (!confirmed) return;
        state.selections.clear();
        saveSelections();
        updateUi();
      });
    }
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyVectorToClipboard();
      });
    }
    modal.addEventListener("show.bs.modal", () => {
      ensureDatasetLoaded().catch(() => {
      });
    });
    return {
      refresh: () => ensureDatasetLoaded(true),
      getState: () => ({
        dataset: state.dataset,
        selections: new Map(state.selections),
        filter: state.filter,
        evaluation: state.lastEvaluation
      })
    };
  }

  // js/llm-history-view.mjs
  var FALLBACK_SOURCE_CHAT = "chat";
  var FALLBACK_SOURCE_WORKFLOW = "workflow";
  var FALLBACK_TARGET_ASSISTANT = "assistant";
  var FALLBACK_TARGET_MODEL = "model";
  function normaliseString(value) {
    if (value === null || value === void 0) return "";
    return String(value).trim();
  }
  function formatDirectionLabel(value) {
    const text = normaliseString(value);
    if (!text) return "";
    const spaced = text.replace(/[_\s]+/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").trim();
    if (!spaced) return "";
    return spaced.split(/\s+/).map((word) => {
      if (word.length <= 3 && word === word.toUpperCase()) {
        return word;
      }
      const first = word.charAt(0).toUpperCase();
      return first + word.slice(1);
    }).join(" ");
  }
  function formatStateLabel(value) {
    const text = normaliseString(value);
    if (!text) return "";
    return formatDirectionLabel(text);
  }
  function formatLengthStat(value) {
    if (value === void 0 || value === null) return "\u2014";
    const text = String(value);
    if (!text.trim()) return "0 chars";
    const charCount = text.length;
    const lineCount = text.split(/\r?\n/).length;
    const charsLabel = `${charCount.toLocaleString()} char${charCount === 1 ? "" : "s"}`;
    const linesLabel = `${lineCount.toLocaleString()} line${lineCount === 1 ? "" : "s"}`;
    return `${charsLabel} \xB7 ${linesLabel}`;
  }
  function formatTokenStat(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return "\u2014";
    const rounded = Math.round(numeric);
    return `${rounded.toLocaleString()} token${rounded === 1 ? "" : "s"}`;
  }
  function formatDurationStat(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric < 0) return "\u2014";
    if (numeric >= 1e3) {
      const seconds = numeric / 1e3;
      const precision = seconds >= 10 ? 1 : 2;
      return `${seconds.toFixed(precision)} s`;
    }
    return `${Math.round(numeric)} ms`;
  }
  function normaliseEvaluationLabel(value) {
    const text = normaliseString(value).toLowerCase();
    if (!text) return "needs_review";
    if (["correct", "ok", "pass", "true", "accurate"].includes(text)) return "correct";
    if (["incorrect", "fail", "false", "error"].includes(text)) return "incorrect";
    if (["partially_correct", "partial", "partially", "mixed", "uncertain"].includes(text)) return "partially_correct";
    if (["needs_review", "needsreview", "review", "unreviewed"].includes(text)) return "needs_review";
    return "needs_review";
  }
  function friendlyEvaluationLabel(value) {
    const label = normaliseEvaluationLabel(value);
    if (label === "correct") return "Correct";
    if (label === "incorrect") return "Incorrect";
    if (label === "partially_correct") return "Partially correct";
    return "Needs review";
  }
  function formatLogStage(value) {
    const text = normaliseString(value).toLowerCase();
    if (!text) return "\u2014";
    switch (text) {
      case "mapping-llm":
        return "LLM Mapping";
      case "mapping-snapshot":
        return "Mapping Snapshot";
      case "mapping-snapshot-manual":
        return "Mapping Snapshot (manual)";
      case "narrative-llm":
        return "LLM Narrative";
      case "narrative-manual":
        return "Narrative (manual)";
      default:
        return text.split(/[-_]/g).filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
    }
  }
  function createRoleBadge(role) {
    const badge = document.createElement("span");
    badge.className = "badge text-uppercase history-entry-role";
    const normalised = normaliseString(role).toLowerCase();
    if (normalised === "user") {
      badge.classList.add("bg-info", "text-dark");
    } else if (normalised === "assistant") {
      badge.classList.add("bg-primary");
    } else {
      badge.classList.add("bg-secondary");
    }
    badge.textContent = normalised ? normalised.charAt(0).toUpperCase() + normalised.slice(1) : "\u2014";
    return badge;
  }
  function collectSummaryMeta(entry, metadata) {
    const items = [];
    const featureValue = entry.feature || metadata.feature;
    if (featureValue) {
      items.push({ label: "Feature", value: featureValue });
    }
    const sessionValue = entry.session || metadata.session;
    if (sessionValue) {
      items.push({ label: "Session", value: sessionValue });
    }
    const modelValue = entry.model || metadata.model;
    if (modelValue) {
      items.push({ label: "Model", value: modelValue });
    }
    const stageValue = metadata.logStage || metadata.logstage || entry.logStage || entry.stage;
    if (stageValue) {
      items.push({ label: "Stage", value: formatLogStage(stageValue) });
    }
    return items;
  }
  function collectDetailMeta(entry, metadata) {
    const items = [];
    if (metadata.reportName) {
      items.push({ label: "Report", value: metadata.reportName });
    }
    if (metadata.threatId) {
      items.push({ label: "Threat", value: metadata.threatId });
    }
    if (Array.isArray(metadata.citations) && metadata.citations.length) {
      items.push({ label: "Citations", value: metadata.citations.join(", ") });
    }
    return items;
  }
  function deriveHistoryDirection(entry = {}, metadata = {}) {
    const entryType = normaliseString(entry.entryType).toLowerCase();
    const sourceValue = normaliseString(entry.source) || normaliseString(metadata.source);
    const roleValue = normaliseString(entry.role) || normaliseString(metadata.role) || normaliseString(metadata.target) || normaliseString(metadata.targetRole);
    const fromLabel = formatDirectionLabel(
      sourceValue || (entryType === "chatmessage" ? FALLBACK_SOURCE_CHAT : FALLBACK_SOURCE_WORKFLOW)
    );
    let fallbackTarget;
    if (entryType === "exchange") {
      fallbackTarget = FALLBACK_TARGET_MODEL;
    } else if (entryType === "chatmessage") {
      fallbackTarget = entry.role && entry.role.toLowerCase() === "user" ? FALLBACK_TARGET_ASSISTANT : FALLBACK_TARGET_ASSISTANT;
    } else {
      fallbackTarget = FALLBACK_TARGET_ASSISTANT;
    }
    const toLabel = formatDirectionLabel(roleValue || fallbackTarget);
    if (fromLabel && toLabel) {
      return `${fromLabel} \u2192 ${toLabel}`;
    }
    return fromLabel || toLabel || "\u2014";
  }
  function createHistoryEntryNode(rawEntry = {}, rawMetadata = {}) {
    const entry = rawEntry || {};
    const metadata = rawMetadata && typeof rawMetadata === "object" ? rawMetadata : {};
    const details = document.createElement("details");
    details.className = "history-entry";
    const summary = document.createElement("summary");
    summary.className = "history-entry-summary d-flex align-items-center gap-2";
    const stateLabel = formatStateLabel(metadata.state || entry.state);
    if (stateLabel) {
      const stateBadge = document.createElement("span");
      stateBadge.className = "history-entry-state badge rounded-pill text-bg-light border";
      stateBadge.textContent = stateLabel;
      summary.appendChild(stateBadge);
    }
    const directionEl = document.createElement("span");
    directionEl.className = "history-entry-direction flex-grow-1 fw-semibold";
    directionEl.textContent = deriveHistoryDirection(entry, metadata);
    summary.appendChild(directionEl);
    const summaryMetaEntries = collectSummaryMeta(entry, metadata);
    if (summaryMetaEntries.length) {
      const metaEl = document.createElement("span");
      metaEl.className = "history-entry-summary-meta text-muted small";
      metaEl.textContent = summaryMetaEntries.map((item) => `${item.label}: ${item.value}`).join(" \u2022 ");
      summary.appendChild(metaEl);
    }
    const toggleIcon = document.createElement("i");
    toggleIcon.className = "bi bi-chevron-down history-entry-toggle text-muted";
    summary.appendChild(toggleIcon);
    details.appendChild(summary);
    const body = document.createElement("div");
    body.className = "history-entry-body mt-2";
    if (normaliseString(entry.entryType).toLowerCase() === "exchange") {
      const summarySection = document.createElement("div");
      summarySection.className = "history-entry-section";
      const summaryHeading = document.createElement("div");
      summaryHeading.className = "text-muted small text-uppercase fw-semibold";
      summaryHeading.textContent = "Interaction Summary";
      summarySection.appendChild(summaryHeading);
      const summaryList = document.createElement("ul");
      summaryList.className = "list-unstyled history-entry-analysis small mb-0";
      const promptTokens = metadata.promptTokenCount ?? metadata.prompt_tokens ?? null;
      const responseTokens = metadata.responseTokenCount ?? metadata.response_tokens ?? null;
      const totalTokens = metadata.totalTokenCount ?? metadata.total_tokens ?? null;
      const durationMs = metadata.responseDurationMs ?? metadata.response_duration_ms ?? null;
      const evaluationLabel = normaliseEvaluationLabel(metadata.evaluationLabel);
      const regulationReference = normaliseString(metadata.regulationReference);
      const stageValue = formatLogStage(metadata.logStage || metadata.logstage || entry.logStage || entry.stage || "");
      const summaryItems = [
        { label: "Task prompt length", value: formatLengthStat(entry.prompt) },
        { label: "Model response length", value: formatLengthStat(entry.response) },
        { label: "Task prompt tokens", value: formatTokenStat(promptTokens) },
        { label: "Response tokens", value: formatTokenStat(responseTokens) },
        { label: "Total tokens", value: formatTokenStat(totalTokens) },
        { label: "Duration", value: formatDurationStat(durationMs) },
        { label: "Guidance prompt", value: entry.systemMessage || metadata.systemMessage ? "Present" : "None" },
        { label: "Evaluation", value: friendlyEvaluationLabel(evaluationLabel) },
        { label: "Stage", value: stageValue || "\u2014" },
        { label: "Feature", value: metadata.feature || entry.feature || "\u2014" },
        { label: "Model", value: metadata.model || entry.model || "\u2014" }
      ];
      if (regulationReference) {
        summaryItems.push({ label: "Note", value: regulationReference });
      }
      summaryItems.forEach((item) => {
        const itemRow = document.createElement("li");
        itemRow.innerHTML = `<span class="text-muted text-uppercase">${item.label}:</span> ${item.value || "\u2014"}`;
        summaryList.appendChild(itemRow);
      });
      summarySection.appendChild(summaryList);
      body.appendChild(summarySection);
      const actionSection = document.createElement("div");
      actionSection.className = "history-entry-section mt-3";
      const annotationForm = document.createElement("form");
      annotationForm.className = "history-entry-annotation d-flex flex-wrap align-items-center gap-2 mb-3";
      annotationForm.noValidate = true;
      const evaluationFieldId = `history-eval-${entry.entryId || Math.random().toString(36).slice(2)}`;
      const labelWrapper = document.createElement("div");
      labelWrapper.className = "d-flex align-items-center gap-2";
      const labelCaption = document.createElement("label");
      labelCaption.className = "small text-muted text-uppercase mb-0";
      labelCaption.setAttribute("for", evaluationFieldId);
      labelCaption.textContent = "Evaluation";
      labelWrapper.appendChild(labelCaption);
      const labelSelect = document.createElement("select");
      labelSelect.className = "form-select form-select-sm";
      labelSelect.id = evaluationFieldId;
      [
        { value: "needs_review", label: "Needs review" },
        { value: "partially_correct", label: "Partially correct" },
        { value: "correct", label: "Correct" },
        { value: "incorrect", label: "Incorrect" }
      ].forEach((option) => {
        const opt = document.createElement("option");
        opt.value = option.value;
        opt.textContent = option.label;
        labelSelect.appendChild(opt);
      });
      labelSelect.value = evaluationLabel;
      labelWrapper.appendChild(labelSelect);
      annotationForm.appendChild(labelWrapper);
      const referenceFieldId = `history-ref-${entry.entryId || Math.random().toString(36).slice(2)}`;
      const referenceWrapper = document.createElement("div");
      referenceWrapper.className = "d-flex align-items-center gap-2";
      const referenceLabel = document.createElement("label");
      referenceLabel.className = "small text-muted text-uppercase mb-0";
      referenceLabel.setAttribute("for", referenceFieldId);
      referenceLabel.textContent = "Note";
      referenceWrapper.appendChild(referenceLabel);
      const referenceInput = document.createElement("input");
      referenceInput.type = "text";
      referenceInput.className = "form-control form-control-sm";
      referenceInput.id = referenceFieldId;
      referenceInput.placeholder = "Add reviewer note";
      referenceInput.value = regulationReference;
      referenceWrapper.appendChild(referenceInput);
      annotationForm.appendChild(referenceWrapper);
      const saveBtn = document.createElement("button");
      saveBtn.type = "submit";
      saveBtn.className = "btn btn-primary btn-sm";
      saveBtn.innerHTML = '<i class="bi bi-save me-1"></i>Save annotation';
      annotationForm.appendChild(saveBtn);
      const statusHint = document.createElement("span");
      statusHint.className = "small ms-2 text-muted d-none history-entry-annotation-status";
      annotationForm.appendChild(statusHint);
      annotationForm.addEventListener("submit", (evt) => {
        evt.preventDefault();
        evt.stopPropagation();
        if (!entry.entryId) {
          statusHint.textContent = "Persist the project to save annotations.";
          statusHint.classList.remove("d-none", "text-success");
          statusHint.classList.add("text-danger");
          return;
        }
        document.dispatchEvent(
          new CustomEvent("llm-history:update-annotation", {
            detail: {
              entryId: entry.entryId,
              metadata: {
                evaluationLabel: labelSelect.value,
                regulationReference: referenceInput.value.trim() || null
              },
              controls: {
                saveButton: saveBtn,
                statusElement: statusHint,
                labelSelect,
                referenceInput
              }
            }
          })
        );
      });
      if (!entry.entryId) {
        saveBtn.disabled = true;
        saveBtn.title = "Available after the entry is persisted.";
        referenceInput.disabled = true;
        labelSelect.disabled = true;
      }
      actionSection.appendChild(annotationForm);
      const actionGroup = document.createElement("div");
      actionGroup.className = "d-flex flex-wrap gap-2";
      const analyzeBtn = document.createElement("button");
      analyzeBtn.type = "button";
      analyzeBtn.className = "btn btn-outline-primary btn-sm";
      analyzeBtn.innerHTML = '<i class="bi bi-search me-1"></i>Open Analysis';
      analyzeBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        document.dispatchEvent(
          new CustomEvent("llm-history:analyze", {
            detail: {
              entry,
              metadata
            }
          })
        );
      });
      actionGroup.appendChild(analyzeBtn);
      const previewText = normaliseString(entry.prompt || entry.response);
      if (previewText) {
        const preview = document.createElement("div");
        preview.className = "small text-muted flex-grow-1";
        const truncated = previewText.length > 160 ? `${previewText.slice(0, 157)}\u2026` : previewText;
        preview.textContent = truncated || "";
        actionGroup.appendChild(preview);
      }
      actionSection.appendChild(actionGroup);
      body.appendChild(actionSection);
    } else {
      const messageSection = document.createElement("div");
      messageSection.className = "history-entry-section history-entry-message d-flex align-items-start gap-2";
      messageSection.appendChild(createRoleBadge(entry.role));
      const messageText = document.createElement("div");
      messageText.className = "text-break flex-grow-1";
      messageText.style.whiteSpace = "pre-wrap";
      messageText.textContent = entry.content || "";
      messageSection.appendChild(messageText);
      body.appendChild(messageSection);
    }
    const detailMetaEntries = collectDetailMeta(entry, metadata);
    if (detailMetaEntries.length) {
      const metaSection = document.createElement("div");
      metaSection.className = "history-entry-section history-entry-meta";
      const metaList = document.createElement("dl");
      metaList.className = "history-entry-meta-list small mb-0";
      detailMetaEntries.forEach((item) => {
        const term = document.createElement("dt");
        term.className = "text-muted text-uppercase mb-1";
        term.textContent = item.label;
        metaList.appendChild(term);
        const detail = document.createElement("dd");
        detail.className = "text-break mb-2";
        detail.textContent = item.value;
        metaList.appendChild(detail);
      });
      metaSection.appendChild(metaList);
      body.appendChild(metaSection);
    }
    if (!body.children.length) {
      const empty = document.createElement("div");
      empty.className = "history-entry-section history-entry-empty text-muted small fst-italic";
      empty.textContent = "No additional details available.";
      body.appendChild(empty);
    }
    details.appendChild(body);
    return details;
  }

  // js/risk-history.mjs
  var RISK_LEVEL_VARIANTS = {
    critical: "danger",
    catastrophic: "danger",
    "very high": "danger",
    severe: "danger",
    intolerable: "danger",
    high: "danger",
    major: "danger",
    serious: "danger",
    substantial: "danger",
    medium: "warning",
    moderate: "warning",
    balanced: "warning",
    tolerable: "warning",
    low: "success",
    minimal: "success",
    negligible: "success",
    acceptable: "success",
    minor: "info",
    none: "secondary",
    informational: "secondary"
  };
  var BOOTSTRAP_COLOR_FALLBACKS = {
    primary: "#0d6efd",
    secondary: "#6c757d",
    success: "#198754",
    info: "#0dcaf0",
    warning: "#ffc107",
    danger: "#dc3545",
    light: "#f8f9fa",
    dark: "#212529"
  };
  var RISK_LEVEL_SCORES = /* @__PURE__ */ new Map([
    ["critical", 4],
    ["very high", 4],
    ["severe", 4],
    ["catastrophic", 4],
    ["intolerable", 4],
    ["high", 3],
    ["major", 3],
    ["serious", 3],
    ["substantial", 3],
    ["elevated", 3],
    ["medium", 2],
    ["moderate", 2],
    ["balanced", 2],
    ["tolerable", 2],
    ["acceptable", 1],
    ["low", 1],
    ["minimal", 1],
    ["negligible", 1],
    ["minor", 2],
    ["none", 0],
    ["informational", 0]
  ]);
  var RISK_SCORE_LABELS = {
    0: "None",
    1: "Low",
    2: "Medium",
    3: "High",
    4: "Critical"
  };
  var PATIENT_RISK_SCORE_LABELS = {
    0: "None",
    1: "Negligible",
    2: "Minor",
    3: "Serious",
    4: "Critical"
  };
  var RISK_HISTORY_SERIES = [
    {
      key: "overallRisk",
      label: "Overall risk",
      defaultVariant: "danger",
      color: "#d6336c",
      style: {
        borderWidth: 3
      }
    },
    {
      key: "patientImpact",
      label: "Patient impact",
      defaultVariant: "info",
      color: "#3b5bdb",
      style: {
        borderDash: [6, 4],
        pointStyle: "triangle"
      },
      axis: "patient"
    },
    {
      key: "patientRiskGrade",
      label: "Patient risk grade",
      defaultVariant: "info",
      color: "#2f9e44",
      style: {
        borderDash: [2, 6],
        pointStyle: "rectRounded"
      },
      axis: "patient"
    },
    {
      key: "severityRiskGrade",
      label: "Severity risk grade",
      defaultVariant: "warning",
      color: "#f08c00",
      style: {
        borderDash: [1, 4],
        pointStyle: "diamond"
      }
    },
    { key: "confidence", label: "Confidence", defaultVariant: "primary" },
    {
      key: "mitigationCoverage",
      label: "Mitigation coverage",
      defaultVariant: "success",
      color: "#20c997",
      style: {
        borderWidth: 2,
        fill: false,
        pointStyle: "rectRot",
        tension: 0.15
      },
      axis: "coverage",
      valueType: "percentage",
      description: "Share of threats marked as implemented when the report was generated."
    }
  ];
  function parseNonNegativeInt(value) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return Math.max(0, Math.trunc(value));
    }
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return null;
      const parsed = Number.parseInt(trimmed, 10);
      if (Number.isFinite(parsed)) return Math.max(0, parsed);
    }
    return null;
  }
  function parsePercentageValue(value) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return Math.max(0, Math.min(100, value));
    }
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (!trimmed) return null;
      const normalised = trimmed.endsWith("%") ? trimmed.slice(0, -1).trim() : trimmed;
      if (!normalised) return null;
      const parsed = Number.parseFloat(normalised);
      if (Number.isFinite(parsed)) {
        return Math.max(0, Math.min(100, parsed));
      }
    }
    return null;
  }
  function formatPercentageLabel(value) {
    if (!Number.isFinite(value)) return "\u2014";
    const rounded = Number(value.toFixed(2));
    return `${rounded.toString()}%`;
  }
  function riskLevelToVariant(level, fallback = "secondary") {
    if (!level) return fallback;
    const key = String(level).trim().toLowerCase();
    return RISK_LEVEL_VARIANTS[key] || fallback;
  }
  function formatRiskHistoryDate(value) {
    if (!value) return "";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleString(void 0, {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }
  function truncateRiskSummary(text, limit = 160) {
    if (!text) return "";
    const value = String(text).trim();
    if (value.length <= limit) return value;
    const slice = value.slice(0, limit);
    return `${slice.replace(/[\s.,;:]+$/, "")}\u2026`;
  }
  function normaliseTitleCase(value) {
    if (value == null) return "";
    const str = String(value).trim();
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }
  function riskLevelToScore(value) {
    if (value == null) return null;
    const normalized = String(value).trim().toLowerCase().replace(/\s*\+$/, "");
    if (!normalized) return null;
    if (RISK_LEVEL_SCORES.has(normalized)) return RISK_LEVEL_SCORES.get(normalized);
    return null;
  }
  function getBootstrapColor(variant) {
    const key = typeof variant === "string" ? variant.trim().toLowerCase() : "";
    if (!key) return BOOTSTRAP_COLOR_FALLBACKS.secondary;
    if (typeof window !== "undefined" && window.getComputedStyle) {
      try {
        const style = window.getComputedStyle(document.documentElement);
        const value = style.getPropertyValue(`--bs-${key}`);
        if (value) return value.trim();
      } catch (_) {
      }
    }
    return BOOTSTRAP_COLOR_FALLBACKS[key] || BOOTSTRAP_COLOR_FALLBACKS.secondary;
  }
  function parseColorToRgba(input) {
    if (!input) return null;
    const value = String(input).trim();
    if (!value) return null;
    if (value.startsWith("#")) {
      let hex = value.slice(1);
      if (hex.length === 3) {
        hex = hex.split("").map((char) => `${char}${char}`).join("");
      }
      if (hex.length === 6) {
        const r2 = parseInt(hex.slice(0, 2), 16);
        const g2 = parseInt(hex.slice(2, 4), 16);
        const b2 = parseInt(hex.slice(4, 6), 16);
        if ([r2, g2, b2].every((num) => Number.isFinite(num))) {
          return { r: r2, g: g2, b: b2, a: 1 };
        }
      }
      return null;
    }
    const rgbMatch = value.match(/rgba?\(([^)]+)\)/i);
    if (!rgbMatch) return null;
    const parts = rgbMatch[1].split(",").map((part) => Number.parseFloat(part.trim()));
    if (parts.length < 3) return null;
    const [r, g, b, a = 1] = parts;
    if (![r, g, b].every((num) => Number.isFinite(num))) return null;
    return { r, g, b, a: Number.isFinite(a) ? a : 1 };
  }
  function colorWithAlpha(color, alpha = 1) {
    const parsed = parseColorToRgba(color);
    if (!parsed) return color;
    const clamp = (value) => Math.max(0, Math.min(255, Math.round(value)));
    const nextAlpha = Math.max(0, Math.min(1, alpha));
    return `rgba(${clamp(parsed.r)}, ${clamp(parsed.g)}, ${clamp(parsed.b)}, ${nextAlpha})`;
  }
  function getCssVarValue(name, fallback = "") {
    if (typeof window === "undefined" || !window.getComputedStyle || !document || !document.documentElement) {
      return fallback;
    }
    try {
      const style = window.getComputedStyle(document.documentElement);
      if (!style) return fallback;
      const value = style.getPropertyValue(name);
      return value ? value.trim() : fallback;
    } catch (_) {
      return fallback;
    }
  }
  function getChartThemePalette() {
    const textPrimary = getCssVarValue("--text-primary", "#ffffff");
    const textSecondary = getCssVarValue("--text-secondary", "#b3b3b3");
    const cardBg = getCssVarValue("--card-bg", "#242424");
    const borderColor = getCssVarValue("--border-color", "#333333");
    const accentContrast = getCssVarValue("--accent-contrast-color", textPrimary);
    return {
      textPrimary,
      textSecondary,
      cardBg,
      borderColor,
      accentContrast
    };
  }
  function buildRiskChartPoint(rawValue, defaultVariant = "secondary") {
    if (rawValue == null || rawValue === "") {
      return {
        raw: rawValue,
        score: null,
        label: "\u2014",
        variant: defaultVariant
      };
    }
    const score = riskLevelToScore(rawValue);
    const label = normaliseTitleCase(rawValue) || String(rawValue);
    const variant = riskLevelToVariant(rawValue, defaultVariant);
    return {
      raw: rawValue,
      score: Number.isFinite(score) ? score : null,
      label,
      variant
    };
  }
  function buildPercentageChartPoint(rawValue, defaultVariant = "secondary", entry = null) {
    const totalThreats = entry && Number.isFinite(entry.totalThreats) ? entry.totalThreats : parseNonNegativeInt(entry && entry.totalThreats);
    const implementedCount = entry && Number.isFinite(entry.implementedCount) ? entry.implementedCount : parseNonNegativeInt(entry && entry.implementedCount);
    const hasCounts = entry && Object.prototype.hasOwnProperty.call(entry, "__hasMitigationCounts") ? !!entry.__hasMitigationCounts : Number.isFinite(totalThreats) || Number.isFinite(implementedCount);
    let numeric = parsePercentageValue(rawValue);
    if (!Number.isFinite(numeric) && hasCounts) {
      if (Number.isFinite(totalThreats) && totalThreats > 0 && Number.isFinite(implementedCount)) {
        numeric = implementedCount / totalThreats * 100;
      } else if (Number.isFinite(totalThreats) && totalThreats === 0 && Number.isFinite(implementedCount)) {
        numeric = implementedCount > 0 ? 100 : 0;
      }
    }
    const meta = {
      totalThreats: Number.isFinite(totalThreats) ? totalThreats : null,
      implementedCount: Number.isFinite(implementedCount) ? implementedCount : null
    };
    if (!Number.isFinite(numeric)) {
      return {
        raw: rawValue,
        score: null,
        label: "\u2014",
        variant: defaultVariant,
        meta
      };
    }
    const bounded = Math.max(0, Math.min(100, numeric));
    const rounded = Number(bounded.toFixed(2));
    return {
      raw: numeric,
      score: rounded,
      label: formatPercentageLabel(rounded),
      variant: defaultVariant,
      meta
    };
  }
  function formatRiskHistoryChartLabel(entry) {
    if (!entry || typeof entry !== "object") return "\u2014";
    const parts = [];
    if (entry.reportName || entry.reportId) {
      parts.push(entry.reportName || entry.reportId);
    }
    const stamp = entry.generatedAt || entry.updatedAt || entry.createdAt;
    if (stamp) {
      parts.push(formatRiskHistoryDate(stamp));
    }
    return parts.join(" \u2022 ") || "\u2014";
  }
  function prepareRiskHistoryChartData(entries) {
    const sorted = sortRiskHistoryEntries(entries);
    if (!sorted.length) {
      return {
        labels: [],
        datasets: [],
        entries: [],
        scoreLabels: { ...RISK_SCORE_LABELS }
      };
    }
    const chronological = sorted.slice().reverse();
    const labels = chronological.map((entry) => formatRiskHistoryChartLabel(entry));
    const datasets = RISK_HISTORY_SERIES.map((series) => {
      const points = chronological.map((entry) => {
        const rawValue = entry ? entry[series.key] : void 0;
        if (series.valueType === "percentage") {
          return buildPercentageChartPoint(rawValue, series.defaultVariant, entry);
        }
        return buildRiskChartPoint(rawValue, series.defaultVariant);
      });
      const data = points.map((point) => typeof point.score === "number" ? point.score : null);
      const hasData = data.some((value) => typeof value === "number");
      if (!hasData) return null;
      const variantCandidate = points.find((point) => typeof point.score === "number" && point.variant);
      return {
        key: series.key,
        label: series.label,
        defaultVariant: series.defaultVariant,
        data,
        points,
        variant: variantCandidate ? variantCandidate.variant : series.defaultVariant,
        colorOverride: series.color || null,
        style: series.style ? { ...series.style } : null,
        axis: series.axis || (series.valueType === "percentage" ? "coverage" : "overall"),
        valueType: series.valueType || "risk",
        description: series.description || null,
        chartType: series.chartType || null
      };
    }).filter(Boolean);
    return {
      labels,
      datasets,
      entries: chronological,
      scoreLabels: { ...RISK_SCORE_LABELS },
      patientScoreLabels: { ...PATIENT_RISK_SCORE_LABELS }
    };
  }
  function resolveChartGlobal() {
    if (typeof window !== "undefined" && window.Chart) return window.Chart;
    if (typeof globalThis !== "undefined" && globalThis.Chart) return globalThis.Chart;
    return null;
  }
  function createRiskHistoryChart(canvas, { legendEl } = {}) {
    const hiddenClass = "d-none";
    const container = canvas ? canvas.parentElement : null;
    const wrapper = canvas && typeof canvas.closest === "function" ? canvas.closest(".risk-history-chart") || container || canvas.parentElement : container || canvas ? canvas.parentElement : null;
    if (!canvas || typeof canvas.getContext !== "function") {
      if (canvas && canvas.classList) canvas.classList.add(hiddenClass);
      if (container && container.classList && container !== canvas) container.classList.add(hiddenClass);
      if (wrapper && wrapper.classList && wrapper !== container) wrapper.classList.add(hiddenClass);
      if (legendEl) legendEl.innerHTML = "";
      return {
        update() {
          if (canvas && canvas.classList) canvas.classList.add(hiddenClass);
          if (container && container.classList && container !== canvas) container.classList.add(hiddenClass);
          if (wrapper && wrapper.classList && wrapper !== container) wrapper.classList.add(hiddenClass);
          if (legendEl) legendEl.innerHTML = "";
        },
        destroy() {
        }
      };
    }
    let chartInstance = null;
    let latestEntries = [];
    let themeChangeHandler = null;
    let chartReadyHandler = null;
    let retryHandle = null;
    let retryAttempts = 0;
    const MAX_RETRY_ATTEMPTS = 40;
    function hideChartElements() {
      if (canvas && canvas.classList) canvas.classList.add(hiddenClass);
      if (container && container.classList && container !== canvas) container.classList.add(hiddenClass);
      if (wrapper && wrapper.classList && wrapper !== container) wrapper.classList.add(hiddenClass);
    }
    function detachThemeChangeListener() {
      if (!themeChangeHandler || typeof document === "undefined" || !document.removeEventListener) return;
      document.removeEventListener("theme:change", themeChangeHandler);
      themeChangeHandler = null;
    }
    function ensureThemeChangeListener() {
      if (themeChangeHandler || typeof document === "undefined" || !document.addEventListener) return;
      themeChangeHandler = () => {
        if (chartInstance || Array.isArray(latestEntries) && latestEntries.length) {
          update(latestEntries);
        }
      };
      document.addEventListener("theme:change", themeChangeHandler);
    }
    function cancelRetry() {
      if (!retryHandle) return;
      if (typeof clearTimeout === "function") {
        clearTimeout(retryHandle);
      }
      retryHandle = null;
    }
    function scheduleRetry() {
      cancelRetry();
      if (retryAttempts >= MAX_RETRY_ATTEMPTS) return;
      retryAttempts += 1;
      const delay = Math.min(250 * retryAttempts, 2e3);
      if (typeof setTimeout === "function") {
        retryHandle = setTimeout(() => {
          retryHandle = null;
          update(latestEntries);
        }, delay);
      }
    }
    function ensureFallbackLoader() {
      if (typeof window === "undefined") return;
      try {
        if (typeof window.__ensureWorkspaceChartJs === "function") {
          window.__ensureWorkspaceChartJs();
        }
        if (typeof window.__ensureRiskEvalChartJs === "function") {
          window.__ensureRiskEvalChartJs();
        }
      } catch (_) {
      }
    }
    function ensureChartReadyListener() {
      if (chartReadyHandler || typeof document === "undefined" || !document.addEventListener) return;
      chartReadyHandler = () => {
        cancelRetry();
        retryAttempts = 0;
        update(latestEntries);
      };
      document.addEventListener("risk-history:chart-ready", chartReadyHandler);
    }
    function detachChartReadyListener() {
      if (!chartReadyHandler || typeof document === "undefined" || !document.removeEventListener) return;
      document.removeEventListener("risk-history:chart-ready", chartReadyHandler);
      chartReadyHandler = null;
    }
    function destroyChart() {
      cancelRetry();
      if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
      }
      latestEntries = [];
      if (legendEl) legendEl.innerHTML = "";
      hideChartElements();
      detachThemeChangeListener();
      detachChartReadyListener();
    }
    function renderLegend(datasets, palette) {
      if (!legendEl) return;
      legendEl.innerHTML = "";
      legendEl.style.color = palette.textSecondary;
      if (!datasets || !datasets.length) return;
      const list = document.createElement("div");
      list.className = "d-flex flex-wrap gap-3";
      legendEl.appendChild(list);
      datasets.forEach((dataset) => {
        if (!dataset) return;
        const item = document.createElement("div");
        item.className = "d-flex align-items-center gap-2";
        const swatch = document.createElement("span");
        swatch.className = "d-inline-block rounded-circle border";
        swatch.style.width = "0.75rem";
        swatch.style.height = "0.75rem";
        const color = dataset.borderColor || (Array.isArray(dataset.pointBackgroundColor) ? dataset.pointBackgroundColor.find((value) => value) : dataset.pointBackgroundColor);
        swatch.style.backgroundColor = color || getBootstrapColor("secondary");
        swatch.style.borderColor = colorWithAlpha(palette.borderColor, 0.5);
        item.appendChild(swatch);
        const label = document.createElement("span");
        label.textContent = dataset.label || "";
        label.style.color = palette.textSecondary;
        item.appendChild(label);
        if (dataset.description) {
          const desc = document.createElement("small");
          desc.className = "d-block";
          desc.textContent = dataset.description;
          desc.style.color = colorWithAlpha(palette.textSecondary, 0.75);
          item.appendChild(desc);
        }
        list.appendChild(item);
      });
    }
    ensureChartReadyListener();
    function update(entries = []) {
      latestEntries = Array.isArray(entries) ? entries.slice() : [];
      const ChartGlobal = resolveChartGlobal();
      if (!ChartGlobal) {
        if (legendEl) legendEl.innerHTML = "";
        hideChartElements();
        ensureFallbackLoader();
        scheduleRetry();
        return;
      }
      cancelRetry();
      retryAttempts = 0;
      const prepared = prepareRiskHistoryChartData(latestEntries);
      if (!prepared.datasets.length) {
        destroyChart();
        return;
      }
      const palette = getChartThemePalette();
      const overallAxisId = "yOverall";
      const patientAxisId = "yPatient";
      const coverageAxisId = "yCoverage";
      const hasPatientAxis = prepared.datasets.some((dataset) => dataset.axis === "patient");
      const hasCoverageAxis = prepared.datasets.some((dataset) => dataset.axis === "coverage");
      const data = {
        labels: prepared.labels,
        datasets: prepared.datasets.map((series) => {
          const baseColor = series.colorOverride ? series.colorOverride : getBootstrapColor(series.variant || series.defaultVariant || "secondary");
          const fillColor = colorWithAlpha(baseColor, 0.12);
          const severityColors = series.points.map((point) => getBootstrapColor(point.variant || series.variant || series.defaultVariant || "secondary"));
          const axisId = series.axis === "patient" ? patientAxisId : series.axis === "coverage" ? coverageAxisId : overallAxisId;
          const datasetConfig = {
            label: series.label,
            data: series.data,
            borderColor: baseColor,
            backgroundColor: fillColor,
            pointBackgroundColor: severityColors.map((color) => colorWithAlpha(color, 0.9)),
            pointBorderColor: severityColors,
            pointRadius: 4,
            pointHoverRadius: 6,
            spanGaps: true,
            tension: 0.25,
            yAxisID: axisId,
            valueType: series.valueType || "risk",
            description: series.description || ""
          };
          if (series.chartType) {
            datasetConfig.type = series.chartType;
          }
          if (series.style && typeof series.style === "object") {
            Object.assign(datasetConfig, series.style);
          }
          return datasetConfig;
        })
      };
      const axisGridColor = colorWithAlpha(palette.borderColor, 0.35);
      const tooltipBorderColor = colorWithAlpha(palette.borderColor, 0.6);
      const tooltipBackground = colorWithAlpha(palette.cardBg, 0.96);
      const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: tooltipBackground,
            borderColor: tooltipBorderColor,
            borderWidth: 1,
            titleColor: palette.textPrimary,
            bodyColor: palette.textPrimary,
            displayColors: false,
            callbacks: {
              label(context) {
                const dataset = prepared.datasets[context.datasetIndex];
                if (!dataset) return "";
                const point = dataset.points ? dataset.points[context.dataIndex] : null;
                const label = dataset.label || "";
                if (dataset.valueType === "percentage") {
                  const parsedValue = typeof context.parsed.y === "number" ? context.parsed.y : point && typeof point.score === "number" ? point.score : null;
                  const valueLabel2 = Number.isFinite(parsedValue) ? formatPercentageLabel(Number(parsedValue)) : point && point.label ? point.label : "\u2014";
                  const meta = point && point.meta ? point.meta : {};
                  const implemented = Number.isFinite(meta.implementedCount) ? meta.implementedCount : null;
                  const total = Number.isFinite(meta.totalThreats) ? meta.totalThreats : null;
                  const counts = Number.isFinite(implemented) && Number.isFinite(total) ? ` (${implemented}/${total} threats)` : "";
                  return `${label}: ${valueLabel2}${counts}`;
                }
                const valueLabel = point && point.label ? point.label : "\u2014";
                return `${label}: ${valueLabel}`;
              }
            }
          }
        },
        scales: {
          [overallAxisId]: {
            suggestedMin: 0,
            suggestedMax: 4,
            ticks: {
              stepSize: 1,
              color: palette.textSecondary,
              callback(value) {
                return prepared.scoreLabels[value] || "";
              }
            },
            title: {
              display: true,
              text: "Overall risk scale",
              color: palette.textSecondary
            },
            grid: {
              drawBorder: false,
              color: axisGridColor
            }
          },
          x: {
            ticks: {
              autoSkip: true,
              maxRotation: 0,
              color: palette.textSecondary
            },
            grid: {
              display: false,
              color: colorWithAlpha(palette.borderColor, 0.2)
            },
            border: {
              color: colorWithAlpha(palette.borderColor, 0.4)
            }
          }
        }
      };
      if (hasPatientAxis) {
        options.scales[patientAxisId] = {
          position: "right",
          suggestedMin: 0,
          suggestedMax: 4,
          ticks: {
            stepSize: 1,
            color: palette.textSecondary,
            callback(value) {
              return prepared.patientScoreLabels[value] || "";
            }
          },
          title: {
            display: true,
            text: "Patient risk scale",
            color: palette.textSecondary
          },
          grid: {
            drawBorder: false,
            drawOnChartArea: false,
            color: axisGridColor
          }
        };
      }
      if (hasCoverageAxis) {
        options.scales[coverageAxisId] = {
          position: "right",
          offset: hasPatientAxis,
          suggestedMin: 0,
          suggestedMax: 100,
          beginAtZero: true,
          ticks: {
            stepSize: 20,
            color: palette.textSecondary,
            callback(value) {
              const numeric = Number(value);
              if (!Number.isFinite(numeric)) return "";
              return `${numeric}%`;
            }
          },
          title: {
            display: true,
            text: "Mitigation coverage",
            color: palette.textSecondary
          },
          grid: {
            drawBorder: false,
            drawOnChartArea: false,
            color: colorWithAlpha(palette.borderColor, 0.2)
          }
        };
      }
      if (!chartInstance) {
        chartInstance = new ChartGlobal(canvas.getContext("2d"), {
          type: "line",
          data,
          options
        });
      } else {
        chartInstance.data = data;
        chartInstance.options = options;
        chartInstance.update();
      }
      if (canvas && canvas.classList) canvas.classList.remove(hiddenClass);
      if (container && container.classList && container !== canvas) container.classList.remove(hiddenClass);
      if (wrapper && wrapper.classList && wrapper !== container) wrapper.classList.remove(hiddenClass);
      renderLegend(data.datasets, palette);
      ensureThemeChangeListener();
    }
    return {
      update(entries) {
        update(entries);
      },
      destroy() {
        destroyChart();
      }
    };
  }
  function normaliseRiskHistoryEntry(entry) {
    if (!entry || typeof entry !== "object") return null;
    if (entry.__normalizedRiskHistory) return entry;
    const reportId = entry.reportId != null ? String(entry.reportId).trim() : "";
    if (!reportId) return null;
    const reportNameRaw = entry.reportName != null ? String(entry.reportName) : "";
    const generatedAt = entry.generatedAt ? String(entry.generatedAt) : "";
    const createdAt = entry.createdAt ? String(entry.createdAt) : "";
    const updatedAt = entry.updatedAt ? String(entry.updatedAt) : "";
    const timestampSources = [generatedAt, updatedAt, createdAt];
    let generatedTimestamp = null;
    for (const source of timestampSources) {
      if (!source) continue;
      const parsed = Date.parse(source);
      if (!Number.isNaN(parsed)) {
        generatedTimestamp = parsed;
        break;
      }
    }
    const normalized = {
      __normalizedRiskHistory: true,
      reportId,
      reportName: reportNameRaw.trim() || reportId,
      generatedAt,
      updatedAt,
      createdAt,
      generatedTimestamp,
      overallRisk: entry.overallRisk != null ? String(entry.overallRisk) : "",
      patientImpact: entry.patientImpact != null ? String(entry.patientImpact) : "",
      patientRiskGrade: entry.patientRiskGrade != null ? String(entry.patientRiskGrade) : "",
      severityRiskGrade: entry.severityRiskGrade != null ? String(entry.severityRiskGrade) : "",
      confidence: entry.confidence != null ? String(entry.confidence) : "",
      summary: entry.summary != null ? String(entry.summary) : ""
    };
    const parsedTotalThreats = parseNonNegativeInt(entry.totalThreats);
    const parsedImplemented = parseNonNegativeInt(entry.implementedCount);
    let parsedPending = parseNonNegativeInt(entry.pendingCount);
    const hasMitigationCounts = [parsedTotalThreats, parsedImplemented, parsedPending].some((value) => Number.isFinite(value));
    if (!Number.isFinite(parsedPending) && Number.isFinite(parsedTotalThreats) && Number.isFinite(parsedImplemented)) {
      parsedPending = Math.max(parsedTotalThreats - parsedImplemented, 0);
    }
    normalized.totalThreats = Number.isFinite(parsedTotalThreats) ? parsedTotalThreats : 0;
    normalized.implementedCount = Number.isFinite(parsedImplemented) ? parsedImplemented : 0;
    normalized.pendingCount = Number.isFinite(parsedPending) ? parsedPending : Math.max(normalized.totalThreats - normalized.implementedCount, 0);
    normalized.__hasMitigationCounts = hasMitigationCounts;
    const percentSources = [
      entry.mitigationCoverage,
      entry.implementedPercent,
      entry.coveragePercent
    ];
    let mitigationCoverage = null;
    for (const candidate of percentSources) {
      const parsed = parsePercentageValue(candidate);
      if (Number.isFinite(parsed)) {
        mitigationCoverage = parsed;
        break;
      }
    }
    if (!Number.isFinite(mitigationCoverage) && hasMitigationCounts) {
      if (Number.isFinite(parsedTotalThreats) && parsedTotalThreats > 0 && Number.isFinite(parsedImplemented)) {
        mitigationCoverage = parsedImplemented / parsedTotalThreats * 100;
      } else if (Number.isFinite(parsedTotalThreats) && parsedTotalThreats === 0) {
        mitigationCoverage = Number.isFinite(parsedImplemented) && parsedImplemented > 0 ? 100 : 0;
      } else {
        mitigationCoverage = normalized.implementedCount > 0 ? 100 : 0;
      }
    }
    if (Number.isFinite(mitigationCoverage)) {
      const bounded = Math.max(0, Math.min(100, mitigationCoverage));
      const rounded = Number(bounded.toFixed(2));
      normalized.mitigationCoverage = rounded;
      normalized.implementedPercent = rounded;
    } else if (hasMitigationCounts) {
      normalized.mitigationCoverage = 0;
      normalized.implementedPercent = 0;
    }
    let pendingPercent = parsePercentageValue(entry.pendingPercent);
    if (!Number.isFinite(pendingPercent) && Number.isFinite(normalized.mitigationCoverage)) {
      pendingPercent = Math.max(0, 100 - normalized.mitigationCoverage);
    }
    if (Number.isFinite(pendingPercent)) {
      normalized.pendingPercent = Number(Math.max(0, Math.min(100, pendingPercent)).toFixed(2));
    } else if (hasMitigationCounts) {
      const inferred = Math.max(0, 100 - (Number.isFinite(normalized.mitigationCoverage) ? normalized.mitigationCoverage : 0));
      normalized.pendingPercent = Number(inferred.toFixed(2));
    }
    if (entry.legacy) normalized.legacy = true;
    return normalized;
  }
  function sortRiskHistoryEntries(entries) {
    if (!Array.isArray(entries)) return [];
    const mapped = entries.map((item) => normaliseRiskHistoryEntry(item)).filter(Boolean);
    mapped.sort((a, b) => {
      const aTs = typeof a.generatedTimestamp === "number" ? a.generatedTimestamp : -Infinity;
      const bTs = typeof b.generatedTimestamp === "number" ? b.generatedTimestamp : -Infinity;
      if (aTs === bTs) {
        return String(b.reportId).localeCompare(String(a.reportId));
      }
      return bTs - aTs;
    });
    return mapped;
  }
  var exported = {
    formatRiskHistoryDate,
    normaliseRiskHistoryEntry,
    riskLevelToVariant,
    sortRiskHistoryEntries,
    truncateRiskSummary,
    prepareRiskHistoryChartData,
    createRiskHistoryChart
  };
  if (typeof window !== "undefined") {
    window.RiskHistoryUtils = Object.assign({}, window.RiskHistoryUtils || {}, exported);
  }

  // js/risk-stats.mjs
  function normaliseMitigationFlag(value) {
    if (typeof value === "boolean") return value;
    if (typeof value === "number") return value !== 0;
    if (typeof value === "string") {
      const lowered = value.trim().toLowerCase();
      return ["1", "true", "yes", "implemented", "complete", "done"].includes(lowered);
    }
    return !!value;
  }
  function summariseThreatForStats(threat) {
    if (!threat || typeof threat !== "object") return null;
    const name = threat.name != null ? String(threat.name) : "";
    const id = threat.id != null ? String(threat.id) : "";
    const categoryRaw = threat.category != null ? String(threat.category).trim() : "";
    const category = categoryRaw || "Uncategorized";
    const patientSeverity = threat.patientSafetyImpact != null ? String(threat.patientSafetyImpact).trim() : "";
    let severity = "";
    let cvssSeverity = "";
    if (threat.cvss && typeof threat.cvss === "object" && threat.cvss.severity) {
      cvssSeverity = String(threat.cvss.severity).trim();
      severity = cvssSeverity;
    }
    if (!severity && patientSeverity) {
      severity = patientSeverity;
    }
    return {
      id,
      name,
      severity,
      category,
      patientSeverity,
      cvssSeverity
    };
  }
  function extractRiskModelStats(model) {
    if (!model || typeof model !== "object") return null;
    const threats = Array.isArray(model.threats) ? model.threats.filter((t) => t && typeof t === "object") : [];
    if (!threats.length) {
      return {
        totalThreats: 0,
        implementedCount: 0,
        pendingCount: 0,
        pendingThreats: [],
        categoryTotals: {},
        patientSeverityTotals: {},
        cvssSeverityTotals: {},
        severityTotals: {}
      };
    }
    let implementedCount = 0;
    const pendingThreats = [];
    const categoryTotals = {};
    const patientSeverityTotals = {};
    const cvssSeverityTotals = {};
    const severityTotals = {};
    let cvssScoreSum = 0;
    let cvssScoreCount = 0;
    const cvssScoreBySeverity = {};
    const increment = (target, rawValue, fallback = "") => {
      let label = "";
      if (rawValue != null) {
        label = String(rawValue).trim();
      }
      if (!label && fallback) label = fallback;
      if (!label) return "";
      const current = target[label];
      const base = typeof current === "number" && Number.isFinite(current) ? current : parseInt(current, 10);
      target[label] = Number.isFinite(base) ? base + 1 : 1;
      return label;
    };
    threats.forEach((threat) => {
      const categoryLabel = increment(categoryTotals, threat.category, "Uncategorized");
      const patientLabel = increment(patientSeverityTotals, threat.patientSafetyImpact);
      let cvssLabel = "";
      let severityLabel = "";
      let cvssBaseScore = null;
      if (threat.cvss && typeof threat.cvss === "object") {
        cvssLabel = increment(cvssSeverityTotals, threat.cvss.severity);
        if (cvssLabel) severityLabel = cvssLabel;
        if (Object.prototype.hasOwnProperty.call(threat.cvss, "baseScore")) {
          const rawScore = threat.cvss.baseScore;
          const numericScore = typeof rawScore === "number" ? rawScore : parseFloat(String(rawScore));
          if (Number.isFinite(numericScore)) {
            cvssBaseScore = numericScore;
          }
        }
      }
      if (!severityLabel && patientLabel) {
        severityLabel = patientLabel;
      }
      if (severityLabel) {
        increment(severityTotals, severityLabel);
      }
      if (normaliseMitigationFlag(threat.mitigationImplemented)) {
        implementedCount += 1;
      } else {
        const summary = summariseThreatForStats(threat);
        if (summary) pendingThreats.push(summary);
      }
      if (cvssBaseScore != null) {
        cvssScoreSum += cvssBaseScore;
        cvssScoreCount += 1;
        if (cvssLabel) {
          const existing = cvssScoreBySeverity[cvssLabel] || { sum: 0, count: 0 };
          existing.sum += cvssBaseScore;
          existing.count += 1;
          cvssScoreBySeverity[cvssLabel] = existing;
        }
      }
    });
    const stats = {
      totalThreats: threats.length,
      implementedCount,
      pendingCount: Math.max(threats.length - implementedCount, 0),
      pendingThreats,
      categoryTotals,
      patientSeverityTotals,
      cvssSeverityTotals,
      severityTotals
    };
    if (cvssScoreCount > 0) {
      const averages = {
        overall: {
          count: cvssScoreCount,
          average: cvssScoreSum / cvssScoreCount
        }
      };
      const bySeverity = {};
      Object.keys(cvssScoreBySeverity).forEach((label) => {
        const entry = cvssScoreBySeverity[label];
        if (!entry || !entry.count) return;
        bySeverity[label] = {
          count: entry.count,
          average: entry.sum / entry.count
        };
      });
      if (Object.keys(bySeverity).length) {
        averages.bySeverity = bySeverity;
      }
      stats.cvssAverages = averages;
    }
    return stats;
  }
  function deriveEvaluationStats(evaluation) {
    const result = { stats: null, pendingThreats: [], source: "none" };
    if (evaluation && typeof evaluation === "object") {
      const rawStats = evaluation.modelStats;
      if (rawStats && typeof rawStats === "object") {
        const normaliseMap = (input) => {
          if (!input || typeof input !== "object") return {};
          return Object.entries(input).reduce((acc, [label, value]) => {
            const key = label != null ? String(label) : "";
            if (!key) return acc;
            const numeric = typeof value === "number" && Number.isFinite(value) ? value : parseInt(value, 10);
            if (!Number.isFinite(numeric)) return acc;
            acc[key] = numeric;
            return acc;
          }, {});
        };
        const normaliseAverage = (input) => {
          if (!input || typeof input !== "object") return null;
          const countRaw = input.count;
          const avgRaw = input.average;
          const count = typeof countRaw === "number" && Number.isFinite(countRaw) ? countRaw : parseInt(countRaw, 10);
          const average = typeof avgRaw === "number" && Number.isFinite(avgRaw) ? avgRaw : parseFloat(avgRaw);
          const normalised = {};
          if (Number.isFinite(count)) normalised.count = count;
          if (Number.isFinite(average)) normalised.average = average;
          return Object.keys(normalised).length ? normalised : null;
        };
        const stats = {
          totalThreats: Number.isFinite(rawStats.totalThreats) ? rawStats.totalThreats : parseInt(rawStats.totalThreats, 10),
          implementedCount: Number.isFinite(rawStats.implementedCount) ? rawStats.implementedCount : parseInt(rawStats.implementedCount, 10),
          pendingCount: Number.isFinite(rawStats.pendingCount) ? rawStats.pendingCount : parseInt(rawStats.pendingCount, 10),
          pendingThreats: Array.isArray(rawStats.pendingThreats) ? rawStats.pendingThreats.filter((item) => item && typeof item === "object").map((item) => ({
            id: item.id != null ? String(item.id) : "",
            name: item.name != null ? String(item.name) : "",
            severity: item.severity != null ? String(item.severity) : "",
            category: item.category != null ? String(item.category) : "",
            patientSeverity: item.patientSeverity != null ? String(item.patientSeverity) : "",
            cvssSeverity: item.cvssSeverity != null ? String(item.cvssSeverity) : ""
          })) : [],
          categoryTotals: normaliseMap(rawStats.categoryTotals),
          patientSeverityTotals: normaliseMap(rawStats.patientSeverityTotals),
          cvssSeverityTotals: normaliseMap(rawStats.cvssSeverityTotals),
          severityTotals: normaliseMap(rawStats.severityTotals)
        };
        if (!Number.isFinite(stats.totalThreats)) stats.totalThreats = 0;
        if (!Number.isFinite(stats.implementedCount)) stats.implementedCount = 0;
        if (!Number.isFinite(stats.pendingCount)) stats.pendingCount = Math.max(stats.totalThreats - stats.implementedCount, 0);
        const cvssAverages = rawStats.cvssAverages && typeof rawStats.cvssAverages === "object" ? rawStats.cvssAverages : null;
        if (cvssAverages) {
          const averages = {};
          const overall = normaliseAverage(cvssAverages.overall);
          if (overall) averages.overall = overall;
          if (cvssAverages.bySeverity && typeof cvssAverages.bySeverity === "object") {
            const bySeverity = {};
            Object.entries(cvssAverages.bySeverity).forEach(([label, entry]) => {
              const normalised = normaliseAverage(entry);
              if (!normalised) return;
              const key = label != null ? String(label) : "";
              if (!key) return;
              bySeverity[key] = normalised;
            });
            if (Object.keys(bySeverity).length) averages.bySeverity = bySeverity;
          }
          if (Object.keys(averages).length) stats.cvssAverages = averages;
        }
        result.stats = stats;
        result.pendingThreats = stats.pendingThreats.slice();
        result.source = "evaluation";
      }
      if (evaluation.modelSnapshot && evaluation.modelSnapshot.threats) {
        const threats = Array.isArray(evaluation.modelSnapshot.threats) ? evaluation.modelSnapshot.threats : [];
        const pending = threats.filter((t) => !normaliseMitigationFlag(t && t.mitigationImplemented)).map((threat) => summariseThreatForStats(threat)).filter(Boolean);
        if (!result.stats) {
          const snapshotStats = extractRiskModelStats({ threats });
          if (snapshotStats) {
            result.stats = snapshotStats;
            result.source = "evaluation";
            result.pendingThreats = snapshotStats.pendingThreats.slice();
          }
        }
        if (!result.pendingThreats.length && pending.length) {
          result.pendingThreats = pending;
          if (result.stats) {
            if (!result.stats.pendingThreats || !result.stats.pendingThreats.length) {
              result.stats.pendingThreats = pending.slice();
            }
            if (!Number.isFinite(result.stats.pendingCount)) {
              result.stats.pendingCount = pending.length;
            }
          }
        }
      }
    }
    if (!result.stats) {
      const model = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
      const fallbackStats = extractRiskModelStats(model);
      if (fallbackStats) {
        result.stats = fallbackStats;
        result.pendingThreats = fallbackStats.pendingThreats.slice();
        result.source = "model";
      }
    }
    return result;
  }

  // js/main.js
  document.addEventListener("DOMContentLoaded", () => {
    const runtime = createRuntime({
      errorAlert: document.getElementById("errorAlert"),
      errorMessage: document.getElementById("errorMessage"),
      errorBlob: document.getElementById("errorBlob"),
      errorBlobIcon: document.querySelector("#errorBlob .blob-shape"),
      errorFireflies: document.getElementById("errorFireflies")
    });
    const {
      attachGlobalErrorHandlers,
      hideError,
      minifyPrompt,
      sanitizeModelForGuided,
      showError,
      showSuccess
    } = runtime;
    attachGlobalErrorHandlers();
    const llmHistoryAnalysisModalEl = document.getElementById("llmHistoryAnalysisModal");
    const llmHistoryAnalysisTitle = llmHistoryAnalysisModalEl ? llmHistoryAnalysisModalEl.querySelector('[data-history-analysis="title"]') : null;
    const llmHistoryAnalysisSummary = llmHistoryAnalysisModalEl ? llmHistoryAnalysisModalEl.querySelector('[data-history-analysis="summary"]') : null;
    const llmHistoryAnalysisSectionPrompt = llmHistoryAnalysisModalEl ? llmHistoryAnalysisModalEl.querySelector('[data-history-analysis-section="prompt"]') : null;
    const llmHistoryAnalysisSectionResponse = llmHistoryAnalysisModalEl ? llmHistoryAnalysisModalEl.querySelector('[data-history-analysis-section="response"]') : null;
    const llmHistoryAnalysisSectionSystem = llmHistoryAnalysisModalEl ? llmHistoryAnalysisModalEl.querySelector('[data-history-analysis-section="system"]') : null;
    const llmHistoryAnalysisPrompt = llmHistoryAnalysisModalEl ? llmHistoryAnalysisModalEl.querySelector('[data-history-analysis="prompt"]') : null;
    const llmHistoryAnalysisResponse = llmHistoryAnalysisModalEl ? llmHistoryAnalysisModalEl.querySelector('[data-history-analysis="response"]') : null;
    const llmHistoryAnalysisSystem = llmHistoryAnalysisModalEl ? llmHistoryAnalysisModalEl.querySelector('[data-history-analysis="system"]') : null;
    let llmHistoryAnalysisModalInstance = null;
    const formatAnalysisLength = (value) => {
      if (value === void 0 || value === null) return "\u2014";
      const text = String(value);
      if (!text.trim()) return "0 chars";
      const charCount = text.length;
      const lineCount = text.split(/\r?\n/).length;
      const charsLabel = `${charCount.toLocaleString()} char${charCount === 1 ? "" : "s"}`;
      const linesLabel = `${lineCount.toLocaleString()} line${lineCount === 1 ? "" : "s"}`;
      return `${charsLabel} \xB7 ${linesLabel}`;
    };
    const formatAnalysisTimestamp = (value) => {
      if (!value) return "\u2014";
      try {
        const date = new Date(value);
        if (!Number.isNaN(date.getTime())) {
          return date.toLocaleString();
        }
      } catch (_) {
      }
      return String(value);
    };
    const formatTokenStat2 = (value) => {
      const numeric = Number(value);
      if (!Number.isFinite(numeric)) return "\u2014";
      const rounded = Math.round(numeric);
      return `${rounded.toLocaleString()} token${rounded === 1 ? "" : "s"}`;
    };
    const formatDurationStat2 = (value) => {
      const numeric = Number(value);
      if (!Number.isFinite(numeric) || numeric < 0) return "\u2014";
      if (numeric >= 1e3) {
        const seconds = numeric / 1e3;
        const precision = seconds >= 10 ? 1 : 2;
        return `${seconds.toFixed(precision)} s`;
      }
      return `${Math.round(numeric)} ms`;
    };
    const normaliseEvaluationLabel2 = (value) => {
      if (value === null || value === void 0) return "needs_review";
      const textValue = String(value).trim().toLowerCase();
      if (!textValue) return "needs_review";
      if (["correct", "ok", "pass", "true", "accurate"].includes(textValue)) return "correct";
      if (["incorrect", "fail", "false", "error"].includes(textValue)) return "incorrect";
      if (["partially_correct", "partial", "partially", "mixed", "uncertain"].includes(textValue)) return "partially_correct";
      if (["needs_review", "needsreview", "review", "unreviewed"].includes(textValue)) return "needs_review";
      return "needs_review";
    };
    const friendlyEvaluationLabel2 = (value) => {
      const label = normaliseEvaluationLabel2(value);
      if (label === "correct") return "Correct";
      if (label === "incorrect") return "Incorrect";
      if (label === "partially_correct") return "Partially correct";
      return "Needs review";
    };
    const formatLogStage2 = (value) => {
      if (value === null || value === void 0) return "\u2014";
      const text = String(value).trim().toLowerCase();
      if (!text) return "\u2014";
      switch (text) {
        case "mapping-llm":
          return "LLM Mapping";
        case "mapping-snapshot":
          return "Mapping Snapshot";
        case "mapping-snapshot-manual":
          return "Mapping Snapshot (manual)";
        case "narrative-llm":
          return "LLM Narrative";
        case "narrative-manual":
          return "Narrative (manual)";
        default:
          return text.split(/[-_]/g).filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
      }
    };
    const clearHistoryAnalysisModal = () => {
      if (llmHistoryAnalysisTitle) {
        llmHistoryAnalysisTitle.textContent = "LLM Interaction";
      }
      if (llmHistoryAnalysisSummary) {
        llmHistoryAnalysisSummary.innerHTML = "";
      }
      if (llmHistoryAnalysisPrompt) {
        llmHistoryAnalysisPrompt.textContent = "";
      }
      if (llmHistoryAnalysisResponse) {
        llmHistoryAnalysisResponse.textContent = "";
      }
      if (llmHistoryAnalysisSystem) {
        llmHistoryAnalysisSystem.textContent = "";
      }
      if (llmHistoryAnalysisSectionPrompt) {
        llmHistoryAnalysisSectionPrompt.classList.add("d-none");
      }
      if (llmHistoryAnalysisSectionResponse) {
        llmHistoryAnalysisSectionResponse.classList.add("d-none");
      }
      if (llmHistoryAnalysisSectionSystem) {
        llmHistoryAnalysisSectionSystem.classList.add("d-none");
      }
    };
    const ensureHistoryAnalysisModal = () => {
      if (!llmHistoryAnalysisModalEl || !window.bootstrap || !window.bootstrap.Modal) return null;
      if (!llmHistoryAnalysisModalInstance) {
        llmHistoryAnalysisModalInstance = window.bootstrap.Modal.getOrCreateInstance(llmHistoryAnalysisModalEl);
      }
      return llmHistoryAnalysisModalInstance;
    };
    const populateAnalysisSummary = (items) => {
      if (!llmHistoryAnalysisSummary) return;
      llmHistoryAnalysisSummary.innerHTML = "";
      if (!items || !items.length) {
        const emptyRow = document.createElement("div");
        emptyRow.className = "text-muted fst-italic";
        emptyRow.textContent = "No summary available.";
        llmHistoryAnalysisSummary.appendChild(emptyRow);
        return;
      }
      items.forEach((item) => {
        if (!item || !item.label) return;
        const dt = document.createElement("dt");
        dt.className = "col-sm-3 text-muted text-uppercase";
        dt.textContent = item.label;
        const dd = document.createElement("dd");
        dd.className = "col-sm-9 mb-2";
        dd.textContent = item.value || "\u2014";
        llmHistoryAnalysisSummary.appendChild(dt);
        llmHistoryAnalysisSummary.appendChild(dd);
      });
    };
    const setAnalysisSection = (sectionEl, contentEl, value) => {
      if (!sectionEl || !contentEl) return;
      const hasValue = value !== void 0 && value !== null && String(value).trim();
      sectionEl.classList.toggle("d-none", !hasValue);
      contentEl.textContent = hasValue ? String(value) : "";
    };
    if (llmHistoryAnalysisModalEl) {
      llmHistoryAnalysisModalEl.addEventListener("hidden.bs.modal", () => {
        clearHistoryAnalysisModal();
      });
    }
    document.addEventListener("llm-history:analyze", (event) => {
      const modal = ensureHistoryAnalysisModal();
      if (!modal) return;
      const detail = event && event.detail ? event.detail : {};
      const entry = detail.entry || {};
      const metadata = detail.metadata && typeof detail.metadata === "object" ? detail.metadata : {};
      const projectLabel = entry.projectDisplay || metadata.projectDisplay || entry.project || metadata.project || "";
      const sessionLabel = entry.session || metadata.session || "";
      const featureLabel = metadata.feature || entry.feature || "";
      const modelLabel = metadata.model || entry.model || "";
      const timestampValue = entry.createdAt || entry.created_at || metadata.createdAt || metadata.created_at || "";
      const stageRaw = metadata.logStage || entry.logStage || "";
      const stageLabel = formatLogStage2(stageRaw);
      const noteValue = metadata.regulationReference ? String(metadata.regulationReference).trim() : "";
      if (llmHistoryAnalysisTitle) {
        llmHistoryAnalysisTitle.textContent = deriveHistoryDirection(entry, metadata) || "LLM Interaction";
      }
      populateAnalysisSummary(
        [
          projectLabel ? { label: "Project", value: projectLabel } : null,
          sessionLabel ? { label: "Session", value: sessionLabel } : null,
          featureLabel ? { label: "Feature", value: featureLabel } : null,
          modelLabel ? { label: "Model", value: modelLabel } : null,
          timestampValue ? { label: "Timestamp", value: formatAnalysisTimestamp(timestampValue) } : null,
          stageRaw ? { label: "Stage", value: stageLabel } : null,
          { label: "Task prompt length", value: formatAnalysisLength(entry.prompt) },
          { label: "Model response length", value: formatAnalysisLength(entry.response) },
          { label: "Task prompt tokens", value: formatTokenStat2(metadata.promptTokenCount) },
          { label: "Response tokens", value: formatTokenStat2(metadata.responseTokenCount) },
          { label: "Total tokens", value: formatTokenStat2(metadata.totalTokenCount) },
          { label: "Duration", value: formatDurationStat2(metadata.responseDurationMs) },
          { label: "Guidance prompt", value: entry.systemMessage || metadata.systemMessage ? "Present" : "None" },
          noteValue ? { label: "Note", value: noteValue } : null
        ].filter(Boolean)
      );
      setAnalysisSection(llmHistoryAnalysisSectionPrompt, llmHistoryAnalysisPrompt, entry.prompt || "");
      setAnalysisSection(llmHistoryAnalysisSectionResponse, llmHistoryAnalysisResponse, entry.response || "");
      const systemMessage = entry.systemMessage || metadata.systemMessage || "";
      setAnalysisSection(llmHistoryAnalysisSectionSystem, llmHistoryAnalysisSystem, systemMessage);
      modal.show();
    });
    createIecFunctionalTool({ runtime });
    try {
      if (typeof taskId === "string" && taskId.startsWith("__project__:")) {
        const pname = taskId.split(":", 2)[1] || "";
        window.currentProjectName = pname;
        try {
          sessionStorage.setItem("activeProjectContext", pname);
        } catch (_) {
        }
      } else if (typeof window !== "undefined" && typeof window.currentProjectName === "undefined") {
        let stored = "";
        try {
          stored = sessionStorage.getItem("activeProjectContext") || "";
        } catch (_) {
        }
        window.currentProjectName = stored;
      }
    } catch (_) {
    }
    const RISK_SYSTEM_PROMPT_FALLBACK = `You are a seasoned medical device product security risk assessment expert. Review the provided threat model data and deliver a concise, actionable risk evaluation focused on medical patient safety, regulatory expectations, and cybersecurity posture.

Expect the payload to include the full JSON model with components, assets, data flows, threats (with CVSS if present), mitigations, attack trees, and kill chains.

Analyse and produce a single JSON object with this exact schema:
{
  "overallRisk": "Low/Medium/High/Critical",
  "patientImpact": "None/Negligible/Minor/Serious/Critical",
  "summary": "Short plain-language overview of current posture",
  "keyFindings": ["short bullet", "..." ] ,
  "gaps": [
    {
      "title": "Gap title",
      "description": "Why this gap matters",
      "severity": "Low/Medium/High/Critical"
    }
  ],
  "recommendations": [
    {
      "title": "Action title",
      "description": "Specific remediation steps",
      "priority": "Low/Medium/High"
    }
  ],
  "threatHighlights": [
    {
      "threatId": "ID if available",
      "name": "Threat name",
      "rationale": "Why this threat drives risk"
    }
  ],
  "residualConcerns": ["residual issue"],
  "confidence": "Low/Medium/High"
}

Guidelines:
- Calibrate overallRisk and patientImpact against identified threats, mitigations, and remaining gaps (patientImpact must use: None, Negligible, Minor, Serious, or Critical).
- Mention missing mitigations, process gaps, or assumptions explicitly in gaps/residualConcerns.
- Highlight threats that most influence the rating in threatHighlights (reference threat IDs when possible).
- Keep summary to 2-3 sentences targeted at security leadership and clinical risk stakeholders.
- Use balanced tone: acknowledge mitigations that reduce risk but emphasise remaining exposure.
- Return only valid JSON. Do not wrap in Markdown fences or add commentary.`;
    const COMPLIANCE_SYSTEM_PROMPT_FALLBACK = `You are a senior regulatory compliance specialist focused on medical device cybersecurity. Evaluate the provided JSON summarising project coverage across the FDA Cybersecurity Design Recommendations (Appendix 1) and IEC/TR 60601-4-5 foundational requirements. Fields labelled 'matched' or 'implemented' indicate whether the project currently maps to that regulatory expectation.

Respond ONLY with a JSON object using this schema:
{
  "summary": "2-3 sentence narrative of the current compliance posture",
  "overallCompliance": "High|Moderate|Low|Unknown",
  "strengths": [
    {
      "regulationId": "fda_appendix1 or iec_tr_60601_4_5",
      "details": "Short phrase highlighting a covered area (reference requirement IDs)"
    }
  ],
  "gaps": [
    {
      "regulationId": "...",
      "requirementId": "Use IDs exactly as provided (e.g., A-4, 1.1 RE(1))",
      "description": "Explain the deficiency and associated risk",
      "priority": "High|Medium|Low"
    }
  ],
  "recommendations": [
    {
      "title": "Action title",
      "description": "Concrete remediation guidance referencing the regulations",
      "priority": "High|Medium|Low"
    }
  ],
  "nextSteps": ["Optional sequenced steps for the team"],
  "confidence": "High|Medium|Low"
}

If a section has no applicable information, use an empty array []. Reference regulation and requirement IDs exactly as they appear in the input. Do not include Markdown fences or additional commentary.`;
    const EMB3D_REEVAL_PROMPT_FALLBACK = `You are a medical device product security specialist focused on maintaining MITRE EMB3D threat intelligence. Review the provided list of EMB3D-derived threats. Each entry includes its current fields plus a "missingFields" array describing which attributes still require content.

Only supply data for the fields listed in "missingFields" for each threat and leave all other information untouched.

Respond with a JSON object using this schema:
{
  "updates": [
    {
      "id": "TID-101",
      "patientSafetyImpact": "None|Negligible|Minor|Serious|Critical",
      "affectedComponents": ["componentId"],
      "affectedDataFlows": ["flowId"],
      "mitigationProposals": [{"text": "Action", "level": "foundational|intermediate|advanced"}],
      "mitigations": [{"name": "Mitigation", "description": ""}],
      "severity": "Low|Medium|High|Critical",
      "cvss": {"baseScore": 7.5, "vector": "CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N"},
      "cvssRationale": "Short rationale (<=1 sentence)",
      "notes": "Short rationale (<=1 sentence)"
    }
  ],
  "summary": "One to two sentence overview of what changed"
}

Guidelines:
- Limit updates to the fields listed in "missingFields" for each threat.
- Keep patientSafetyImpact to: None, Negligible, Minor, Serious, or Critical.
- Provide arrays or objects only when you have high confidence; otherwise omit the field entirely.
- Always include a CVSS v4.0 vector (with derived baseScore/severity when possible) and a concise cvssRationale when "cvss" appears in missingFields.
- Notes are optional but should be concise if provided.
- Return valid JSON with no Markdown fences or commentary.`;
    const EMB3D_ID_REGEX = /^tid-\d{3,}$/i;
    const EMB3D_PRIMARY_LABEL = "EMB3ED";
    function normalizeLabelValue(value) {
      return String(value || "").trim().toLowerCase();
    }
    function isEmb3dLikeLabel(value) {
      const normalized = normalizeLabelValue(value);
      if (!normalized) return false;
      if (normalized === "emb3d" || normalized === "emb3ed") return true;
      return normalized.startsWith("emb3d:") || normalized.includes("emb3d");
    }
    function ensureEmb3dLabels(list) {
      const labels = Array.isArray(list) ? list.map((value) => String(value)) : [];
      const seen = /* @__PURE__ */ new Set();
      const result = [];
      for (const label of labels) {
        const normalized = normalizeLabelValue(label);
        if (!normalized) continue;
        if (normalized === "emb3d" || normalized === "emb3ed") {
          continue;
        }
        if (!seen.has(normalized)) {
          seen.add(normalized);
          result.push(label);
        }
      }
      result.unshift(EMB3D_PRIMARY_LABEL);
      return result;
    }
    function cvssSeverityFromScore(score) {
      const value = Number(score);
      if (!Number.isFinite(value)) return "";
      if (value >= 9) return "Critical";
      if (value >= 7) return "High";
      if (value >= 4) return "Medium";
      if (value > 0) return "Low";
      if (value === 0) return "None";
      return "";
    }
    const COMPARISON_SYSTEM_PROMPT_FALLBACK = `You are a senior medical device product security assessor. You will compare two threat models.

Input provides two JSON blocks:
BASE_MODEL:
<base model JSON>
TARGET_MODEL:
<target model JSON>

Review them sequentially: first understand BASE_MODEL, then compare TARGET_MODEL against it.
Evaluate architecture, identified threats, mitigations, risk ratings, and patient safety impact.

Respond ONLY with a JSON object of this exact shape:
{
  "betterModel": "base" | "target" | "equal",
  "betterModelRationale": "Why the chosen model is stronger (or why they are equal)",
  "differences": [
    {
      "area": "architecture | threats | mitigations | risk | other",
      "base": "Short description of the base model aspect",
      "target": "Short description of the target model aspect",
      "impact": "Low | Medium | High | Critical",
      "notes": "1-3 sentences describing the practical implication"
    }
  ],
  "riskAssessment": {
    "base": {
      "risk": "Low | Medium | High | Critical",
      "strengths": ["bullet"],
      "weaknesses": ["bullet"]
    },
    "target": {
      "risk": "Low | Medium | High | Critical",
      "strengths": ["bullet"],
      "weaknesses": ["bullet"]
    }
  },
  "recommendations": [
    {
      "title": "Action title",
      "description": "Specific action the teams should take",
      "priority": "Low | Medium | High"
    }
  ],
  "summary": "2-3 sentence executive summary of key differences",
  "confidence": "Low | Medium | High"
}

Guidelines:
- If a list would be empty, use an empty list [].
- Keep entries concise (<= 3 sentences each).
- Highlight patient safety implications wherever relevant.
- Treat missing mitigations or unclear assumptions as weaknesses.
- Prefer objective comparisons (e.g., number/quality of mitigations) over opinion.
- Do not wrap the JSON in markdown fences; return raw JSON only.`;
    const FALLBACK_GUIDED_PROMPTS = {
      completeness: "You are an expert in application security threat modeling. Evaluate if the description has enough detail for STRIDE.",
      architecture: "You are a medical device product security architect.",
      architectureUpdate: "You are a medical device product security architect. Apply incremental updates to the existing model with precision.",
      stride: {
        Spoofing: "You are a medical device product security expert focusing on Spoofing threats.",
        Tampering: "You are a medical device product security expert focusing on Tampering threats.",
        Repudiation: "You are a medical device product security expert focusing on Repudiation threats.",
        "Information Disclosure": "You are a medical device product security expert focusing on Information Disclosure threats.",
        "Denial of Service": "You are a medical device product security expert focusing on Denial of Service threats.",
        "Elevation of Privilege": "You are a medical device product security expert focusing on Elevation of Privilege threats."
      },
      attackTree: "You are a medical device product security architect. Build a precise, actionable ATTACK TREE.",
      killChain: "You are a product security analyst. Build a precise CYBER KILL CHAIN for the selected scope.",
      risk: RISK_SYSTEM_PROMPT_FALLBACK,
      emb3d: EMB3D_REEVAL_PROMPT_FALLBACK,
      comparison: COMPARISON_SYSTEM_PROMPT_FALLBACK,
      compliance: COMPLIANCE_SYSTEM_PROMPT_FALLBACK,
      analysisReview: "You are the cross-workflow reviewer for the system description and STRIDE analysis. Provide actionable guidance the next reviewer loop should apply.",
      attackReview: "You are the cross-workflow reviewer for generated attack trees. Call out missing branches and precise adjustments for the next iteration.",
      killReview: "You are the cross-workflow reviewer for the cyber kill chain. Suggest refinements that strengthen coverage of every phase before the loop runs again.",
      riskReview: "You are the cross-workflow reviewer for the risk evaluation. Critique the summary and outline improvements focused on patient safety and regulatory readiness.",
      emb3dReview: "You are the cross-workflow reviewer for EMB3D updates. Review the changes and describe what should adjust before finalising the model.",
      comparisonReview: "You are the cross-workflow reviewer for model comparison outputs. Highlight concrete deltas to improve and what to re-run in the next iteration.",
      complianceReview: "You are the cross-workflow reviewer for compliance assessments. Assess coverage and note follow-up work the next reviewer loop should prioritise."
    };
    function createPromptManager() {
      const strideAliasToId = {
        spoofing: "stride.spoofing",
        tampering: "stride.tampering",
        repudiation: "stride.repudiation",
        "information disclosure": "stride.information_disclosure",
        "denial of service": "stride.dos",
        "elevation of privilege": "stride.eop"
      };
      const state = {
        catalog: [],
        byId: /* @__PURE__ */ new Map(),
        overrides: {},
        pending: /* @__PURE__ */ new Map(),
        guided: null,
        loading: null
      };
      function cleanOverride(value) {
        if (value === null || value === void 0) return null;
        const text = String(value).replace(/\r\n/g, "\n");
        if (!text.trim()) return null;
        return text.replace(/\s+$/u, "");
      }
      function applyData(data) {
        const rawCatalog = Array.isArray(data && data.catalog) ? data.catalog.slice() : [];
        rawCatalog.sort((a, b) => (a.order || 0) - (b.order || 0));
        state.catalog = rawCatalog.map((entry) => ({
          ...entry,
          default: typeof entry.default === "string" ? entry.default : "",
          effective: typeof entry.effective === "string" ? entry.effective : typeof entry.default === "string" ? entry.default : "",
          override: typeof entry.override === "string" ? entry.override : null,
          custom: Boolean(entry.custom)
        }));
        state.byId = /* @__PURE__ */ new Map();
        state.catalog.forEach((entry) => {
          state.byId.set(entry.id, entry);
        });
        state.overrides = { ...data && data.overrides ? data.overrides : {} };
        state.guided = data && data.guided ? data.guided : null;
        state.pending.clear();
      }
      async function load(force = false) {
        if (state.loading && !force) return state.loading;
        state.loading = (async () => {
          const res = await fetch("/prompts");
          const payload = await res.json();
          if (!res.ok) {
            throw new Error(payload && payload.error ? payload.error : `Failed to load prompts (${res.status})`);
          }
          applyData(payload);
          return payload;
        })();
        try {
          return await state.loading;
        } finally {
          state.loading = null;
        }
      }
      function inspect(id) {
        const entry = state.byId.get(id);
        if (!entry) return null;
        const hasPending2 = state.pending.has(id);
        const pendingValue = hasPending2 ? state.pending.get(id) : void 0;
        let currentValue;
        if (pendingValue !== void 0) {
          currentValue = pendingValue === null ? entry.default : pendingValue;
        } else if (typeof entry.override === "string") {
          currentValue = entry.override;
        } else if (typeof entry.effective === "string") {
          currentValue = entry.effective;
        } else {
          currentValue = entry.default;
        }
        const isCustom = pendingValue !== void 0 ? pendingValue !== null : Boolean(entry.custom);
        return {
          ...entry,
          currentValue: currentValue || "",
          isCustom,
          isDirty: hasPending2
        };
      }
      function getCatalog() {
        return state.catalog.map((entry) => inspect(entry.id)).filter(Boolean);
      }
      function getPrompt(id, fallback = "") {
        const entry = state.byId.get(id);
        if (!entry) return typeof fallback === "string" ? fallback : "";
        const pendingValue = state.pending.has(id) ? state.pending.get(id) : void 0;
        if (pendingValue !== void 0) {
          return pendingValue === null ? entry.default || "" : pendingValue;
        }
        if (typeof entry.override === "string") return entry.override;
        if (typeof entry.effective === "string") return entry.effective;
        return typeof fallback === "string" ? fallback : "";
      }
      function getStridePrompt(label, fallback = "") {
        const key = String(label || "").trim().toLowerCase();
        const id = strideAliasToId[key];
        if (!id) return typeof fallback === "string" ? fallback : "";
        return getPrompt(id, fallback);
      }
      function setPending(id, value) {
        const entry = state.byId.get(id);
        if (!entry) return null;
        const cleaned = cleanOverride(value);
        const persisted = typeof entry.override === "string" ? entry.override : null;
        if (cleaned === persisted) {
          state.pending.delete(id);
        } else {
          state.pending.set(id, cleaned);
        }
        return inspect(id);
      }
      function resetPrompt(id) {
        const entry = state.byId.get(id);
        if (!entry) return null;
        state.pending.set(id, null);
        return inspect(id);
      }
      function resetAll() {
        let touched = false;
        state.byId.forEach((entry, id) => {
          const persisted = typeof entry.override === "string" ? entry.override : null;
          if (persisted !== null || state.pending.has(id)) {
            state.pending.set(id, null);
            touched = true;
          }
        });
        return touched;
      }
      function hasPending() {
        return state.pending.size > 0;
      }
      function buildPayload() {
        const payload = { ...state.overrides };
        let changed = false;
        state.pending.forEach((value, id) => {
          changed = true;
          if (value === null) {
            delete payload[id];
          } else if (typeof value === "string" && value.trim()) {
            payload[id] = value;
          }
        });
        return { payload, changed };
      }
      async function save() {
        const { payload, changed } = buildPayload();
        if (!changed) {
          state.pending.clear();
          return null;
        }
        const res = await fetch("/prompts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ overrides: payload })
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data && data.error ? data.error : `Failed to save prompts (${res.status})`);
        }
        applyData(data);
        return data;
      }
      async function ensureGuided(force = false) {
        try {
          await load(force);
          return state.guided;
        } catch (err) {
          console.warn("Prompt manager failed to load guided prompts:", err);
          return null;
        }
      }
      return {
        load,
        ensureGuided,
        getPrompt,
        getStridePrompt,
        getCatalog,
        inspect,
        setPending,
        resetPrompt,
        resetAll,
        hasPending,
        save
      };
    }
    const promptManager = createPromptManager();
    console.info("[LLM] init start");
    const themeManager = createThemeManager({
      button: document.getElementById("themeToggleBtn"),
      icon: document.getElementById("themeToggleIcon"),
      menuButton: document.getElementById("themeMenuBtn"),
      modal: document.getElementById("themeManagerModal"),
      themeList: document.getElementById("themeManagerList"),
      nameInput: document.getElementById("themeNameInput"),
      colorGroups: document.querySelectorAll(".theme-color-group"),
      saveButton: document.getElementById("themeSaveBtn"),
      saveAsButton: document.getElementById("themeSaveAsBtn"),
      resetButton: document.getElementById("themeResetBtn"),
      deleteButton: document.getElementById("themeDeleteBtn"),
      createButton: document.getElementById("themeCreateBtn"),
      previewSwatch: document.getElementById("themePreviewSwatch"),
      diagramPresetSelect: document.getElementById("diagramThemeSelect"),
      attackTreePresetSelect: document.getElementById("attackTreeThemeSelect"),
      quickSelect: document.getElementById("themeQuickSelect")
    });
    if (typeof window !== "undefined") {
      window.__themeManager = themeManager;
    }
    themeManager.initialise();
    const descriptionForm = document.getElementById("architectureForm");
    const appDescription = document.getElementById("appDescription");
    const defaultDescriptionPlaceholder = appDescription ? appDescription.getAttribute("placeholder") : "";
    const modelSettingsGuidanceDesc = document.getElementById("modelSettingsGuidanceDesc");
    const guidedModeSwitch = document.getElementById("guidedModeSwitch");
    const copyPromptBtn = document.getElementById("copyPromptBtn");
    const guidedModeSwitchAtk = document.getElementById("guidedModeSwitchAtk");
    const copyPromptBtnAtk = document.getElementById("copyPromptBtnAtk");
    const sendClipboardBtnAtk = document.getElementById("sendClipboardBtnAtk");
    const guidedModeSwitchKC = document.getElementById("guidedModeSwitchKC");
    const copyPromptBtnKC = document.getElementById("copyPromptBtnKC");
    const sendClipboardBtnKC = document.getElementById("sendClipboardBtnKC");
    const guidedHelpKC = document.getElementById("guidedHelpKC");
    const guidedModeSwitchRisk = document.getElementById("guidedModeSwitchRisk");
    const copyPromptBtnRisk = document.getElementById("copyPromptBtnRisk");
    const sendClipboardBtnRisk = document.getElementById("sendClipboardBtnRisk");
    const guidedHelpRisk = document.getElementById("guidedHelpRisk");
    const guidedModeSwitchEmb3d = document.getElementById("guidedModeSwitchEmb3d");
    const copyPromptBtnEmb3d = document.getElementById("copyPromptBtnEmb3d");
    const sendClipboardBtnEmb3d = document.getElementById("sendClipboardBtnEmb3d");
    const guidedHelpEmb3d = document.getElementById("guidedHelpEmb3d");
    const guidedModeSwitchCompare = document.getElementById("guidedModeSwitchCompare");
    const copyPromptBtnCompare = document.getElementById("copyPromptBtnCompare");
    const sendClipboardBtnCompare = document.getElementById("sendClipboardBtnCompare");
    const guidedModeSwitchCompliance = document.getElementById("guidedModeSwitchCompliance");
    const copyPromptBtnCompliance = document.getElementById("copyPromptBtnCompliance");
    const sendClipboardBtnCompliance = document.getElementById("sendClipboardBtnCompliance");
    const guidedHelpCompliance = document.getElementById("guidedHelpCompliance");
    const complianceExpertRunBtn = document.getElementById("complianceExpertRunBtn");
    const reviewerControlContainers = document.querySelectorAll(".reviewer-controls[data-review-context]");
    const promptLibraryBtn = document.getElementById("promptLibraryBtn");
    const promptLibraryModalEl = document.getElementById("promptLibraryModal");
    const promptLibraryContainer = document.getElementById("promptLibraryContainer");
    const promptLibraryStatus = document.getElementById("promptLibraryStatus");
    const promptLibrarySaveBtn = document.getElementById("promptLibrarySaveBtn");
    const promptLibraryRestoreAllBtn = document.getElementById("promptLibraryRestoreAllBtn");
    const promptLibraryDirtyHint = document.getElementById("promptLibraryDirtyHint");
    const workflowStages = {
      analysis: "idle",
      stride: "idle",
      attack: "idle",
      kill: "idle",
      risk: "idle",
      emb3d: "idle",
      compare: "idle",
      compliance: "idle"
    };
    function setWorkflowStage(name, stage) {
      workflowStages[name] = stage;
      const guidedOn = !!(guided && guided.enabled);
      switch (name) {
        case "analysis": {
          const highlightAnalyze = stage === "start" && guidedOn;
          setAnalyzeBtnHighlight(highlightAnalyze);
          if (stage !== "start" || !guidedOn) setAnalyzeBtnHighlight(false);
          setCopyPromptHighlight(stage === "copy", "analysis");
          if (stage !== "copy") setCopyPromptHighlight(false, "analysis");
          break;
        }
        case "stride":
          setCopyPromptHighlight(stage === "copy" || stage === "start" && guidedOn, "stride");
          setSendClipboardHighlight(stage === "paste", "stride");
          break;
        case "attack":
          setAttackTreeBtnHighlight(stage === "start" && !guidedOn);
          setCopyPromptHighlight(stage === "copy" || stage === "start" && guidedOn, "attack");
          setSendClipboardHighlight(stage === "paste", "attack");
          break;
        case "kill":
          setKillChainBtnHighlight(stage === "start" && !guidedOn);
          setCopyPromptHighlight(stage === "copy" || stage === "start" && guidedOn, "kill");
          setSendClipboardHighlight(stage === "paste", "kill");
          break;
        case "risk":
          setRiskStartHighlight(stage === "start" && !guidedOn);
          setCopyPromptHighlight(stage === "copy" || stage === "start" && guidedOn, "risk");
          setSendClipboardHighlight(stage === "paste", "risk");
          break;
        case "emb3d":
          setEmb3dStartHighlight(stage === "start" && !guidedOn);
          setCopyPromptHighlight(stage === "copy" || stage === "start" && guidedOn, "emb3d");
          setSendClipboardHighlight(stage === "paste", "emb3d");
          break;
        case "compare":
          setCompareStartHighlight(stage === "start" && !guidedOn);
          setCopyPromptHighlight(stage === "copy" || stage === "start" && guidedOn, "compare");
          setSendClipboardHighlight(stage === "paste", "compare");
          break;
        case "compliance":
          setComplianceStartHighlight(stage === "start" && !guidedOn);
          setCopyPromptHighlight(stage === "copy" || stage === "start" && guidedOn, "compliance");
          setSendClipboardHighlight(stage === "paste", "compliance");
          break;
        default:
          break;
      }
    }
    function cssEscape(value) {
      if (typeof window !== "undefined" && window.CSS && typeof window.CSS.escape === "function") {
        return window.CSS.escape(value);
      }
      return String(value || "").replace(/[^a-zA-Z0-9_-]/g, "\\$&");
    }
    function makeDomId(prefix, value) {
      const safe = String(value || "").trim().replace(/[^a-zA-Z0-9_-]+/g, "-");
      return `${prefix}-${safe || "item"}`;
    }
    function setPromptLibraryStatus(message, level = "info") {
      if (!promptLibraryStatus) return;
      if (!message) {
        promptLibraryStatus.className = "alert d-none";
        promptLibraryStatus.textContent = "";
        return;
      }
      const variant = typeof level === "string" && level ? level : "info";
      promptLibraryStatus.className = `alert alert-${variant}`;
      promptLibraryStatus.textContent = message;
    }
    function formatPromptStatus(entry) {
      if (!entry) return "";
      if (entry.isDirty) return "Pending save";
      if (entry.isCustom) return "Custom override saved";
      return "Using default text";
    }
    function updatePromptLibraryDirtyState() {
      const dirty = promptManager.hasPending();
      if (promptLibraryDirtyHint) {
        promptLibraryDirtyHint.classList.toggle("d-none", !dirty);
      }
      if (promptLibrarySaveBtn) {
        promptLibrarySaveBtn.disabled = !dirty;
      }
    }
    function renderPromptLibrary() {
      if (!promptLibraryContainer) return;
      const catalog = promptManager.getCatalog();
      promptLibraryContainer.innerHTML = "";
      if (!catalog.length) {
        const empty = document.createElement("p");
        empty.className = "text-muted small mb-0";
        empty.textContent = "Prompt catalogue is unavailable.";
        promptLibraryContainer.appendChild(empty);
        updatePromptLibraryDirtyState();
        return;
      }
      const groups = /* @__PURE__ */ new Map();
      catalog.forEach((entry) => {
        const gid = entry.groupId || "general";
        if (!groups.has(gid)) {
          groups.set(gid, {
            id: gid,
            label: entry.groupLabel || gid,
            description: entry.groupDescription || "",
            order: entry.order || 0,
            items: []
          });
        }
        const group = groups.get(gid);
        group.order = Math.min(group.order, entry.order || group.order || 0);
        group.items.push(entry);
      });
      const orderedGroups = Array.from(groups.values()).sort((a, b) => (a.order || 0) - (b.order || 0));
      orderedGroups.forEach((group) => {
        group.items.sort((a, b) => (a.order || 0) - (b.order || 0));
        const section = document.createElement("section");
        section.className = "prompt-library-section";
        section.dataset.groupId = group.id;
        const header = document.createElement("div");
        header.className = "prompt-library-section-header";
        const title = document.createElement("h6");
        title.className = "prompt-library-section-title";
        title.textContent = group.label;
        header.appendChild(title);
        if (group.description) {
          const desc = document.createElement("p");
          desc.className = "prompt-library-section-desc text-muted small mb-0";
          desc.textContent = group.description;
          header.appendChild(desc);
        }
        section.appendChild(header);
        const cards = document.createElement("div");
        cards.className = "prompt-library-cards";
        group.items.forEach((entry) => {
          const card = document.createElement("article");
          card.className = "prompt-card prompt-card-collapsed";
          card.dataset.promptId = entry.id;
          if (entry.isCustom) card.classList.add("prompt-card-custom");
          if (entry.isDirty) card.classList.add("prompt-card-dirty");
          const initialExpanded = !!(entry.isCustom || entry.isDirty);
          if (initialExpanded) {
            card.classList.add("prompt-card-expanded");
            card.classList.remove("prompt-card-collapsed");
          }
          const toggleBtn = document.createElement("button");
          toggleBtn.type = "button";
          toggleBtn.className = "prompt-card-toggle";
          toggleBtn.setAttribute("aria-expanded", initialExpanded ? "true" : "false");
          const cardHeader = document.createElement("div");
          cardHeader.className = "prompt-card-header d-flex align-items-start justify-content-between gap-2";
          const titleWrap = document.createElement("div");
          const cardTitle = document.createElement("h6");
          cardTitle.className = "prompt-card-title mb-1";
          cardTitle.textContent = entry.label;
          titleWrap.appendChild(cardTitle);
          if (entry.usage) {
            const usage = document.createElement("div");
            usage.className = "prompt-card-usage text-muted small";
            usage.textContent = entry.usage;
            titleWrap.appendChild(usage);
          }
          cardHeader.appendChild(titleWrap);
          const badge = document.createElement("span");
          badge.className = "prompt-card-badge badge rounded-pill";
          badge.textContent = entry.isCustom ? "Custom" : "Default";
          cardHeader.appendChild(badge);
          toggleBtn.appendChild(cardHeader);
          const caretWrap = document.createElement("span");
          caretWrap.className = "prompt-card-caret-wrapper";
          const caret = document.createElement("i");
          caret.className = "prompt-card-caret bi bi-chevron-down";
          caret.setAttribute("aria-hidden", "true");
          caretWrap.appendChild(caret);
          toggleBtn.appendChild(caretWrap);
          card.appendChild(toggleBtn);
          const cardBody = document.createElement("div");
          cardBody.className = "prompt-card-body";
          if (entry.description) {
            const desc = document.createElement("p");
            desc.className = "prompt-card-description text-muted small mb-2";
            desc.textContent = entry.description;
            cardBody.appendChild(desc);
          }
          const textarea = document.createElement("textarea");
          textarea.className = "form-control prompt-library-textarea";
          textarea.dataset.promptId = entry.id;
          textarea.value = entry.currentValue || "";
          textarea.rows = Math.min(Math.max((entry.currentValue || "").split("\n").length + 2, 6), 18);
          textarea.addEventListener("input", (ev) => {
            promptManager.setPending(entry.id, ev.target.value);
            updatePromptCardState(entry.id);
            updatePromptLibraryDirtyState();
          });
          cardBody.appendChild(textarea);
          const actions = document.createElement("div");
          actions.className = "prompt-card-actions d-flex flex-wrap justify-content-between align-items-center gap-2 mt-2";
          const statusText = document.createElement("small");
          statusText.className = "prompt-card-status-text text-muted";
          statusText.textContent = formatPromptStatus(entry);
          actions.appendChild(statusText);
          const btnWrap = document.createElement("div");
          btnWrap.className = "d-flex gap-2";
          const resetBtn = document.createElement("button");
          resetBtn.type = "button";
          resetBtn.className = "btn btn-sm btn-outline-secondary prompt-reset-btn";
          resetBtn.dataset.promptId = entry.id;
          resetBtn.textContent = "Restore Default";
          resetBtn.disabled = !(entry.isCustom || entry.isDirty);
          resetBtn.addEventListener("click", () => {
            const updated = promptManager.resetPrompt(entry.id);
            textarea.value = updated ? updated.currentValue : entry.default || "";
            updatePromptCardState(entry.id);
            updatePromptLibraryDirtyState();
          });
          btnWrap.appendChild(resetBtn);
          actions.appendChild(btnWrap);
          cardBody.appendChild(actions);
          const bodyId = makeDomId("promptCardBody", entry.id);
          cardBody.id = bodyId;
          toggleBtn.setAttribute("aria-controls", bodyId);
          card.appendChild(cardBody);
          toggleBtn.addEventListener("click", () => {
            const expanded = !card.classList.contains("prompt-card-expanded");
            card.classList.toggle("prompt-card-expanded", expanded);
            card.classList.toggle("prompt-card-collapsed", !expanded);
            toggleBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
            if (expanded) {
              window.requestAnimationFrame(() => {
                try {
                  textarea.focus({ preventScroll: false });
                } catch (err) {
                  textarea.focus();
                }
              });
            }
          });
          cards.appendChild(card);
        });
        section.appendChild(cards);
        promptLibraryContainer.appendChild(section);
      });
      updatePromptLibraryDirtyState();
    }
    function updatePromptCardState(id) {
      if (!promptLibraryContainer) return;
      const entry = promptManager.inspect(id);
      const selector = `.prompt-card[data-prompt-id="${cssEscape(id)}"]`;
      const card = promptLibraryContainer.querySelector(selector);
      if (!card || !entry) return;
      card.classList.toggle("prompt-card-custom", entry.isCustom);
      card.classList.toggle("prompt-card-dirty", entry.isDirty);
      const badge = card.querySelector(".prompt-card-badge");
      if (badge) {
        badge.textContent = entry.isCustom ? "Custom" : "Default";
      }
      const resetBtn = card.querySelector(".prompt-reset-btn");
      if (resetBtn) {
        resetBtn.disabled = !(entry.isCustom || entry.isDirty);
      }
      const statusText = card.querySelector(".prompt-card-status-text");
      if (statusText) {
        statusText.textContent = formatPromptStatus(entry);
      }
    }
    function initialisePromptLibrary() {
      if (promptLibraryBtn) {
        promptLibraryBtn.addEventListener("click", async () => {
          try {
            await promptManager.load();
          } catch (err) {
            console.warn("Prompt catalogue preload failed:", err);
          }
        });
      }
      if (promptLibraryModalEl) {
        promptLibraryModalEl.addEventListener("show.bs.modal", async () => {
          setPromptLibraryStatus("Loading prompt catalogue\u2026", "info");
          try {
            await promptManager.load();
            renderPromptLibrary();
            setPromptLibraryStatus("", "info");
          } catch (err) {
            console.error("Failed to load prompt catalogue:", err);
            setPromptLibraryStatus("Failed to load prompt catalogue. Please try again.", "danger");
          }
        });
        promptLibraryModalEl.addEventListener("hidden.bs.modal", () => {
          setPromptLibraryStatus("", "info");
        });
      }
      if (promptLibrarySaveBtn) {
        promptLibrarySaveBtn.addEventListener("click", async () => {
          if (promptLibrarySaveBtn.disabled) return;
          setPromptLibraryStatus("Saving prompt overrides\u2026", "info");
          promptLibrarySaveBtn.disabled = true;
          try {
            const result = await promptManager.save();
            if (result && result.guided) {
              guidedPrompts = result.guided;
            }
            renderPromptLibrary();
            updatePromptLibraryDirtyState();
            setPromptLibraryStatus("Prompt overrides saved.", "success");
            try {
              showSuccess("Prompt overrides saved.");
            } catch (_) {
            }
          } catch (err) {
            console.error("Failed to save prompts:", err);
            setPromptLibraryStatus(err && err.message ? err.message : "Failed to save prompts.", "danger");
          } finally {
            updatePromptLibraryDirtyState();
          }
        });
      }
      if (promptLibraryRestoreAllBtn) {
        promptLibraryRestoreAllBtn.addEventListener("click", () => {
          const changed = promptManager.resetAll();
          if (promptLibraryContainer) {
            promptLibraryContainer.querySelectorAll(".prompt-card textarea").forEach((area) => {
              const pid = area.dataset.promptId;
              const entry = promptManager.inspect(pid);
              if (entry) {
                area.value = entry.default || "";
              }
            });
            promptLibraryContainer.querySelectorAll(".prompt-card").forEach((card) => {
              const pid = card.getAttribute("data-prompt-id");
              updatePromptCardState(pid);
            });
          }
          if (changed) {
            updatePromptLibraryDirtyState();
            setPromptLibraryStatus("All prompts restored to defaults. Save to keep the change.", "warning");
          }
        });
      }
      updatePromptLibraryDirtyState();
    }
    const guidedHelpCompare = document.getElementById("guidedHelpCompare");
    const modifyModeSwitch = document.getElementById("modifyModeSwitch");
    const modifyModeHelp = document.getElementById("modifyModeHelp");
    const analyzeDescBtn = document.getElementById("analyzeArchBtn");
    const llmAttackTreeGenerateBtn = document.getElementById("llmAttackTreeGenerateBtn");
    const riskEvalGenerateBtn = document.getElementById("riskEvalGenerateBtn");
    const riskEvalCancelBtn = document.getElementById("riskEvalCancelBtn");
    const riskEvalOpenReportBtn = document.getElementById("riskEvalOpenReportBtn");
    const riskEvalSaveBtn = document.getElementById("riskEvalSaveBtn");
    const riskEvalReportNameInput = document.getElementById("riskEvalReportNameInput");
    const riskEvalReportSelect = document.getElementById("riskEvalReportSelect");
    const riskEvalLoadReportBtn = document.getElementById("riskEvalLoadReportBtn");
    const emb3dReevalStartBtn = document.getElementById("emb3dReevalStartBtn");
    const emb3dReevalCancelBtn = document.getElementById("emb3dReevalCancelBtn");
    const riskEvalSummary = document.getElementById("riskEvalSummary");
    const riskEvalSummaryContent = document.getElementById("riskEvalSummaryContent");
    const riskEvalHistory = document.getElementById("riskEvalHistory");
    const riskEvalHistoryBody = document.getElementById("riskEvalHistoryBody");
    const riskEvalHistoryChartCanvas = document.getElementById("riskEvalHistoryChart");
    const riskEvalHistoryLegend = document.getElementById("riskEvalHistoryLegend");
    const riskEvalHistoryChart = createRiskHistoryChart(riskEvalHistoryChartCanvas, { legendEl: riskEvalHistoryLegend });
    const emb3dReevalSummary = document.getElementById("emb3dReevalSummary");
    const emb3dReevalSummaryContent = document.getElementById("emb3dReevalSummaryContent");
    const compareGenerateBtn = document.getElementById("compareGenerateBtn");
    const compareCancelBtn = document.getElementById("compareCancelBtn");
    const compareSummary = document.getElementById("compareSummary");
    const compareSummaryContent = document.getElementById("compareSummaryContent");
    const compareTargetProjectSelect = document.getElementById("compareTargetProjectSelect");
    const compareTargetVersionGroup = document.getElementById("compareTargetVersionGroup");
    const compareTargetVersionSelect = document.getElementById("compareTargetVersionSelect");
    const compareReportNameInput = document.getElementById("compareReportName");
    const compareOpenReportBtn = document.getElementById("compareOpenReportBtn");
    const compareSaveReportBtn = document.getElementById("compareSaveReportBtn");
    const compareSavedReportsSelect = document.getElementById("compareSavedReportsSelect");
    const compareLoadReportBtn = document.getElementById("compareLoadReportBtn");
    const llmKillChainGenerateBtn = document.getElementById("llmKillChainGenerateBtn");
    const analyzeDescBtnText = document.getElementById("analyzeArchBtnText");
    const analyzeBtnCol = analyzeDescBtn ? analyzeDescBtn.closest(".col-sm-6, .col-6, .col") : null;
    const guidedHelp = document.getElementById("guidedHelp");
    const guidedStepLabel = document.getElementById("guidedStepLabel");
    const guidedResetBtn = document.getElementById("guidedResetBtn");
    const guidedHelpAtk = document.getElementById("guidedHelpAtk");
    const guidedStepLabelAtk = document.getElementById("guidedStepLabelAtk");
    const guidedResetBtnAtk = document.getElementById("guidedResetBtnAtk");
    const guidedModeSwitchStride = document.getElementById("guidedModeSwitchStride");
    const copyPromptBtnStride = document.getElementById("copyPromptBtnStride");
    const sendClipboardBtnStride = document.getElementById("sendClipboardBtnStride");
    const guidedResetBtnStride = document.getElementById("guidedResetBtnStride");
    const guidedHelpStride = document.getElementById("guidedHelpStride");
    const guidedStepLabelStride = document.getElementById("guidedStepLabelStride");
    const strideSelectAllBtn = document.getElementById("strideSelectAll");
    const strideDeselectAllBtn = document.getElementById("strideDeselectAll");
    const analyzeSelectedBtn = document.getElementById("analyzeSelectedBtn");
    const analyzeAllStrideBtn = document.getElementById("analyzeAllStrideBtn");
    const strideCategoryCheckboxes = document.querySelectorAll(".stride-category-checkbox");
    const strideProgressContainer = document.getElementById("strideProgressContainer");
    const strideProgressList = document.getElementById("strideProgressList");
    const strideAnalysisStatus = document.getElementById("strideAnalysisStatus");
    let pendingStrideCategories = [];
    const analysisProgress = document.getElementById("analysisProgress");
    const analysisProgressTitle = document.getElementById("analysisProgressTitle");
    const llmPanelEl = document.getElementById("llmPanel");
    const LLM_TAB_TARGETS = {
      description: "#llmArchTab",
      guided: "#llmArchTab",
      modify: "#llmArchTab",
      stride: "#llmStrideTab",
      "attack-tree": "#llmAtkTab",
      "kill-chain": "#llmKcTab",
      risk: "#llmRiskTab",
      emb3d: "#llmEmb3dTab",
      compare: "#llmCompareTab"
    };
    const loadingMessage = document.getElementById("loadingMessage");
    const loadingAlien = document.getElementById("loadingAlien");
    const loadingAlienIcon = loadingAlien ? loadingAlien.querySelector("span") : null;
    const loadingFireflies = document.getElementById("loadingFireflies");
    const loadingFireflyLights = loadingFireflies ? Array.from(loadingFireflies.querySelectorAll(".firefly")) : [];
    const loadingStyleSelect = document.getElementById("loadingStyleSelect");
    const cancelAnalysisBtn = document.getElementById("cancelAnalysisBtn");
    if (typeof document !== "undefined") {
      document.addEventListener("pointermove", handlePointerMove, { passive: true });
      document.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    }
    const DEFAULT_LOADING_MESSAGE = "Analysis in progress\u2026";
    const DEFAULT_PROGRESS_TITLE = "Analyzing...";
    const DEFAULT_LOADING_STYLE = "blob";
    const FIREFLY_DEFAULT_LABEL = "Drifting firefly cloud weaving insights";
    const FIREFLY_SUCCESS_LABEL = "Fireflies forming a celebratory check mark";
    const FIREFLY_CHASE_RADIUS = 180;
    const FIREFLY_CHASE_MAX_OFFSET = 32;
    const FIREFLY_ROAM_SCALE = 0.9;
    const FIREFLY_ROAM_MIN_HORIZONTAL = 40;
    const FIREFLY_ROAM_MIN_VERTICAL = 36;
    const FIREFLY_CHASE_EASE = 0.18;
    const FIREFLY_CHASE_RETURN_EASE = 0.12;
    const FIREFLY_CHASE_INTENSITY_EASE = 0.16;
    const FIREFLY_CHASE_JITTER = 2.6;
    const LOADING_CHARACTERS = [
      { className: "blob-variant-1", label: "Luminous sprout shimmering while the analysis forms" },
      { className: "blob-variant-2", label: "Verdant ripple flowing as results crystallise" },
      { className: "blob-variant-3", label: "Emerald tide weaving insights from the data" },
      { className: "blob-variant-4", label: "Forest canopy swirling to reveal your report" }
    ];
    const LOADING_VARIANT_CLASSES = LOADING_CHARACTERS.map((entry) => entry.className);
    let loadingCharacterIndex = 0;
    let loadingCharacterInterval = null;
    let blobBulkInterval = null;
    let blobMotionFrame = null;
    let blobMotionTimeout = null;
    let blobCelebrateTimeouts = [];
    let blobMotionStartTime = null;
    let blobMotionOrigin = { x: 0, y: 0 };
    let blobMotionTarget = { x: 0, y: 0 };
    let blobMotionCurrent = { x: 0, y: 0 };
    const BLOB_MOTION_DURATION = 7800;
    const BLOB_MOTION_MIN_DELAY = 600;
    const BLOB_MOTION_MAX_DELAY = 1600;
    const BLOB_ESCAPE_RADIUS = 120;
    const BLOB_ESCAPE_DURATION = 420;
    const BLOB_ESCAPE_COOLDOWN = 320;
    const BLOB_ESCAPE_TARGET_SCALE = 0.88;
    const BLOB_ESCAPE_JITTER = 0.2;
    let blobMotionDuration = BLOB_MOTION_DURATION;
    let blobLastEscapeAt = 0;
    let statusHideTimeout = null;
    let currentLoadingStyle = DEFAULT_LOADING_STYLE;
    let fireflyCelebrateTimeouts = [];
    const fireflyPersonalities = /* @__PURE__ */ new WeakMap();
    const fireflyChaseState = {
      target: { x: 0, y: 0 },
      current: { x: 0, y: 0 },
      targetIntensity: 0,
      currentIntensity: 0,
      bounds: { x: FIREFLY_CHASE_MAX_OFFSET, y: FIREFLY_CHASE_MAX_OFFSET },
      frame: null
    };
    const ANALYSIS_STATUS_TONES = ["info", "success", "warning", "danger"];
    const SUCCESS_BLOB_VISIBLE_CLASS = "success-blob-visible";
    const SUCCESS_BLOB_BOUNCE_CLASS = "success-blob-bounce";
    const SUCCESS_BLOB_FADE_CLASS = "success-blob-fade";
    const SUCCESS_BLOB_VISIBLE_MS = 4800;
    const SUCCESS_BLOB_FADE_MS = 1600;
    function clearStatusHideTimeout() {
      if (statusHideTimeout) {
        clearTimeout(statusHideTimeout);
        statusHideTimeout = null;
      }
    }
    function applyProgressTone(tone) {
      if (!analysisProgress) return;
      ANALYSIS_STATUS_TONES.forEach((cls) => analysisProgress.classList.remove(`analysis-status-${cls}`));
      if (tone && ANALYSIS_STATUS_TONES.includes(tone)) {
        analysisProgress.classList.add(`analysis-status-${tone}`);
        analysisProgress.setAttribute("data-tone", tone);
      } else {
        analysisProgress.removeAttribute("data-tone");
      }
    }
    function scheduleBlobMotionFrame(callback) {
      if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
        return window.requestAnimationFrame(callback);
      }
      return window.setTimeout(() => callback(Date.now()), 16);
    }
    function cancelBlobMotionFrame(id) {
      if (typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
        window.cancelAnimationFrame(id);
      } else {
        clearTimeout(id);
      }
    }
    function easeInOutSine(t) {
      const clamped = Math.min(Math.max(t, 0), 1);
      return -(Math.cos(Math.PI * clamped) - 1) / 2;
    }
    function clamp(value, min, max) {
      return Math.min(Math.max(value, min), max);
    }
    function randomRange(min, max) {
      const lower = Number.isFinite(min) ? min : 0;
      const upper = Number.isFinite(max) ? max : 0;
      const minVal = Math.min(lower, upper);
      const maxVal = Math.max(lower, upper);
      if (maxVal === minVal) {
        return minVal;
      }
      return Math.random() * (maxVal - minVal) + minVal;
    }
    function getBlobMotionBounds() {
      if (!loadingAlien) {
        return { horizontal: 18, vertical: 18 };
      }
      const container = loadingAlien.parentElement || analysisProgress;
      if (!container) {
        return { horizontal: 18, vertical: 18 };
      }
      const rect = container.getBoundingClientRect();
      const horizontal = Math.max(14, rect.width * 0.18);
      const vertical = Math.max(12, rect.height * 0.25);
      return { horizontal, vertical };
    }
    function getFireflyRoamBounds() {
      const blobBounds = getBlobMotionBounds();
      if (!loadingFireflies) {
        return { horizontal: blobBounds.horizontal, vertical: blobBounds.vertical };
      }
      const container = loadingFireflies.parentElement || analysisProgress;
      const containerRect = container ? container.getBoundingClientRect() : null;
      const containerHorizontal = containerRect && containerRect.width > 0 ? containerRect.width * 0.18 : 0;
      const containerVertical = containerRect && containerRect.height > 0 ? containerRect.height * 0.25 : 0;
      const elementRect = loadingFireflies.getBoundingClientRect();
      const elementHorizontal = elementRect.width * 0.5;
      const elementVertical = elementRect.height * 0.5;
      const horizontal = Math.max(blobBounds.horizontal, containerHorizontal, elementHorizontal);
      const vertical = Math.max(blobBounds.vertical, containerVertical, elementVertical);
      return { horizontal, vertical };
    }
    function pickBlobTarget() {
      const bounds = getBlobMotionBounds();
      return {
        x: (Math.random() * 2 - 1) * bounds.horizontal,
        y: (Math.random() * 2 - 1) * bounds.vertical
      };
    }
    function setBlobMotionTarget(target, duration = BLOB_MOTION_DURATION) {
      if (!loadingAlien) return;
      const bounds = getBlobMotionBounds();
      const resolved = {
        x: clamp(Number(target && target.x) || 0, -bounds.horizontal, bounds.horizontal),
        y: clamp(Number(target && target.y) || 0, -bounds.vertical, bounds.vertical)
      };
      if (blobMotionFrame) {
        cancelBlobMotionFrame(blobMotionFrame);
        blobMotionFrame = null;
      }
      if (blobMotionTimeout) {
        clearTimeout(blobMotionTimeout);
        blobMotionTimeout = null;
      }
      blobMotionOrigin = { ...blobMotionCurrent };
      blobMotionTarget = resolved;
      blobMotionStartTime = null;
      blobMotionDuration = typeof duration === "number" && duration > 0 ? duration : BLOB_MOTION_DURATION;
      blobMotionFrame = scheduleBlobMotionFrame(stepBlobMotion);
    }
    function queueBlobMotion() {
      if (!loadingAlien) return;
      setBlobMotionTarget(pickBlobTarget());
    }
    function stepBlobMotion(timestamp) {
      if (!loadingAlien) return;
      if (!blobMotionStartTime) {
        blobMotionStartTime = timestamp;
      }
      const duration = blobMotionDuration || BLOB_MOTION_DURATION;
      const progress = Math.min((timestamp - blobMotionStartTime) / duration, 1);
      const eased = easeInOutSine(progress);
      const x = blobMotionOrigin.x + (blobMotionTarget.x - blobMotionOrigin.x) * eased;
      const y = blobMotionOrigin.y + (blobMotionTarget.y - blobMotionOrigin.y) * eased;
      blobMotionCurrent = { x, y };
      loadingAlien.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      if (progress < 1) {
        blobMotionFrame = scheduleBlobMotionFrame(stepBlobMotion);
      } else {
        blobMotionFrame = null;
        blobMotionDuration = BLOB_MOTION_DURATION;
        if (typeof window !== "undefined") {
          const delay = BLOB_MOTION_MIN_DELAY + Math.random() * (BLOB_MOTION_MAX_DELAY - BLOB_MOTION_MIN_DELAY);
          blobMotionTimeout = window.setTimeout(() => {
            blobMotionTimeout = null;
            queueBlobMotion();
          }, delay);
        }
      }
    }
    function startBlobMotion() {
      if (!loadingAlien) return;
      stopBlobMotion();
      blobMotionCurrent = { x: 0, y: 0 };
      loadingAlien.style.transform = "translate3d(0px, 0px, 0)";
      blobMotionDuration = BLOB_MOTION_DURATION;
      queueBlobMotion();
    }
    function stopBlobMotion() {
      if (blobMotionFrame) {
        cancelBlobMotionFrame(blobMotionFrame);
        blobMotionFrame = null;
      }
      if (blobMotionTimeout) {
        clearTimeout(blobMotionTimeout);
        blobMotionTimeout = null;
      }
      if (blobCelebrateTimeouts.length) {
        blobCelebrateTimeouts.forEach((timeoutId) => clearTimeout(timeoutId));
        blobCelebrateTimeouts = [];
      }
      blobMotionStartTime = null;
      blobMotionOrigin = { x: 0, y: 0 };
      blobMotionTarget = { x: 0, y: 0 };
      blobMotionCurrent = { x: 0, y: 0 };
      blobMotionDuration = BLOB_MOTION_DURATION;
      blobLastEscapeAt = 0;
      if (loadingAlien) {
        loadingAlien.style.transform = "translate3d(0px, 0px, 0)";
      }
    }
    function handlePointerMove(event) {
      handleBlobPointerMove(event);
      handleFireflyPointerMove(event);
    }
    function handlePointerLeave() {
      handleFireflyPointerLeave();
    }
    function handleBlobPointerMove(event) {
      if (!loadingAlien || loadingAlien.classList.contains("d-none")) return;
      if (typeof event.clientX !== "number" || typeof event.clientY !== "number") return;
      const rect = loadingAlien.getBoundingClientRect();
      if (!rect || rect.width === 0 && rect.height === 0) return;
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = centerX - event.clientX;
      const dy = centerY - event.clientY;
      const distance = Math.hypot(dx, dy);
      if (!Number.isFinite(distance) || distance > BLOB_ESCAPE_RADIUS) {
        return;
      }
      const now = typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
      if (now - blobLastEscapeAt < BLOB_ESCAPE_COOLDOWN) {
        return;
      }
      blobLastEscapeAt = now;
      let unitX;
      let unitY;
      if (distance > 1e-3) {
        unitX = dx / distance;
        unitY = dy / distance;
      } else {
        const angle = Math.random() * Math.PI * 2;
        unitX = Math.cos(angle);
        unitY = Math.sin(angle);
      }
      const bounds = getBlobMotionBounds();
      const escapeX = unitX * bounds.horizontal * BLOB_ESCAPE_TARGET_SCALE;
      const escapeY = unitY * bounds.vertical * BLOB_ESCAPE_TARGET_SCALE;
      const jitterX = (Math.random() - 0.5) * bounds.horizontal * BLOB_ESCAPE_JITTER;
      const jitterY = (Math.random() - 0.5) * bounds.vertical * BLOB_ESCAPE_JITTER;
      const target = {
        x: clamp(escapeX + jitterX, -bounds.horizontal, bounds.horizontal),
        y: clamp(escapeY + jitterY, -bounds.vertical, bounds.vertical)
      };
      setBlobMotionTarget(target, BLOB_ESCAPE_DURATION);
    }
    function getFireflyPersonality(light) {
      if (!light) return null;
      let personality = fireflyPersonalities.get(light);
      if (!personality) {
        personality = {
          weightX: randomRange(0.55, 1.35),
          weightY: randomRange(0.6, 1.4),
          jitterPhase: Math.random() * Math.PI * 2,
          jitterSpeed: randomRange(0.8, 1.6)
        };
        fireflyPersonalities.set(light, personality);
      }
      return personality;
    }
    function ensureFireflyChaseFrame() {
      if (!loadingFireflyLights.length) return;
      if (fireflyChaseState.frame) return;
      fireflyChaseState.frame = scheduleBlobMotionFrame(stepFireflyChase);
    }
    function cancelFireflyChaseFrame() {
      if (!fireflyChaseState.frame) return;
      cancelBlobMotionFrame(fireflyChaseState.frame);
      fireflyChaseState.frame = null;
    }
    function applyFireflyChaseOffsets(timestamp = 0) {
      if (!loadingFireflyLights.length) return;
      const intensity = clamp(fireflyChaseState.currentIntensity, 0, 1);
      const bounds = fireflyChaseState.bounds || { x: FIREFLY_CHASE_MAX_OFFSET, y: FIREFLY_CHASE_MAX_OFFSET };
      const baseX = clamp(fireflyChaseState.current.x, -bounds.x, bounds.x) * intensity;
      const baseY = clamp(fireflyChaseState.current.y, -bounds.y, bounds.y) * intensity;
      const now = timestamp || (typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now());
      loadingFireflyLights.forEach((light) => {
        const personality = getFireflyPersonality(light);
        const wobblePhase = personality ? personality.jitterPhase : 0;
        const wobble = Math.sin(now / 1e3 * (personality ? personality.jitterSpeed : 1) + wobblePhase) * (personality ? personality.weightY : 1) * FIREFLY_CHASE_JITTER * intensity;
        const offsetX = baseX * (personality ? personality.weightX : 1);
        const offsetY = baseY * (personality ? personality.weightY : 1) + wobble;
        light.style.setProperty("--chase-x", `${clamp(offsetX, -bounds.x, bounds.x).toFixed(1)}px`);
        light.style.setProperty("--chase-y", `${clamp(offsetY, -bounds.y, bounds.y).toFixed(1)}px`);
      });
    }
    function stepFireflyChase(timestamp) {
      fireflyChaseState.frame = null;
      const ease = fireflyChaseState.targetIntensity >= fireflyChaseState.currentIntensity ? FIREFLY_CHASE_EASE : FIREFLY_CHASE_RETURN_EASE;
      fireflyChaseState.current.x += (fireflyChaseState.target.x - fireflyChaseState.current.x) * ease;
      fireflyChaseState.current.y += (fireflyChaseState.target.y - fireflyChaseState.current.y) * ease;
      fireflyChaseState.currentIntensity += (fireflyChaseState.targetIntensity - fireflyChaseState.currentIntensity) * FIREFLY_CHASE_INTENSITY_EASE;
      if (Math.abs(fireflyChaseState.target.x - fireflyChaseState.current.x) < 0.05) {
        fireflyChaseState.current.x = fireflyChaseState.target.x;
      }
      if (Math.abs(fireflyChaseState.target.y - fireflyChaseState.current.y) < 0.05) {
        fireflyChaseState.current.y = fireflyChaseState.target.y;
      }
      if (Math.abs(fireflyChaseState.targetIntensity - fireflyChaseState.currentIntensity) < 0.01) {
        fireflyChaseState.currentIntensity = fireflyChaseState.targetIntensity;
      }
      applyFireflyChaseOffsets(timestamp);
      const needsMore = Math.abs(fireflyChaseState.target.x - fireflyChaseState.current.x) >= 0.05 || Math.abs(fireflyChaseState.target.y - fireflyChaseState.current.y) >= 0.05 || Math.abs(fireflyChaseState.targetIntensity - fireflyChaseState.currentIntensity) >= 0.01;
      if (needsMore) {
        ensureFireflyChaseFrame();
      }
    }
    function clearFireflyChaseOffsets() {
      if (!loadingFireflyLights.length) return;
      loadingFireflyLights.forEach((light) => {
        light.style.setProperty("--chase-x", "0px");
        light.style.setProperty("--chase-y", "0px");
      });
    }
    function resetFireflyChase() {
      cancelFireflyChaseFrame();
      fireflyChaseState.target.x = 0;
      fireflyChaseState.target.y = 0;
      fireflyChaseState.current.x = 0;
      fireflyChaseState.current.y = 0;
      fireflyChaseState.targetIntensity = 0;
      fireflyChaseState.currentIntensity = 0;
      fireflyChaseState.bounds.x = FIREFLY_CHASE_MAX_OFFSET;
      fireflyChaseState.bounds.y = FIREFLY_CHASE_MAX_OFFSET;
      clearFireflyChaseOffsets();
    }
    function handleFireflyPointerMove(event) {
      if (!loadingFireflies || loadingFireflies.classList.contains("d-none") || !loadingFireflies.classList.contains("fireflies-active")) {
        handleFireflyPointerLeave();
        return;
      }
      if (typeof event.clientX !== "number" || typeof event.clientY !== "number") return;
      const rect = loadingFireflies.getBoundingClientRect();
      if (!rect || rect.width === 0 && rect.height === 0) return;
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const distance = Math.hypot(dx, dy);
      if (!Number.isFinite(distance)) return;
      const roamBounds = getFireflyRoamBounds();
      const chaseRadius = Math.max(FIREFLY_CHASE_RADIUS, Math.hypot(roamBounds.horizontal, roamBounds.vertical));
      const intensity = clamp(1 - distance / chaseRadius, 0, 1);
      if (intensity <= 0) {
        handleFireflyPointerLeave();
        return;
      }
      const maxOffsetX = Math.max(FIREFLY_CHASE_MAX_OFFSET, roamBounds.horizontal * 0.55);
      const maxOffsetY = Math.max(FIREFLY_CHASE_MAX_OFFSET, roamBounds.vertical * 0.55);
      const targetX = clamp(dx * 0.3, -maxOffsetX, maxOffsetX);
      const targetY = clamp(dy * 0.3, -maxOffsetY, maxOffsetY);
      fireflyChaseState.target.x = targetX;
      fireflyChaseState.target.y = targetY;
      fireflyChaseState.targetIntensity = intensity;
      fireflyChaseState.bounds.x = maxOffsetX;
      fireflyChaseState.bounds.y = maxOffsetY;
      ensureFireflyChaseFrame();
    }
    function handleFireflyPointerLeave() {
      if (!loadingFireflyLights.length) return;
      if (fireflyChaseState.target.x === 0 && fireflyChaseState.target.y === 0 && fireflyChaseState.targetIntensity === 0) {
        return;
      }
      fireflyChaseState.target.x = 0;
      fireflyChaseState.target.y = 0;
      fireflyChaseState.targetIntensity = 0;
      ensureFireflyChaseFrame();
    }
    function clearFireflyCelebrateTimeouts() {
      if (!fireflyCelebrateTimeouts.length) return;
      fireflyCelebrateTimeouts.forEach((timeoutId) => clearTimeout(timeoutId));
      fireflyCelebrateTimeouts = [];
    }
    function seedFirefly(light, roamBounds) {
      if (!light) return;
      const bounds = roamBounds || getFireflyRoamBounds();
      const roamX = Math.max(bounds.horizontal * FIREFLY_ROAM_SCALE, FIREFLY_ROAM_MIN_HORIZONTAL);
      const roamY = Math.max(bounds.vertical * FIREFLY_ROAM_SCALE, FIREFLY_ROAM_MIN_VERTICAL);
      const x1 = randomRange(-roamX, roamX);
      const y1 = randomRange(-roamY, roamY);
      const x2 = randomRange(-roamX, roamX);
      const y2 = randomRange(-roamY, roamY);
      const x3 = randomRange(-roamX, roamX);
      const y3 = randomRange(-roamY, roamY);
      const driftDuration = randomRange(7.2, 12.6);
      const glowDuration = randomRange(3.5, 6.4);
      light.style.setProperty("--x1", `${x1.toFixed(1)}px`);
      light.style.setProperty("--y1", `${y1.toFixed(1)}px`);
      light.style.setProperty("--x2", `${x2.toFixed(1)}px`);
      light.style.setProperty("--y2", `${y2.toFixed(1)}px`);
      light.style.setProperty("--x3", `${x3.toFixed(1)}px`);
      light.style.setProperty("--y3", `${y3.toFixed(1)}px`);
      light.style.setProperty("--drift-duration", `${driftDuration.toFixed(2)}s`);
      light.style.setProperty("--drift-delay", `${randomRange(-driftDuration * 0.85, 0).toFixed(2)}s`);
      light.style.setProperty("--glow-duration", `${glowDuration.toFixed(2)}s`);
      light.style.setProperty("--glow-delay", `${randomRange(-glowDuration * 0.75, 0).toFixed(2)}s`);
      light.style.setProperty("--chase-x", "0px");
      light.style.setProperty("--chase-y", "0px");
      getFireflyPersonality(light);
    }
    function resetFireflySwarm() {
      if (!loadingFireflyLights.length) return;
      resetFireflyChase();
      const roamBounds = getFireflyRoamBounds();
      loadingFireflyLights.forEach((light) => seedFirefly(light, roamBounds));
      fireflyChaseState.bounds.x = Math.max(FIREFLY_CHASE_MAX_OFFSET, roamBounds.horizontal * 0.55);
      fireflyChaseState.bounds.y = Math.max(FIREFLY_CHASE_MAX_OFFSET, roamBounds.vertical * 0.55);
    }
    function stopFireflyCelebration() {
      if (!loadingFireflies) return;
      clearFireflyCelebrateTimeouts();
      loadingFireflies.classList.remove("fireflies-celebrate", "fireflies-pattern-check", "fireflies-pattern-exclamation", "fireflies-alert", "fireflies-fade");
      loadingFireflies.setAttribute("aria-label", FIREFLY_DEFAULT_LABEL);
    }
    function startFireflyMotion() {
      if (!loadingFireflies) return;
      stopFireflyCelebration();
      resetFireflySwarm();
      loadingFireflies.classList.remove("d-none", "fireflies-fade");
      loadingFireflies.classList.remove("fireflies-pattern-check", "fireflies-pattern-exclamation", "fireflies-alert", "fireflies-celebrate");
      void loadingFireflies.offsetWidth;
      loadingFireflies.classList.add("fireflies-visible", "fireflies-active");
      loadingFireflies.setAttribute("aria-label", FIREFLY_DEFAULT_LABEL);
    }
    function stopFireflyMotion() {
      if (!loadingFireflies) return;
      clearFireflyCelebrateTimeouts();
      resetFireflyChase();
      loadingFireflies.classList.remove("fireflies-active", "fireflies-visible", "fireflies-fade", "fireflies-pattern-check", "fireflies-pattern-exclamation", "fireflies-alert", "fireflies-celebrate");
      if (!loadingFireflies.classList.contains("d-none")) {
        loadingFireflies.classList.add("d-none");
      }
      loadingFireflies.setAttribute("aria-label", FIREFLY_DEFAULT_LABEL);
    }
    function startFireflyCelebration() {
      if (!loadingFireflies) return;
      stopFireflyMotion();
      clearFireflyCelebrateTimeouts();
      loadingFireflies.classList.remove("d-none", "fireflies-fade", "fireflies-alert", "fireflies-pattern-exclamation");
      loadingFireflies.classList.add("fireflies-visible", "fireflies-celebrate", "fireflies-pattern-check");
      loadingFireflies.setAttribute("aria-label", FIREFLY_SUCCESS_LABEL);
      const fadeTimeout = setTimeout(() => {
        loadingFireflies.classList.add("fireflies-fade");
      }, SUCCESS_BLOB_VISIBLE_MS);
      const hideTimeout = setTimeout(() => {
        loadingFireflies.classList.remove("fireflies-visible", "fireflies-celebrate", "fireflies-pattern-check", "fireflies-fade");
        if (!loadingFireflies.classList.contains("d-none")) {
          loadingFireflies.classList.add("d-none");
        }
        loadingFireflies.setAttribute("aria-label", FIREFLY_DEFAULT_LABEL);
      }, SUCCESS_BLOB_VISIBLE_MS + SUCCESS_BLOB_FADE_MS);
      fireflyCelebrateTimeouts.push(fadeTimeout, hideTimeout);
    }
    function updateBlobBulkiness() {
      if (!loadingAlienIcon) return;
      const randomOffset = 0.03 + Math.random() * 0.12;
      loadingAlienIcon.style.setProperty("--blob-bulk-offset", randomOffset.toFixed(3));
    }
    function setLoadingCharacter(index) {
      if (!loadingAlien || !loadingAlienIcon || !LOADING_CHARACTERS.length) return;
      const entry = LOADING_CHARACTERS[index % LOADING_CHARACTERS.length];
      if (LOADING_VARIANT_CLASSES.length) {
        loadingAlienIcon.classList.remove(...LOADING_VARIANT_CLASSES);
      }
      if (!loadingAlienIcon.classList.contains("blob-shape")) {
        loadingAlienIcon.classList.add("blob-shape");
      }
      loadingAlienIcon.classList.add(entry.className);
      loadingAlien.setAttribute("aria-label", entry.label);
    }
    const emb3dAssessmentBtn = document.getElementById("emb3dAssessmentBtn");
    const emb3dAssessmentModalEl = document.getElementById("emb3dAssessmentModal");
    const emb3dPropertyList = document.getElementById("emb3dPropertyList");
    const emb3dThreatPreview = document.getElementById("emb3dThreatPreview");
    const emb3dApplyBtn = document.getElementById("emb3dApplyBtn");
    const emb3dSelectionInfo = document.getElementById("emb3dSelectionInfo");
    let emb3dModalInstance = null;
    let emb3dAssessmentData = null;
    let emb3dPropertyMap = /* @__PURE__ */ new Map();
    let emb3dSelectedProperties = /* @__PURE__ */ new Set();
    function getEmb3dModalInstance() {
      if (!emb3dAssessmentModalEl || !window.bootstrap || !window.bootstrap.Modal) return null;
      if (!emb3dModalInstance) {
        emb3dModalInstance = window.bootstrap.Modal.getOrCreateInstance(emb3dAssessmentModalEl);
      }
      return emb3dModalInstance;
    }
    function emb3dEscape(value) {
      const str = value == null ? "" : String(value);
      if (window.UI && typeof window.UI.escapeHtml === "function") {
        return window.UI.escapeHtml(str);
      }
      return str;
    }
    async function loadEmb3dAssessmentData() {
      if (emb3dAssessmentData) return emb3dAssessmentData;
      try {
        const resp = await fetch("/emb3d/properties");
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data && data.error ? data.error : `HTTP ${resp.status}`);
        }
        const props = Array.isArray(data.properties) ? data.properties : [];
        emb3dAssessmentData = { properties: props };
        emb3dPropertyMap = new Map(props.map((p) => [p.id, p]));
        return emb3dAssessmentData;
      } catch (error) {
        console.error("Failed to load EMB3D mappings:", error);
        showError("Failed to load EMB3D property mappings. Please try again.");
        throw error;
      }
    }
    function computeEmb3dThreatSelections() {
      const summary = /* @__PURE__ */ new Map();
      emb3dSelectedProperties.forEach((propId) => {
        const prop = emb3dPropertyMap.get(propId);
        if (!prop || !Array.isArray(prop.threats)) return;
        prop.threats.forEach((threat) => {
          if (!threat || !threat.id) return;
          let entry = summary.get(threat.id);
          if (!entry) {
            entry = { threat, properties: /* @__PURE__ */ new Set() };
            summary.set(threat.id, entry);
          }
          entry.properties.add(propId);
        });
      });
      return summary;
    }
    function determineStrideCategory(text) {
      const s = (text || "").toLowerCase();
      if (s.includes("spoof") || s.includes("impersonat")) return "Spoofing";
      if (s.includes("tamper") || s.includes("integrity") || s.includes("injection")) return "Tampering";
      if (s.includes("repudiat") || s.includes("audit") || s.includes("logging")) return "Repudiation";
      if (s.includes("dos") || s.includes("denial of service") || s.includes("exhaust")) return "Denial of Service";
      if (s.includes("privilege") || s.includes("eop") || s.includes("elevation") || s.includes("bypass")) return "Elevation of Privilege";
      if (s.includes("leak") || s.includes("exposure") || s.includes("readout") || s.includes("extract") || s.includes("disclosure")) return "Information Disclosure";
      return "Information Disclosure";
    }
    function renderEmb3dThreatPreview() {
      if (!emb3dThreatPreview) return;
      const selection = computeEmb3dThreatSelections();
      const model = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
      const existingThreatIds = /* @__PURE__ */ new Set();
      if (model && Array.isArray(model.threats)) {
        model.threats.forEach((thr) => {
          if (thr && thr.id != null) {
            existingThreatIds.add(String(thr.id));
          }
        });
      }
      if (!selection.size) {
        emb3dThreatPreview.innerHTML = '<p class="text-muted small mb-0">Select device properties to view the corresponding threats.</p>';
        if (emb3dSelectionInfo) emb3dSelectionInfo.textContent = "Select properties to see mapped threats.";
        if (emb3dApplyBtn) emb3dApplyBtn.disabled = true;
        return;
      }
      const frag = document.createDocumentFragment();
      let newCount = 0;
      selection.forEach((entry) => {
        const threat = entry.threat || {};
        const candidateId = threat && threat.id != null ? String(threat.id) : "";
        const isNew = candidateId ? !existingThreatIds.has(candidateId) : true;
        if (isNew) newCount += 1;
        const card = document.createElement("div");
        card.className = `card mb-2 ${isNew ? "border-success" : "border-secondary"}`;
        const body = document.createElement("div");
        body.className = "card-body p-3 small";
        const properties = Array.from(entry.properties || []);
        const propertyNames = properties.map((pid) => {
          const p = emb3dPropertyMap.get(pid);
          return emb3dEscape(p ? p.id || pid : pid);
        }).join(", ");
        const mitigations = (threat.mitigations || []).map((m) => emb3dEscape(m.text || m.name || m.id || "")).filter(Boolean);
        const cweCount = Array.isArray(threat.cwes) ? threat.cwes.length : 0;
        body.innerHTML = `
                <div class="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 class="mb-1">${emb3dEscape(threat.name || threat.id || "Threat")}</h6>
                        <div class="small text-muted">${emb3dEscape(threat.id || "")}${propertyNames ? ` \xB7 Triggered by: ${propertyNames}` : ""}</div>
                    </div>
                    <span class="badge ${isNew ? "bg-success" : "bg-secondary"}">${isNew ? "New" : "Existing"}</span>
                </div>
                <p class="mt-2 mb-2">${emb3dEscape(threat.description || threat.name || "No description provided.")}</p>
                <div class="small text-muted">Mitigations: ${mitigations.length ? mitigations.slice(0, 3).join("; ") : "None listed"}${cweCount ? ` \xB7 CWEs: ${cweCount}` : ""}</div>
            `;
        card.appendChild(body);
        frag.appendChild(card);
      });
      emb3dThreatPreview.innerHTML = "";
      emb3dThreatPreview.appendChild(frag);
      const propCount = emb3dSelectedProperties.size;
      const totalThreats = selection.size;
      const existingCount = totalThreats - newCount;
      if (emb3dSelectionInfo) {
        emb3dSelectionInfo.textContent = `${propCount} propert${propCount === 1 ? "y" : "ies"} selected \xB7 ${totalThreats} threat${totalThreats === 1 ? "" : "s"} (${newCount} new${existingCount > 0 ? `, ${existingCount} already in model` : ""})`;
      }
      if (emb3dApplyBtn) emb3dApplyBtn.disabled = newCount === 0;
    }
    function renderEmb3dPropertyTree() {
      if (!emb3dPropertyList) return;
      if (!emb3dAssessmentData || !Array.isArray(emb3dAssessmentData.properties) || emb3dAssessmentData.properties.length === 0) {
        emb3dPropertyList.innerHTML = '<p class="text-muted small mb-0">No EMB3D property mappings available.</p>';
        if (emb3dSelectionInfo) emb3dSelectionInfo.textContent = "No property mappings available.";
        if (emb3dApplyBtn) emb3dApplyBtn.disabled = true;
        return;
      }
      emb3dPropertyList.innerHTML = "";
      const childrenByParent = /* @__PURE__ */ new Map();
      emb3dPropertyMap.forEach((prop) => {
        const parentId = prop.parentProp || "";
        if (!parentId) return;
        if (!childrenByParent.has(parentId)) childrenByParent.set(parentId, []);
        childrenByParent.get(parentId).push(prop);
      });
      const processed = /* @__PURE__ */ new Set();
      const categoryGroups = /* @__PURE__ */ new Map();
      emb3dAssessmentData.properties.forEach((prop) => {
        const category = prop.category || "Other";
        if (!categoryGroups.has(category)) categoryGroups.set(category, []);
        categoryGroups.get(category).push(prop);
      });
      const sortedCategories = Array.from(categoryGroups.keys()).sort((a, b) => a.localeCompare(b));
      const appendProperty = (prop, level) => {
        if (!prop || processed.has(prop.id)) return;
        processed.add(prop.id);
        const wrap = document.createElement("div");
        wrap.className = "form-check mb-2";
        if (level > 0) {
          wrap.style.marginLeft = `${Math.min(level, 4) * 1.25}rem`;
        }
        const input = document.createElement("input");
        input.type = "checkbox";
        input.className = "form-check-input";
        input.id = `emb3d_prop_${prop.id}`;
        input.dataset.propId = prop.id;
        input.value = prop.id;
        input.checked = emb3dSelectedProperties.has(prop.id);
        input.addEventListener("change", () => handleEmb3dPropertyToggle(prop.id, input.checked));
        const label = document.createElement("label");
        label.className = "form-check-label w-100";
        label.setAttribute("for", input.id);
        const threatCount = prop.threatCount || (Array.isArray(prop.threats) ? prop.threats.length : 0);
        label.innerHTML = `
                <div class="d-flex justify-content-between align-items-center">
                    <span><strong>${emb3dEscape(prop.id || "")}</strong> \u2013 ${emb3dEscape(prop.text || "")}</span>
                    <span class="badge bg-secondary">${threatCount}</span>
                </div>
                <div class="small text-muted">${emb3dEscape(prop.category || "")}</div>
            `;
        wrap.appendChild(input);
        wrap.appendChild(label);
        emb3dPropertyList.appendChild(wrap);
        const children = (childrenByParent.get(prop.id) || []).slice().sort((a, b) => (a.text || "").localeCompare(b.text || ""));
        children.forEach((child) => appendProperty(child, level + 1));
      };
      sortedCategories.forEach((category) => {
        const heading = document.createElement("div");
        heading.className = "fw-semibold text-uppercase small text-muted mt-3";
        heading.textContent = category;
        emb3dPropertyList.appendChild(heading);
        const props = categoryGroups.get(category) || [];
        const roots = props.filter((p) => !p.parentProp);
        const sortedRoots = roots.slice().sort((a, b) => (a.text || "").localeCompare(b.text || ""));
        sortedRoots.forEach((prop) => appendProperty(prop, 0));
        props.forEach((prop) => appendProperty(prop, prop.parentProp ? 1 : 0));
      });
      emb3dPropertyMap.forEach((prop) => {
        if (!processed.has(prop.id)) appendProperty(prop, prop.parentProp ? 1 : 0);
      });
      renderEmb3dThreatPreview();
    }
    function handleEmb3dPropertyToggle(propId, checked) {
      if (checked) emb3dSelectedProperties.add(propId);
      else emb3dSelectedProperties.delete(propId);
      const prop = emb3dPropertyMap.get(propId);
      if (prop && Array.isArray(prop.subProps) && prop.subProps.length) {
        prop.subProps.forEach((childId) => {
          if (checked) emb3dSelectedProperties.add(childId);
          else emb3dSelectedProperties.delete(childId);
          const childInput = emb3dPropertyList ? emb3dPropertyList.querySelector(`input[data-prop-id="${childId}"]`) : null;
          if (childInput) childInput.checked = checked;
        });
      }
      renderEmb3dThreatPreview();
    }
    if (emb3dAssessmentBtn) {
      emb3dAssessmentBtn.addEventListener("click", async () => {
        try {
          if (emb3dPropertyList) {
            emb3dPropertyList.innerHTML = '<p class="text-muted small mb-0">Loading properties\u2026</p>';
          }
          await loadEmb3dAssessmentData();
          renderEmb3dPropertyTree();
          const modal = getEmb3dModalInstance();
          if (modal) modal.show();
        } catch (_) {
        }
      });
    }
    if (emb3dApplyBtn) {
      emb3dApplyBtn.addEventListener("click", () => {
        try {
          const selection = computeEmb3dThreatSelections();
          if (!selection.size) {
            showError("Select at least one property before applying the EMB3D assessment.");
            return;
          }
          const currentModel = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
          if (!currentModel) {
            showError("Load or generate a threat model before importing EMB3D threats.");
            return;
          }
          const updatedModel = JSON.parse(JSON.stringify(currentModel));
          if (!Array.isArray(updatedModel.threats)) updatedModel.threats = [];
          const existingThreatIds = /* @__PURE__ */ new Set();
          updatedModel.threats.forEach((thr) => {
            if (thr && thr.id != null) {
              existingThreatIds.add(String(thr.id));
            }
          });
          const makeThreatId = () => {
            let candidate;
            do {
              candidate = `threat-${Math.random().toString(36).slice(2, 6)}${Date.now().toString(36).slice(-4)}`;
            } while (existingThreatIds.has(candidate));
            existingThreatIds.add(candidate);
            return candidate;
          };
          const newThreats = [];
          selection.forEach((entry, tid) => {
            const candidateId = tid ? String(tid) : "";
            if (candidateId && existingThreatIds.has(candidateId)) return;
            const threat = entry.threat || {};
            const mitigations = (threat.mitigations || []).map((m) => ({
              id: m.id,
              text: m.text || m.name || m.id,
              level: m.level,
              implemented: !!m.implemented
            })).filter((m) => m.text);
            const cwes = (threat.cwes || []).map((c) => ({
              id: c.id,
              title: c.title,
              url: c.url,
              description: c.description
            })).filter((c) => c.id);
            const assignedId = candidateId || makeThreatId();
            existingThreatIds.add(assignedId);
            const sourceLabels = Array.isArray(threat.labels) ? threat.labels.map((l) => String(l)) : [];
            const labels = ensureEmb3dLabels(sourceLabels);
            const newThreat = {
              id: assignedId,
              name: threat.name || threat.id || "Threat",
              category: determineStrideCategory(threat.name || threat.description || ""),
              description: threat.description || threat.name || "",
              patientSafetyImpact: "None",
              affectedComponents: [],
              affectedDataFlows: [],
              mitigationImplemented: false,
              mitigationProposals: mitigations,
              mitigations,
              cwes,
              labels
            };
            newThreats.push(newThreat);
            updatedModel.threats.push(newThreat);
          });
          if (!newThreats.length) {
            showError("All selected EMB3D threats are already present in the model.");
            renderEmb3dThreatPreview();
            return;
          }
          try {
            window.currentThreatModel = updatedModel;
          } catch (_) {
          }
          window.dispatchEvent(new CustomEvent("architecture:modified", { detail: { model: updatedModel, addedThreats: newThreats } }));
          const modal = getEmb3dModalInstance();
          if (modal) modal.hide();
          showSuccess(`Added ${newThreats.length} EMB3D threat${newThreats.length === 1 ? "" : "s"} to the model.`);
          renderEmb3dThreatPreview();
        } catch (error) {
          console.error("Failed to import EMB3D threats:", error);
          showError("Failed to add EMB3D threats to the model.");
        }
      });
    }
    const GUIDED_STEPS = [
      "Completeness Check",
      "Architecture Extraction",
      "Spoofing",
      "Tampering",
      "Repudiation",
      "Information Disclosure",
      "Denial of Service",
      "Elevation of Privilege"
      // Note: Attack Tree generation is intentionally separated from analysis steps.
      // Use the Attack Trees button to start a dedicated guided flow for a selected threat.
    ];
    const STRIDE_TO_PROMPT = {
      "Spoofing": "SPOOFING",
      "Tampering": "TAMPERING",
      "Repudiation": "REPUDIATION",
      "Information Disclosure": "INFO_DISCLOSURE",
      "Denial of Service": "DOS",
      "Elevation of Privilege": "ELEVATION"
    };
    const STRIDE_VALUE_TO_LABEL = {
      spoofing: "Spoofing",
      tampering: "Tampering",
      repudiation: "Repudiation",
      information_disclosure: "Information Disclosure",
      denial_of_service: "Denial of Service",
      elevation_of_privilege: "Elevation of Privilege"
    };
    function strideLabelFromValue(value) {
      if (!value) return "";
      const normalized = value.toString().trim().toLowerCase();
      if (STRIDE_VALUE_TO_LABEL[normalized]) return STRIDE_VALUE_TO_LABEL[normalized];
      return normalized.split("_").map((part) => part ? part.charAt(0).toUpperCase() + part.slice(1) : "").join(" ").trim();
    }
    function strideLabelsFromValues(values) {
      return (values || []).map(strideLabelFromValue).filter(Boolean);
    }
    let guided = {
      enabled: false,
      stepIndex: 0,
      // 0..7
      userDescription: "",
      architecture: null,
      threats: [],
      attackTrees: [],
      attackTreeIndex: 0,
      attackTreeOnly: false,
      attackTreeTargetThreatId: null,
      killChainOnly: false,
      killChainTargetThreatId: null,
      promptCopied: false,
      sessionStarted: false
    };
    let riskEvalAbortController = null;
    let compareAbortController = null;
    let currentAnalysisContext = null;
    function isModifyModeActive() {
      return !!(modifyModeSwitch && modifyModeSwitch.checked);
    }
    function updateModifyModeUI() {
      const on = isModifyModeActive();
      if (on) {
        if (modifyModeHelp) modifyModeHelp.classList.remove("d-none");
        if (appDescription && typeof defaultDescriptionPlaceholder === "string") {
          appDescription.placeholder = "Describe the architecture change to apply (new component, flow, or boundary).";
        }
        if (analyzeDescBtnText) analyzeDescBtnText.textContent = "Apply Modification";
        setWorkflowStage("analysis", "start");
      } else {
        if (modifyModeHelp) modifyModeHelp.classList.add("d-none");
        if (appDescription && typeof defaultDescriptionPlaceholder === "string") {
          appDescription.placeholder = defaultDescriptionPlaceholder;
        }
        if (analyzeDescBtnText) analyzeDescBtnText.textContent = "Analyze Description";
        if (!guided.enabled) {
          setAnalyzeBtnHighlight(false);
        }
      }
    }
    let guidedPrompts = null;
    initialisePromptLibrary();
    promptManager.ensureGuided().then((data) => {
      if (data) guidedPrompts = data;
    }).catch((err) => {
      if (err) console.warn("Prompt manager preload failed:", err);
    });
    async function ensureGuidedPrompts(options = {}) {
      const { forceReload = false } = options || {};
      if (!forceReload && guidedPrompts) return guidedPrompts;
      const managed = await promptManager.ensureGuided(forceReload);
      if (managed) {
        guidedPrompts = managed;
        return guidedPrompts;
      }
      try {
        const res = await fetch("/guided/prompts");
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Failed to load prompts (${res.status})`);
        guidedPrompts = data;
        return guidedPrompts;
      } catch (err) {
        console.warn("Falling back to built-in prompt defaults:", err);
        guidedPrompts = JSON.parse(JSON.stringify(FALLBACK_GUIDED_PROMPTS));
        return guidedPrompts;
      }
    }
    let currentRiskEvaluation = null;
    let currentRiskProject = null;
    let currentRiskProjectSlug = "";
    let currentRiskReportId = "";
    let currentRiskReportName = "";
    let currentRiskReportUrl = "";
    let currentRiskReports = [];
    let riskEvaluationDirty = false;
    const comparisonTargetCache = /* @__PURE__ */ new Map();
    let currentComparisonReport = null;
    let currentComparisonProject = "";
    let currentComparisonTarget = "";
    let currentComparisonTargetVersion = null;
    let currentComparisonReportUrl = "";
    let comparisonReportDirty = false;
    let unloadWarningActive = false;
    let emb3dReevalAbortController = null;
    let currentEmb3dOutcome = null;
    function getCurrentProjectName() {
      try {
        if (typeof window !== "undefined") {
          const cached = window.currentProjectName;
          if (typeof cached === "string" && cached.trim()) {
            return cached.trim();
          }
        }
      } catch (_) {
      }
      try {
        if (typeof taskId === "string" && taskId.startsWith("__project__:")) {
          const name = taskId.split(":", 2)[1] || "";
          try {
            if (typeof window !== "undefined") {
              window.currentProjectName = name;
            }
          } catch (_) {
          }
          return name;
        }
      } catch (_) {
      }
      return "";
    }
    function extractRiskProjectSlug(url) {
      if (!url) return "";
      try {
        const base = typeof window !== "undefined" && window.location && window.location.origin ? window.location.origin : "http://localhost";
        const parsed = new URL(url, base);
        const segments = parsed.pathname.split("/").filter(Boolean);
        const idx = segments.indexOf("risk_evaluation_view");
        if (idx >= 0 && segments.length > idx + 1) {
          return decodeURIComponent(segments[idx + 1]) || "";
        }
      } catch (_) {
      }
      return "";
    }
    function handleBeforeUnload(event) {
      if (!riskEvaluationDirty && !comparisonReportDirty) {
        return void 0;
      }
      const message = "You have unsaved LLM reports. Save them before leaving to avoid losing changes.";
      event.preventDefault();
      event.returnValue = message;
      return message;
    }
    function updateUnloadProtection() {
      const shouldWarn = riskEvaluationDirty || comparisonReportDirty;
      if (shouldWarn && !unloadWarningActive) {
        window.addEventListener("beforeunload", handleBeforeUnload);
        unloadWarningActive = true;
      } else if (!shouldWarn && unloadWarningActive) {
        window.removeEventListener("beforeunload", handleBeforeUnload);
        unloadWarningActive = false;
      }
    }
    function displayStatusForContext(context, title, message, tone, options = {}) {
      const opts = options || {};
      const normalizedTone = tone || "info";
      const effectiveTitle = title || "Status";
      const toastMessage = typeof opts.toastMessage === "string" ? opts.toastMessage : null;
      const suppressToast = !!opts.suppressToast;
      let effectiveMessage = "";
      if (typeof message === "string" && message.trim()) {
        effectiveMessage = message.trim();
      } else if (toastMessage && toastMessage.trim()) {
        effectiveMessage = toastMessage.trim();
      }
      if (!effectiveMessage) {
        try {
          if (typeof window !== "undefined" && window.hideGlobalProgress) {
            window.hideGlobalProgress(context || void 0);
          }
        } catch (_) {
        }
        return;
      }
      if (context && currentAnalysisContext === context && normalizedTone === "info") {
        try {
          if (typeof window !== "undefined" && window.updateGlobalProgress) {
            window.updateGlobalProgress({ title: effectiveTitle, message: effectiveMessage });
            return;
          }
        } catch (_) {
        }
      }
      const celebrate = normalizedTone === "success" ? opts.celebrate !== false : !!opts.celebrate;
      try {
        if (typeof window !== "undefined" && window.displayGlobalStatus) {
          window.displayGlobalStatus({
            context,
            title: effectiveTitle,
            message: effectiveMessage,
            tone: normalizedTone,
            autoHide: !!opts.autoHide,
            celebrate
          });
        }
      } catch (_) {
      }
      if (normalizedTone === "success" && celebrate && !suppressToast) {
        const blobMessage = toastMessage && toastMessage.trim() || effectiveMessage;
        if (blobMessage) {
          try {
            showSuccess(blobMessage);
          } catch (_) {
          }
        }
      }
    }
    function setRiskStatus(message, tone, options = {}) {
      const opts = { ...options };
      if (tone === "success") {
        if (typeof opts.celebrate === "undefined") {
          opts.celebrate = true;
        }
        if (typeof opts.suppressToast === "undefined") {
          opts.suppressToast = true;
        }
      }
      displayStatusForContext("risk", "Risk Evaluation", message, tone, opts);
    }
    function setEmb3dStatus(message, tone, options = {}) {
      const opts = { ...options };
      if (tone === "success") {
        if (typeof opts.autoHide === "undefined") {
          opts.autoHide = true;
        }
        if (typeof opts.celebrate === "undefined") {
          opts.celebrate = true;
        }
        if (typeof opts.suppressToast === "undefined") {
          opts.suppressToast = true;
        }
      }
      displayStatusForContext("emb3d", "EMB3D Assessment", message, tone, opts);
    }
    function renderEmb3dReevaluation(outcome) {
      currentEmb3dOutcome = outcome || null;
      if (!emb3dReevalSummary || !emb3dReevalSummaryContent) return;
      if (!outcome) {
        emb3dReevalSummary.classList.add("d-none");
        emb3dReevalSummaryContent.innerHTML = "";
        return;
      }
      const esc = (val) => {
        if (typeof window !== "undefined" && window.UI && typeof window.UI.escapeHtml === "function") {
          return window.UI.escapeHtml(val);
        }
        if (val == null) return "";
        return String(val);
      };
      const rows = [];
      if (outcome.summary) {
        rows.push(`<p class="mb-2">${esc(outcome.summary)}</p>`);
      }
      const details = Array.isArray(outcome.details) ? outcome.details : [];
      if (details.length) {
        const items = details.map((entry) => {
          const fields = Array.isArray(entry.fields) && entry.fields.length ? entry.fields.join(", ") : "fields";
          const note = entry.notes ? ` \u2013 ${esc(entry.notes)}` : "";
          return `<li><strong>${esc(entry.id || "")}</strong>: updated ${esc(fields)}${note}</li>`;
        }).join("");
        rows.push(`<ul class="mb-0 ps-3">${items}</ul>`);
      }
      if (!rows.length) {
        emb3dReevalSummaryContent.innerHTML = "";
        emb3dReevalSummary.classList.add("d-none");
        return;
      }
      emb3dReevalSummaryContent.innerHTML = rows.join("");
      emb3dReevalSummary.classList.remove("d-none");
    }
    function isMissingEmb3dValue(value) {
      if (value == null) return true;
      if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) return true;
        const lower = trimmed.toLowerCase();
        return lower === "none" || lower === "unknown" || lower === "n/a";
      }
      if (Array.isArray(value)) {
        return value.length === 0;
      }
      if (typeof value === "object") {
        return Object.keys(value).length === 0;
      }
      return false;
    }
    function collectEmb3dTargets(model) {
      const threats = model && Array.isArray(model.threats) ? model.threats : [];
      const targets = [];
      threats.forEach((thr) => {
        if (!thr || typeof thr !== "object") return;
        const tid = String(thr.id || "");
        if (!EMB3D_ID_REGEX.test(tid)) return;
        const labels = Array.isArray(thr.labels) ? thr.labels : [];
        if (labels.length) {
          const hasEmb3dLabel = labels.some(isEmb3dLikeLabel);
          const hasTidLabel = labels.map(normalizeLabelValue).some((lbl) => EMB3D_ID_REGEX.test(lbl));
          if (!hasEmb3dLabel && !hasTidLabel) return;
        }
        const missingFields = [];
        if (isMissingEmb3dValue(thr.patientSafetyImpact)) missingFields.push("patientSafetyImpact");
        if (isMissingEmb3dValue(thr.affectedComponents)) missingFields.push("affectedComponents");
        if (isMissingEmb3dValue(thr.affectedDataFlows)) missingFields.push("affectedDataFlows");
        if (isMissingEmb3dValue(thr.mitigationProposals)) missingFields.push("mitigationProposals");
        if (isMissingEmb3dValue(thr.mitigations)) missingFields.push("mitigations");
        const severityMissing = isMissingEmb3dValue(thr.severity) && isMissingEmb3dValue(thr.riskRating);
        if (severityMissing) missingFields.push("severity");
        const cvssObj = thr.cvss && typeof thr.cvss === "object" ? thr.cvss : null;
        const vectorMissing = !cvssObj || isMissingEmb3dValue(cvssObj.vector);
        const baseScoreMissing = !cvssObj || typeof cvssObj.baseScore !== "number" || Number.isNaN(cvssObj.baseScore);
        if ((vectorMissing || baseScoreMissing) && !missingFields.includes("cvss")) missingFields.push("cvss");
        const rationaleMissing = isMissingEmb3dValue(thr.cvssRationale);
        if (rationaleMissing && !missingFields.includes("cvssRationale")) missingFields.push("cvssRationale");
        if (!missingFields.length) return;
        const entry = {
          id: tid,
          name: thr.name || "",
          description: thr.description || "",
          patientSafetyImpact: thr.patientSafetyImpact || "",
          affectedComponents: Array.isArray(thr.affectedComponents) ? thr.affectedComponents.slice() : [],
          affectedDataFlows: Array.isArray(thr.affectedDataFlows) ? thr.affectedDataFlows.slice() : [],
          mitigationProposals: Array.isArray(thr.mitigationProposals) ? thr.mitigationProposals : [],
          mitigations: Array.isArray(thr.mitigations) ? thr.mitigations : [],
          severity: thr.severity || thr.riskRating || "",
          missingFields
        };
        if (cvssObj) {
          entry.cvss = { ...cvssObj };
        }
        if (typeof thr.cvssRationale === "string") {
          entry.cvssRationale = thr.cvssRationale;
        }
        if (thr.labels) entry.labels = thr.labels;
        targets.push(entry);
      });
      return targets;
    }
    function applyEmb3dUpdatesToModel(updates) {
      const model = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
      if (!model || !Array.isArray(model.threats)) {
        return { applied: 0, details: [] };
      }
      const idMap = /* @__PURE__ */ new Map();
      model.threats.forEach((thr) => {
        if (!thr || typeof thr !== "object") return;
        const registerKey = (value) => {
          if (value == null) return;
          const key = String(value).trim();
          if (!key) return;
          idMap.set(key.toLowerCase(), thr);
        };
        registerKey(thr.id);
        if (Array.isArray(thr.labels)) {
          thr.labels.forEach((label) => {
            const str = String(label || "").trim();
            registerKey(str);
            if (!str) return;
            const tidMatch = str.match(/tid-\d{3,}/i);
            if (tidMatch) registerKey(tidMatch[0]);
            if (str.includes(":")) {
              const parts = str.split(":");
              registerKey(parts[parts.length - 1]);
            }
          });
        }
        if (Array.isArray(thr.externalIds)) {
          thr.externalIds.forEach(registerKey);
        }
        registerKey(thr.externalId);
        registerKey(thr.sourceId);
        registerKey(thr.source_id);
        registerKey(thr.emb3dId);
        registerKey(thr.emb3d_id);
      });
      const allowedFields = /* @__PURE__ */ new Set(["patientSafetyImpact", "affectedComponents", "affectedDataFlows", "mitigationProposals", "mitigations", "severity", "riskRating", "cvss", "cvssRationale"]);
      const details = [];
      let applied = 0;
      (Array.isArray(updates) ? updates : []).forEach((update) => {
        if (!update || typeof update !== "object") return;
        const tid = String(update.id || "").trim();
        if (!tid) return;
        const threat = idMap.get(tid.toLowerCase());
        if (!threat) return;
        threat.labels = ensureEmb3dLabels(threat.labels);
        const changedFields = [];
        Object.entries(update).forEach(([key, value]) => {
          if (key === "id" || key === "notes" || key === "summary") return;
          if (!allowedFields.has(key)) return;
          if (value == null) return;
          if (key === "patientSafetyImpact") {
            if (typeof value !== "string" || !value.trim()) return;
            if (!isMissingEmb3dValue(threat.patientSafetyImpact)) return;
            threat.patientSafetyImpact = value.trim();
            changedFields.push("patientSafetyImpact");
            return;
          }
          if (key === "affectedComponents" || key === "affectedDataFlows") {
            if (!Array.isArray(value) || !value.length) return;
            if (!isMissingEmb3dValue(threat[key])) return;
            threat[key] = value.slice();
            changedFields.push(key);
            return;
          }
          if (key === "mitigationProposals" || key === "mitigations") {
            if (!Array.isArray(value) || !value.length) return;
            if (!isMissingEmb3dValue(threat[key])) return;
            threat[key] = value;
            changedFields.push(key);
            return;
          }
          if (key === "severity" || key === "riskRating") {
            if (typeof value !== "string" || !value.trim()) return;
            const targetKey = key === "riskRating" ? "riskRating" : "severity";
            if (!isMissingEmb3dValue(threat[targetKey])) return;
            const severityValue = value.trim();
            threat[targetKey] = severityValue;
            if (targetKey === "severity" && isMissingEmb3dValue(threat.riskRating)) {
              threat.riskRating = severityValue;
            }
            if (targetKey === "riskRating" && isMissingEmb3dValue(threat.severity)) {
              threat.severity = severityValue;
            }
            if (!threat.cvss || typeof threat.cvss !== "object") {
              threat.cvss = {};
            }
            if (isMissingEmb3dValue(threat.cvss.severity)) {
              threat.cvss.severity = severityValue;
            }
            changedFields.push(targetKey);
            return;
          }
          if (key === "cvss") {
            if (!value || typeof value !== "object" || Array.isArray(value)) return;
            if (!threat.cvss || typeof threat.cvss !== "object") {
              threat.cvss = {};
            }
            const cvssChanges = [];
            if (typeof value.vector === "string" && value.vector.trim()) {
              const trimmedVector = value.vector.trim();
              if (isMissingEmb3dValue(threat.cvss.vector)) {
                threat.cvss.vector = trimmedVector;
                cvssChanges.push("cvss.vector");
              }
            }
            if (value.baseScore != null) {
              const baseScore = Number(value.baseScore);
              const currentScore = typeof threat.cvss.baseScore === "number" ? threat.cvss.baseScore : null;
              if (Number.isFinite(baseScore) && (currentScore == null || Number.isNaN(currentScore))) {
                threat.cvss.baseScore = baseScore;
                cvssChanges.push("cvss.baseScore");
                if (isMissingEmb3dValue(threat.cvss.severity)) {
                  const derivedSeverity = cvssSeverityFromScore(baseScore);
                  if (derivedSeverity) {
                    threat.cvss.severity = derivedSeverity;
                    cvssChanges.push("cvss.severity");
                  }
                }
              }
            }
            if (value.exploitability != null) {
              const exploitability = Number(value.exploitability);
              const currentExploitability = typeof threat.cvss.exploitability === "number" ? threat.cvss.exploitability : null;
              if (Number.isFinite(exploitability) && (currentExploitability == null || Number.isNaN(currentExploitability))) {
                threat.cvss.exploitability = exploitability;
                cvssChanges.push("cvss.exploitability");
              }
            }
            if (typeof value.severity === "string" && value.severity.trim()) {
              const trimmedSeverity = value.severity.trim();
              if (isMissingEmb3dValue(threat.cvss.severity)) {
                threat.cvss.severity = trimmedSeverity;
                cvssChanges.push("cvss.severity");
              }
            }
            if (!isMissingEmb3dValue(threat.cvss.severity)) {
              const sev = threat.cvss.severity;
              if (isMissingEmb3dValue(threat.severity)) {
                threat.severity = sev;
              }
              if (isMissingEmb3dValue(threat.riskRating)) {
                threat.riskRating = sev;
              }
            }
            cvssChanges.forEach((fieldName) => {
              if (!changedFields.includes(fieldName)) changedFields.push(fieldName);
            });
            let rationaleApplied = false;
            const applyRationale = (text) => {
              if (!text) return;
              if (isMissingEmb3dValue(text)) return;
              if (!isMissingEmb3dValue(threat.cvssRationale)) return;
              threat.cvssRationale = text;
              rationaleApplied = true;
            };
            if (typeof update.cvssRationale === "string") {
              applyRationale(update.cvssRationale.trim());
            }
            if (!rationaleApplied && typeof update.notes === "string") {
              applyRationale(update.notes.trim());
            }
            if (rationaleApplied && !changedFields.includes("cvssRationale")) {
              changedFields.push("cvssRationale");
            }
            return;
          }
          if (key === "cvssRationale") {
            if (typeof value !== "string") return;
            const trimmed = value.trim();
            if (!trimmed) return;
            if (!isMissingEmb3dValue(threat.cvssRationale)) return;
            threat.cvssRationale = trimmed;
            if (!changedFields.includes("cvssRationale")) {
              changedFields.push("cvssRationale");
            }
            return;
          }
        });
        if (changedFields.length) {
          applied += 1;
          details.push({
            id: String(threat.id || tid),
            fields: changedFields,
            notes: typeof update.notes === "string" ? update.notes.trim() : typeof update.note === "string" ? update.note.trim() : ""
          });
        }
      });
      if (applied) {
        try {
          window.currentThreatModel = model;
        } catch (_) {
        }
        window.dispatchEvent(new CustomEvent("architecture:modified", { detail: { model, updatedThreats: details.map((d) => d.id) } }));
      }
      return { applied, details };
    }
    function applyThreatReviewUpdatesToModel(updates) {
      const model = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
      if (!model || !Array.isArray(model.threats)) {
        return { applied: 0, details: [] };
      }
      const idMap = /* @__PURE__ */ new Map();
      const registerKey = (value, threat) => {
        if (value == null) return;
        const key = String(value).trim();
        if (!key) return;
        idMap.set(key.toLowerCase(), threat);
      };
      model.threats.forEach((threat) => {
        if (!threat || typeof threat !== "object") return;
        registerKey(threat.id, threat);
        if (Array.isArray(threat.labels)) {
          threat.labels.forEach((label) => {
            const str = String(label || "").trim();
            if (!str) return;
            registerKey(str, threat);
            if (str.includes(":")) {
              const parts = str.split(":");
              registerKey(parts[parts.length - 1], threat);
            }
          });
        }
        if (Array.isArray(threat.externalIds)) {
          threat.externalIds.forEach((value) => registerKey(value, threat));
        }
        registerKey(threat.externalId, threat);
        registerKey(threat.sourceId, threat);
        registerKey(threat.source_id, threat);
      });
      const allowedFields = /* @__PURE__ */ new Set([
        "title",
        "name",
        "summary",
        "description",
        "category",
        "severity",
        "riskRating",
        "likelihood",
        "patientImpact",
        "confidence",
        "status",
        "notes",
        "labels",
        "recommendations",
        "mitigations",
        "rationale",
        "justification",
        "assumptions",
        "references",
        "cwes",
        "cvss",
        "cvssRationale"
      ]);
      const stableStringify = (value, seen = /* @__PURE__ */ new WeakSet()) => {
        if (value === null) return "null";
        const type = typeof value;
        if (type === "undefined") return "undefined";
        if (type === "number" || type === "boolean") return JSON.stringify(value);
        if (type === "string") return JSON.stringify(value);
        if (type !== "object") return String(value);
        if (seen.has(value)) return '"[Circular]"';
        seen.add(value);
        if (Array.isArray(value)) {
          return `[${value.map((item) => stableStringify(item, seen)).join(",")}]`;
        }
        const keys = Object.keys(value).sort();
        const props = keys.map((key) => `${JSON.stringify(key)}:${stableStringify(value[key], seen)}`);
        return `{${props.join(",")}}`;
      };
      const cloneValue = (value) => {
        if (value === null || typeof value !== "object") {
          return value;
        }
        if (Array.isArray(value)) {
          return value.map((item) => cloneValue(item));
        }
        const copy = {};
        Object.keys(value).forEach((key) => {
          copy[key] = cloneValue(value[key]);
        });
        return copy;
      };
      const details = [];
      let applied = 0;
      (Array.isArray(updates) ? updates : []).forEach((update) => {
        if (!update || typeof update !== "object") return;
        const tid = String(update.id || "").trim();
        if (!tid) return;
        const threat = idMap.get(tid.toLowerCase());
        if (!threat) return;
        const changedFields = [];
        Object.entries(update).forEach(([key, value]) => {
          if (key === "id") return;
          if (!allowedFields.has(key)) return;
          if (value === void 0) return;
          const newValue = cloneValue(value);
          const existingValue = threat[key];
          const before = stableStringify(existingValue);
          const after = stableStringify(newValue);
          if (before === after) return;
          threat[key] = newValue;
          changedFields.push(key);
        });
        if (changedFields.length) {
          applied += 1;
          details.push({
            id: String(threat.id || tid),
            fields: changedFields.slice()
          });
        }
      });
      if (applied) {
        try {
          window.currentThreatModel = model;
        } catch (_) {
        }
        window.dispatchEvent(new CustomEvent("architecture:modified", {
          detail: {
            model,
            updatedThreats: details.map((entry) => entry.id)
          }
        }));
      }
      return { applied, details };
    }
    async function runEmb3dReevaluation() {
      if (!emb3dReevalStartBtn) return;
      const model = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
      if (!model) {
        setEmb3dStatus("Threat model not loaded. Generate or load a model first.", "warning");
        return;
      }
      const targets = collectEmb3dTargets(model);
      if (!targets.length) {
        renderEmb3dReevaluation(null);
        setEmb3dStatus("No EMB3D threats require reevaluation.", "info");
        setWorkflowStage("emb3d", "start");
        return;
      }
      const project = getCurrentProjectName();
      const controller = new AbortController();
      emb3dReevalAbortController = controller;
      let reviewRequest = null;
      try {
        emb3dReevalStartBtn.disabled = true;
        if (emb3dReevalCancelBtn) {
          emb3dReevalCancelBtn.classList.remove("d-none");
          emb3dReevalCancelBtn.disabled = false;
        }
        setEmb3dStatus("Running EMB3D reevaluation...", "info");
        renderEmb3dReevaluation(null);
        setWorkflowStage("emb3d", "idle");
        if (window.showGlobalProgress) {
          window.showGlobalProgress({ context: "emb3d", title: "EMB3D Assessment", message: "Running EMB3D reevaluation..." });
        }
        reviewRequest = prepareReviewerPayload("emb3d", {
          pendingMessage: "Reviewer will analyse EMB3D updates after this run completes."
        });
        const payload = { project, model, targets };
        if (reviewRequest) {
          payload.review = reviewRequest;
        }
        const res = await fetch("/emb3d/reevaluate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data && data.error ? data.error : "Failed to run EMB3D reevaluation.");
        }
        const updates = Array.isArray(data.updates) ? data.updates : [];
        const applied = applyEmb3dUpdatesToModel(updates);
        const summaryText = data.summary || (applied.applied ? `Updated ${applied.applied} EMB3D threat${applied.applied === 1 ? "" : "s"}.` : "No EMB3D updates were returned.");
        renderEmb3dReevaluation({ summary: summaryText, details: applied.details });
        if (window.hideGlobalProgress) {
          window.hideGlobalProgress("emb3d");
        }
        const baseInfoMessage = data.info || (applied.applied ? "EMB3D reevaluation applied updates. Remember to save your project." : "EMB3D reevaluation completed. No changes were necessary.");
        const statusTone = data.tone && data.tone !== "info" ? data.tone : "success";
        const successHeadline = "EMB3D reevaluation complete.";
        const combinedMessage = statusTone === "success" ? [successHeadline, baseInfoMessage].filter(Boolean).join(" ") : baseInfoMessage;
        const statusOptions = statusTone === "success" ? { autoHide: true, toastMessage: successHeadline, celebrate: true } : {};
        setEmb3dStatus(combinedMessage, statusTone, statusOptions);
        setWorkflowStage("emb3d", "idle");
        applyReviewerSummary("emb3d", data.review, {
          successMessage: "Reviewer insights for EMB3D reevaluation are ready below.",
          emptyMessage: "Reviewer completed without additional EMB3D notes."
        });
      } catch (err) {
        if (window.hideGlobalProgress) {
          window.hideGlobalProgress("emb3d");
        }
        if (reviewRequest && reviewRequest.enabled) {
          const tone = err && err.name === "AbortError" ? "warning" : "danger";
          const message = tone === "warning" ? "Reviewer request cancelled." : "Reviewer improvements unavailable due to an error.";
          setReviewerStatus("emb3d", message, tone);
        }
        if (err && err.name === "AbortError") {
          setEmb3dStatus("EMB3D reevaluation cancelled.", "warning");
        } else {
          setEmb3dStatus(err && err.message ? err.message : "Failed to run EMB3D reevaluation.", "danger");
        }
        setWorkflowStage("emb3d", "start");
      } finally {
        emb3dReevalAbortController = null;
        if (emb3dReevalStartBtn) emb3dReevalStartBtn.disabled = false;
        if (emb3dReevalCancelBtn) {
          emb3dReevalCancelBtn.classList.add("d-none");
          emb3dReevalCancelBtn.disabled = true;
        }
      }
    }
    function updateRiskReportOptions(reports, activeId) {
      currentRiskReports = sortRiskHistoryEntries(Array.isArray(reports) ? reports : []);
      if (riskEvalReportSelect) {
        const previousValue = typeof riskEvalReportSelect.value === "string" ? riskEvalReportSelect.value : "";
        const targetValue = activeId != null && activeId !== "" ? String(activeId) : previousValue || "";
        riskEvalReportSelect.innerHTML = "";
        if (!currentRiskReports.length) {
          const opt = document.createElement("option");
          opt.value = "";
          opt.textContent = "No saved reports yet";
          riskEvalReportSelect.appendChild(opt);
          riskEvalReportSelect.disabled = true;
        } else {
          let matched = false;
          currentRiskReports.forEach((report) => {
            const opt = document.createElement("option");
            opt.value = report.reportId;
            const label = report.reportName ? String(report.reportName) : report.reportId;
            opt.textContent = label;
            if (!matched && targetValue && String(targetValue) === String(report.reportId)) {
              opt.selected = true;
              matched = true;
            }
            riskEvalReportSelect.appendChild(opt);
          });
          if (matched) {
            riskEvalReportSelect.value = targetValue;
          } else {
            riskEvalReportSelect.selectedIndex = 0;
          }
          riskEvalReportSelect.disabled = false;
        }
      }
      if (riskEvalLoadReportBtn) {
        const canLoad = currentRiskReports.length > 0;
        riskEvalLoadReportBtn.disabled = !canLoad;
        riskEvalLoadReportBtn.classList.toggle("d-none", !canLoad);
      }
      renderRiskReportHistory(activeId);
    }
    function renderRiskReportHistory(activeId) {
      if (!riskEvalHistory || !riskEvalHistoryBody) return;
      riskEvalHistoryBody.innerHTML = "";
      const selectedId = activeId != null && activeId !== "" ? String(activeId) : "";
      if (!currentRiskReports.length) {
        riskEvalHistory.classList.add("d-none");
        if (riskEvalHistoryChart) riskEvalHistoryChart.update([]);
        return;
      }
      riskEvalHistory.classList.remove("d-none");
      currentRiskReports.forEach((entry) => {
        if (!entry || !entry.reportId) return;
        const row = document.createElement("tr");
        row.dataset.reportId = entry.reportId;
        row.classList.toggle("table-active", selectedId && entry.reportId === selectedId);
        row.setAttribute("role", "button");
        row.setAttribute("tabindex", "0");
        const reportCell = document.createElement("td");
        const nameEl = document.createElement("div");
        nameEl.className = "fw-semibold";
        nameEl.textContent = entry.reportName || entry.reportId;
        reportCell.appendChild(nameEl);
        const metaEl = document.createElement("div");
        metaEl.className = "text-muted small";
        if (entry.legacy) {
          metaEl.textContent = "Imported legacy report";
        } else {
          const stamp2 = entry.generatedAt || entry.updatedAt || entry.createdAt;
          metaEl.textContent = stamp2 ? formatRiskHistoryDate(stamp2) : "\u2014";
        }
        reportCell.appendChild(metaEl);
        row.appendChild(reportCell);
        const badgeCell = (value) => {
          const cell = document.createElement("td");
          if (value) {
            const badge = document.createElement("span");
            badge.className = `badge bg-${riskLevelToVariant(value)} rounded-pill`;
            badge.textContent = value;
            cell.appendChild(badge);
          } else {
            cell.textContent = "\u2014";
          }
          return cell;
        };
        row.appendChild(badgeCell(entry.overallRisk));
        row.appendChild(badgeCell(entry.patientImpact));
        const generatedCell = document.createElement("td");
        const stamp = entry.generatedAt || entry.updatedAt || entry.createdAt;
        generatedCell.textContent = stamp ? formatRiskHistoryDate(stamp) : "\u2014";
        row.appendChild(generatedCell);
        const summaryCell = document.createElement("td");
        summaryCell.className = "small";
        if (entry.summary) {
          summaryCell.textContent = truncateRiskSummary(entry.summary, 140);
        } else if (typeof entry.pendingCount === "number" && entry.pendingCount > 0) {
          summaryCell.textContent = `${entry.pendingCount} mitigation gap${entry.pendingCount === 1 ? "" : "s"} noted.`;
        } else {
          summaryCell.textContent = "\u2014";
        }
        if (typeof entry.pendingCount === "number" && entry.pendingCount > 0) {
          const badge = document.createElement("span");
          badge.className = "badge bg-warning text-dark ms-2";
          badge.textContent = `${entry.pendingCount} pending`;
          summaryCell.appendChild(badge);
        }
        row.appendChild(summaryCell);
        riskEvalHistoryBody.appendChild(row);
      });
      if (riskEvalHistoryChart) {
        riskEvalHistoryChart.update(currentRiskReports);
      }
    }
    function getRiskReportNameInputValue() {
      if (!riskEvalReportNameInput || typeof riskEvalReportNameInput.value !== "string") return "";
      return riskEvalReportNameInput.value.trim();
    }
    function renderRiskEvaluation(evaluation, project, options = {}) {
      currentRiskEvaluation = evaluation || null;
      currentRiskProject = project || "";
      const reportsMeta = Array.isArray(options && options.availableReports) ? options.availableReports : null;
      const activeReportId = options && options.reportId ? String(options.reportId) : evaluation && evaluation.reportId ? String(evaluation.reportId) : "";
      if (reportsMeta) {
        updateRiskReportOptions(reportsMeta, activeReportId);
      } else if (riskEvalReportSelect && currentRiskReports.length) {
        updateRiskReportOptions(currentRiskReports, activeReportId);
      }
      currentRiskReportId = activeReportId;
      const providedUrl = options && options.reportUrl ? String(options.reportUrl) : "";
      currentRiskReportUrl = providedUrl;
      if (providedUrl) {
        const slug = extractRiskProjectSlug(providedUrl);
        if (slug) currentRiskProjectSlug = slug;
      } else {
        currentRiskProjectSlug = "";
      }
      const derivedName = evaluation && typeof evaluation.reportName === "string" ? evaluation.reportName : options && typeof options.reportName === "string" ? options.reportName : "";
      currentRiskReportName = derivedName || getRiskReportNameInputValue();
      try {
        if (typeof window !== "undefined" && project) {
          window.currentProjectName = project;
        }
      } catch (_) {
      }
      const persisted = Object.prototype.hasOwnProperty.call(options || {}, "persisted") ? !!options.persisted : true;
      if (riskEvalReportNameInput) {
        if (currentRiskReportName) {
          riskEvalReportNameInput.value = currentRiskReportName;
        } else if (!getRiskReportNameInputValue()) {
          riskEvalReportNameInput.value = "";
        }
      }
      if (!evaluation) {
        riskEvaluationDirty = false;
        updateRiskActionButtons();
        updateUnloadProtection();
        if (!riskEvalSummary) return;
        riskEvalSummary.classList.add("d-none");
        if (riskEvalSummaryContent) riskEvalSummaryContent.innerHTML = "";
        return;
      }
      if (currentRiskEvaluation && currentRiskReportName) {
        currentRiskEvaluation.reportName = currentRiskReportName;
      }
      riskEvaluationDirty = !persisted;
      updateRiskActionButtons();
      updateUnloadProtection();
      if (!riskEvalSummary) return;
      const rows = [];
      const esc = (val) => {
        if (typeof window !== "undefined" && window.UI && typeof window.UI.escapeHtml === "function") {
          return window.UI.escapeHtml(val);
        }
        if (val == null) return "";
        return String(val);
      };
      if (currentRiskReportName) {
        rows.push(`<div><strong>Report Name:</strong> ${esc(currentRiskReportName)}</div>`);
      }
      const overall = esc(evaluation.overallRisk || "Unknown");
      const patient = esc(evaluation.patientImpact || "Unknown");
      const confidence = esc(evaluation.confidence || "Unknown");
      rows.push(`<div><strong>Overall Risk:</strong> ${overall}</div>`);
      rows.push(`<div><strong>Patient Impact:</strong> ${patient}</div>`);
      rows.push(`<div><strong>Confidence:</strong> ${confidence}</div>`);
      if (evaluation.summary) {
        rows.push(`<div style="margin-top:8px;">${esc(evaluation.summary)}</div>`);
      }
      if (Array.isArray(evaluation.keyFindings) && evaluation.keyFindings.length) {
        const items = evaluation.keyFindings.map((item) => `<li>${esc(item)}</li>`).join("");
        rows.push(`<div class="mt-2"><strong>Key Findings</strong><ul>${items}</ul></div>`);
      }
      if (Array.isArray(evaluation.gaps) && evaluation.gaps.length) {
        const items = evaluation.gaps.map((gap) => {
          const title = esc(gap && gap.title ? gap.title : "");
          const severity = esc(gap && gap.severity || "Unknown");
          const description = esc(gap && gap.description || "");
          return `<li><strong>${title}</strong> (${severity}) - ${description}</li>`;
        }).join("");
        rows.push(`<div class="mt-2"><strong>Gaps</strong><ul>${items}</ul></div>`);
      }
      const statsInfo = deriveEvaluationStats(currentRiskEvaluation);
      if (currentRiskEvaluation && statsInfo && statsInfo.stats && statsInfo.source === "evaluation") {
        try {
          if (!currentRiskEvaluation.modelStats) {
            const clone = { ...statsInfo.stats };
            if (Array.isArray(statsInfo.pendingThreats)) {
              clone.pendingThreats = statsInfo.pendingThreats.map((item) => ({ ...item }));
            }
            currentRiskEvaluation.modelStats = clone;
          }
        } catch (_) {
        }
      }
      if (statsInfo && statsInfo.stats) {
        const stats = statsInfo.stats;
        const totalThreats = Number.isFinite(stats.totalThreats) ? stats.totalThreats : 0;
        const implementedCount = Number.isFinite(stats.implementedCount) ? stats.implementedCount : 0;
        const pendingCount = Number.isFinite(stats.pendingCount) ? stats.pendingCount : Math.max(totalThreats - implementedCount, 0);
        const pendingList = Array.isArray(statsInfo.pendingThreats) ? statsInfo.pendingThreats : [];
        let mitigationHtml = `<div class="mt-2"><strong>Mitigation Coverage:</strong> ${implementedCount} of ${totalThreats} threats were marked as implemented when this evaluation was generated.</div>`;
        if (pendingCount > 0) {
          const previewItems = pendingList.slice(0, 5).map((item) => {
            const label = item.name || item.id || "Threat";
            const details = [];
            if (item.severity) details.push(esc(item.severity));
            if (item.category) details.push(esc(item.category));
            const detailText = details.length ? ` <span class="text-muted">(${details.join(" \xB7 ")})</span>` : "";
            return `<li>${esc(label)}${detailText}</li>`;
          }).join("");
          const plural = pendingCount === 1 ? "" : "s";
          const moreNote = pendingCount > 5 ? " (showing first five)" : "";
          mitigationHtml += `<div class="small text-muted">Pending mitigation confirmation for ${pendingCount} threat${plural}${moreNote}:<ul class="mb-0">${previewItems}</ul></div>`;
        } else {
          mitigationHtml += '<div class="small text-muted">All documented threats were marked as mitigated at evaluation time.</div>';
        }
        const note = statsInfo.source === "model" ? '<div class="small text-muted">Mitigation counts based on the current project model.</div>' : '<div class="small text-muted">Mitigation counts captured with the stored evaluation.</div>';
        mitigationHtml += note;
        const toEntries = (map) => {
          if (!map || typeof map !== "object") return [];
          return Object.entries(map).map(([label, value]) => {
            const key = label != null ? String(label) : "";
            const numeric = typeof value === "number" && Number.isFinite(value) ? value : parseInt(value, 10);
            if (!key || !Number.isFinite(numeric)) return null;
            return [key, numeric];
          }).filter(Boolean).sort((a, b) => {
            if (b[1] !== a[1]) return b[1] - a[1];
            return a[0].localeCompare(b[0]);
          });
        };
        const formatAverage = (value) => {
          if (!Number.isFinite(value)) return "";
          return (Math.round(value * 100) / 100).toFixed(2);
        };
        const buildTable = (title, headerLabel, entries, options2 = {}) => {
          if (!entries.length) return "";
          const includeAverage = !!options2.includeAverage;
          const averageData = options2.averageData && typeof options2.averageData === "object" ? options2.averageData : null;
          const rows2 = entries.map(([label, count]) => {
            let averageCell = "";
            if (includeAverage) {
              const averageEntry = averageData && averageData[label] ? averageData[label] : null;
              let averageText = "\u2014";
              if (averageEntry && typeof averageEntry === "object") {
                const avgVal = typeof averageEntry.average === "number" && Number.isFinite(averageEntry.average) ? averageEntry.average : parseFloat(averageEntry.average);
                if (Number.isFinite(avgVal)) {
                  averageText = formatAverage(avgVal);
                }
              }
              averageCell = `<td class="text-end">${esc(averageText)}</td>`;
            }
            return `<tr><td>${esc(label)}</td><td class="text-end">${esc(String(count))}</td>${averageCell}</tr>`;
          }).join("");
          const headerCells = includeAverage ? `<tr><th>${esc(headerLabel)}</th><th class="text-end">Threats</th><th class="text-end">Avg CVSS</th></tr>` : `<tr><th>${esc(headerLabel)}</th><th class="text-end">Threats</th></tr>`;
          return `<div class="mt-3 mitigation-breakdown mitigation-breakdown--compact"><div class="small text-muted text-uppercase fw-semibold">${esc(title)}</div><table class="table table-sm table-borderless mb-0 mitigation-breakdown__table"><thead>${headerCells}</thead><tbody>${rows2}</tbody></table></div>`;
        };
        const categoryHtml = buildTable("By STRIDE Category", "Category", toEntries(stats.categoryTotals));
        if (categoryHtml) mitigationHtml += categoryHtml;
        const patientSeverityHtml = buildTable("Patient Impact Distribution", "Impact", toEntries(stats.patientSeverityTotals));
        if (patientSeverityHtml) mitigationHtml += patientSeverityHtml;
        const cvssBySeverity = stats.cvssAverages && stats.cvssAverages.bySeverity ? stats.cvssAverages.bySeverity : null;
        const cvssSeverityHtml = buildTable(
          "CVSS Severity Distribution",
          "Severity",
          toEntries(stats.cvssSeverityTotals),
          { includeAverage: true, averageData: cvssBySeverity }
        );
        if (cvssSeverityHtml) mitigationHtml += cvssSeverityHtml;
        if (!patientSeverityHtml && !cvssSeverityHtml) {
          const severityHtml = buildTable("Severity Distribution", "Severity", toEntries(stats.severityTotals));
          if (severityHtml) mitigationHtml += severityHtml;
        }
        if (stats.cvssAverages && stats.cvssAverages.overall) {
          const overall2 = stats.cvssAverages.overall;
          const avgValue = typeof overall2.average === "number" && Number.isFinite(overall2.average) ? overall2.average : parseFloat(overall2.average);
          const countValue = typeof overall2.count === "number" && Number.isFinite(overall2.count) ? overall2.count : parseInt(overall2.count, 10);
          if (Number.isFinite(avgValue)) {
            const formatted = formatAverage(avgValue);
            mitigationHtml += `<div class="small text-muted mt-2">Overall CVSS base score average: <strong>${esc(formatted)}</strong></div>`;
          }
        }
        rows.push(mitigationHtml);
      }
      if (riskEvalSummaryContent) {
        riskEvalSummaryContent.innerHTML = rows.join("");
      }
      riskEvalSummary.classList.remove("d-none");
    }
    const reviewerControls = /* @__PURE__ */ new Map();
    function coerceIterationCount(value) {
      if (Array.isArray(value)) return value.length;
      const numeric = Number.parseInt(value, 10);
      if (!Number.isFinite(numeric) || numeric < 0) return null;
      return numeric;
    }
    function formatReviewerProgressLabel(completed, total) {
      if (!Number.isFinite(total) || total <= 0) return null;
      const safeCompleted = Math.min(Math.max(Number.isFinite(completed) ? completed : 0, 0), total);
      const percent = Math.round(safeCompleted / total * 100);
      const iterationLabel = total === 1 ? "iteration" : "iterations";
      return `${percent}% complete \xB7 ${safeCompleted}/${total} ${iterationLabel}`;
    }
    function setReviewerProgress(name, completed, total) {
      const ctx = getReviewerContext(name);
      if (!ctx || !ctx.progress || !ctx.progressBar) return;
      const totalIterations = Number.isFinite(total) && total > 0 ? total : null;
      if (!totalIterations) {
        ctx.progress.classList.add("d-none");
        ctx.progress.removeAttribute("aria-valuemin");
        ctx.progress.removeAttribute("aria-valuenow");
        ctx.progress.removeAttribute("aria-valuemax");
        delete ctx.progress.dataset.completedIterations;
        delete ctx.progress.dataset.totalIterations;
        ctx.progressBar.style.width = "0%";
        ctx.progressBar.textContent = "";
        ctx.progressBar.removeAttribute("aria-label");
        return;
      }
      const safeCompleted = Math.min(Math.max(Number.isFinite(completed) ? completed : 0, 0), totalIterations);
      const percent = Math.round(safeCompleted / totalIterations * 100);
      ctx.progress.classList.remove("d-none");
      ctx.progress.setAttribute("aria-valuemin", "0");
      ctx.progress.setAttribute("aria-valuemax", String(totalIterations));
      ctx.progress.setAttribute("aria-valuenow", String(safeCompleted));
      ctx.progress.dataset.completedIterations = String(safeCompleted);
      ctx.progress.dataset.totalIterations = String(totalIterations);
      ctx.progressBar.style.width = `${percent}%`;
      ctx.progressBar.textContent = `${percent}% \xB7 ${safeCompleted}/${totalIterations}`;
      ctx.progressBar.setAttribute("aria-label", `${percent}% complete`);
    }
    function reviewerEscape(value) {
      const str = value == null ? "" : String(value);
      if (typeof window !== "undefined" && window.UI && typeof window.UI.escapeHtml === "function") {
        return window.UI.escapeHtml(str);
      }
      return str;
    }
    function normaliseReviewerText(value) {
      if (value === null || value === void 0) return "";
      if (typeof value === "string") return value.trim();
      if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
      if (typeof value === "boolean") return value ? "True" : "False";
      if (Array.isArray(value)) {
        return value.map((item) => normaliseReviewerText(item)).filter(Boolean).join(" \xB7 ");
      }
      if (typeof value === "object") {
        try {
          const values = Object.values(value).map((item) => normaliseReviewerText(item)).filter(Boolean);
          if (values.length) return values.join(" \xB7 ");
          return JSON.stringify(value);
        } catch (_) {
          return String(value);
        }
      }
      return String(value);
    }
    function renderReviewerList(label, source) {
      const values = Array.isArray(source) ? source.map((item) => normaliseReviewerText(item)).filter(Boolean) : [];
      if (!values.length) return "";
      const items = values.map((item) => `<li>${reviewerEscape(item)}</li>`).join("");
      return `<div class="mt-2"><strong>${reviewerEscape(label)}</strong><ul class="mb-0 ps-3">${items}</ul></div>`;
    }
    function buildReviewerIterationCard(entry, index) {
      if (!entry || typeof entry !== "object") return "";
      const iteration = Number.isFinite(entry.iteration) ? entry.iteration : index + 1;
      const header = `<div class="d-flex justify-content-between align-items-start flex-wrap gap-3"><div><h6 class="mb-1">Iteration ${reviewerEscape(iteration)}</h6><div class="small text-muted">Reviewer cycle</div></div></div>`;
      const sections = [];
      if (entry.review && typeof entry.review === "object") {
        ["summary", "strengths", "gaps", "questions", "modelSuggestions"].forEach((key) => {
          const value = entry.review[key];
          if (key === "summary") {
            const text = normaliseReviewerText(value);
            if (text) sections.push(`<p class="mb-1"><strong>${reviewerEscape("Review Summary")}:</strong> ${reviewerEscape(text)}</p>`);
            return;
          }
          const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
          const html = renderReviewerList(label, value);
          if (html) sections.push(html);
        });
      }
      if (entry.evaluation && typeof entry.evaluation === "object") {
        const tags = [];
        ["overallRisk", "patientImpact", "confidence"].forEach((key) => {
          const text = normaliseReviewerText(entry.evaluation[key]);
          if (text) {
            const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
            tags.push(`<span class="badge reviewer-badge">${reviewerEscape(label)}: ${reviewerEscape(text)}</span>`);
          }
        });
        if (tags.length) {
          sections.push(`<div class="d-flex flex-wrap gap-2 mb-2">${tags.join("")}</div>`);
        }
        ["summary", "changes", "keyFindings", "gaps", "modelSuggestions", "followUps"].forEach((key) => {
          const value = entry.evaluation[key];
          const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
          if (key === "summary") {
            const text = normaliseReviewerText(value);
            if (text) sections.push(`<p class="mb-1"><strong>${reviewerEscape(label)}:</strong> ${reviewerEscape(text)}</p>`);
            return;
          }
          const html = renderReviewerList(label, value);
          if (html) sections.push(html);
        });
      }
      const sparring = renderReviewerList("Sparring Notes", entry.sparringNotes);
      if (sparring) sections.push(`<div class="mt-2">${sparring}</div>`);
      const followUps = renderReviewerList("Follow-ups", entry.followUps);
      if (followUps) sections.push(`<div class="mt-2">${followUps}</div>`);
      const body = sections.length ? sections.join("") : '<p class="text-muted small mb-0">No reviewer notes captured for this iteration.</p>';
      return `<div class="reviewer-iteration-card rounded-3 p-3 mb-3">${header}${body}</div>`;
    }
    function buildReviewerFeedbackHtml(review) {
      if (!review) return "";
      if (typeof review === "string") {
        return `<p class="mb-0">${reviewerEscape(review)}</p>`;
      }
      if (typeof review !== "object") {
        return `<pre class="small reviewer-raw-response p-3 rounded-3">${reviewerEscape(String(review))}</pre>`;
      }
      const sections = [];
      const summary = normaliseReviewerText(review.summary || review.message || review.overview);
      if (summary) sections.push(`<p class="mb-2">${reviewerEscape(summary)}</p>`);
      const statusNote = normaliseReviewerText(review.statusNote || review.status);
      if (statusNote && statusNote !== summary) {
        sections.push(`<p class="mb-2 text-muted small">${reviewerEscape(statusNote)}</p>`);
      }
      if (Array.isArray(review.highlights) && review.highlights.length) {
        const html = renderReviewerList("Highlights", review.highlights);
        if (html) sections.push(html);
      }
      if (Array.isArray(review.iterations) && review.iterations.length) {
        const cards = review.iterations.map((entry, index) => buildReviewerIterationCard(entry, index)).filter(Boolean).join("");
        if (cards) sections.push(`<div class="mt-3">${cards}</div>`);
      }
      if (review.finalEvaluation && typeof review.finalEvaluation === "object") {
        const final = review.finalEvaluation;
        const details = [];
        ["overallRisk", "patientImpact", "confidence"].forEach((key) => {
          const text = normaliseReviewerText(final[key]);
          if (text) {
            const label = key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
            details.push(`<div><strong>${reviewerEscape(label)}:</strong> ${reviewerEscape(text)}</div>`);
          }
        });
        if (final.summary) {
          details.push(`<div class="mt-2">${reviewerEscape(normaliseReviewerText(final.summary))}</div>`);
        }
        ["keyFindings", "gaps", "modelSuggestions", "openQuestions"].forEach((key) => {
          const html = renderReviewerList(key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()), final[key]);
          if (html) details.push(html);
        });
        if (details.length) {
          sections.push(`<div class="mt-3"><h6 class="mb-2">Final Evaluation</h6>${details.join("")}</div>`);
        }
      }
      if (!sections.length) {
        try {
          return `<pre class="small reviewer-raw-response p-3 rounded-3">${reviewerEscape(JSON.stringify(review, null, 2))}</pre>`;
        } catch (_) {
          return `<pre class="small reviewer-raw-response p-3 rounded-3">${reviewerEscape(String(review))}</pre>`;
        }
      }
      return sections.join("");
    }
    function getReviewerContext(name) {
      if (!name) return null;
      return reviewerControls.get(name) || null;
    }
    function setReviewerStatus(name, message, tone = "info") {
      const ctx = getReviewerContext(name);
      if (!ctx || !ctx.status) return;
      const text = typeof message === "string" ? message.trim() : "";
      const toneClass = tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : tone === "danger" ? "text-danger" : "text-muted";
      ctx.status.className = `small ${toneClass}`;
      ctx.status.textContent = text;
      ctx.lastStatus = { message: text, tone };
    }
    function renderReviewerFeedback(name, review) {
      const ctx = getReviewerContext(name);
      if (!ctx || !ctx.feedback) return;
      if (!review) {
        ctx.feedback.innerHTML = "";
        ctx.feedback.classList.add("d-none");
        ctx.history = null;
        ctx.lastReview = null;
        ctx.requestedIterations = null;
        setReviewerProgress(name, null, null);
        return;
      }
      const html = buildReviewerFeedbackHtml(review);
      if (html) {
        ctx.feedback.innerHTML = html;
        ctx.feedback.classList.remove("d-none");
      } else {
        ctx.feedback.innerHTML = "";
        ctx.feedback.classList.add("d-none");
      }
      ctx.lastReview = review;
      const historyEntries = Array.isArray(review.history) ? review.history : Array.isArray(review.iterations) && review.iterations.every((entry) => entry && typeof entry === "object") ? review.iterations : Array.isArray(review.transcript) ? review.transcript : null;
      ctx.history = historyEntries;
      const requestedIterations = Number.isFinite(review.requestedIterations) ? review.requestedIterations : coerceIterationCount(review.totalIterations);
      if (Number.isFinite(requestedIterations)) {
        ctx.requestedIterations = requestedIterations;
      }
    }
    function clearReviewerFeedback(name) {
      const ctx = getReviewerContext(name);
      if (!ctx) return;
      renderReviewerFeedback(name, null);
      setReviewerStatus(name, "");
    }
    function normalizeReviewerSummary(summary) {
      if (!summary || typeof summary !== "object") return null;
      const copy = { ...summary };
      if (Array.isArray(copy.transcript) && !Array.isArray(copy.iterations)) {
        copy.iterations = copy.transcript;
      }
      if (!copy.history && Array.isArray(copy.iterations)) {
        copy.history = copy.iterations;
      }
      if (!copy.summary && typeof copy.message === "string") {
        copy.summary = copy.message;
      }
      let requestedCount = null;
      if (Array.isArray(copy.iterations)) {
        requestedCount = copy.iterations.length;
      } else {
        const numericIterations = coerceIterationCount(copy.iterations);
        if (numericIterations !== null) {
          requestedCount = numericIterations;
          copy.iterations = numericIterations;
        }
      }
      if (requestedCount !== null) {
        copy.requestedIterations = requestedCount;
      } else if (Number.isFinite(copy.requestedIterations)) {
        copy.requestedIterations = coerceIterationCount(copy.requestedIterations);
      }
      if (!Number.isFinite(copy.requestedIterations) && Number.isFinite(copy.totalIterations)) {
        copy.requestedIterations = coerceIterationCount(copy.totalIterations);
      }
      const completed = coerceIterationCount(copy.iterationsCompleted);
      if (Number.isFinite(completed)) {
        copy.iterationsCompleted = completed;
      } else if (Array.isArray(copy.history)) {
        copy.iterationsCompleted = copy.history.length;
      } else if (Array.isArray(copy.iterations)) {
        copy.iterationsCompleted = copy.iterations.length;
      }
      return copy;
    }
    function applyReviewerSummary(name, summary, options = {}) {
      const ctx = getReviewerContext(name);
      if (!ctx) return;
      if (!summary) {
        if (ctx.toggle && ctx.toggle.checked) {
          const emptyMessage = typeof options.emptyMessage === "string" ? options.emptyMessage : "Reviewer feedback is not available yet.";
          setReviewerStatus(name, emptyMessage, "info");
        } else {
          setReviewerStatus(name, "");
        }
        setReviewerProgress(name, null, null);
        renderReviewerFeedback(name, null);
        return;
      }
      const review = normalizeReviewerSummary(summary);
      if (!review) {
        setReviewerStatus(name, "");
        setReviewerProgress(name, null, null);
        renderReviewerFeedback(name, null);
        return;
      }
      const completedIterations = Number.isFinite(review.iterationsCompleted) ? review.iterationsCompleted : coerceIterationCount(review.history);
      let requestedIterations = Number.isFinite(review.requestedIterations) ? review.requestedIterations : coerceIterationCount(review.totalIterations);
      if (!Number.isFinite(requestedIterations) && Number.isFinite(ctx.requestedIterations)) {
        requestedIterations = ctx.requestedIterations;
      }
      if (Number.isFinite(requestedIterations)) {
        ctx.requestedIterations = requestedIterations;
      }
      const progressLabel = formatReviewerProgressLabel(completedIterations, requestedIterations);
      setReviewerProgress(name, completedIterations, requestedIterations);
      if (review.error) {
        const errorMessage = typeof options.errorMessage === "string" ? options.errorMessage : `Reviewer error: ${review.error}`;
        setReviewerStatus(name, progressLabel ? `${errorMessage} (${progressLabel})` : errorMessage, "danger");
      } else {
        const iterations = Array.isArray(review.iterations) ? review.iterations : [];
        const successMessage = typeof options.successMessage === "string" ? options.successMessage : "Reviewer improvements are ready below.";
        const emptyMessage = typeof options.emptyMessage === "string" ? options.emptyMessage : "Reviewer completed without additional notes.";
        const tone = iterations.length ? "success" : "info";
        const baseMessage = iterations.length ? successMessage : emptyMessage;
        setReviewerStatus(name, progressLabel ? `${baseMessage} (${progressLabel})` : baseMessage, tone);
      }
      renderReviewerFeedback(name, review);
    }
    function prepareReviewerPayload(name, options = {}) {
      const ctx = getReviewerContext(name);
      if (!ctx) return null;
      const review = getReviewerRequestPayload(name);
      if (review && review.enabled) {
        const pendingMessage = typeof options.pendingMessage === "string" ? options.pendingMessage : "Requesting reviewer improvements...";
        const tone = typeof options.pendingTone === "string" ? options.pendingTone : "info";
        ctx.requestedIterations = Number.isFinite(review.iterations) ? review.iterations : null;
        setReviewerProgress(name, 0, ctx.requestedIterations);
        const progressLabel = formatReviewerProgressLabel(0, ctx.requestedIterations);
        setReviewerStatus(name, progressLabel ? `${pendingMessage} (${progressLabel})` : pendingMessage, tone);
      } else {
        clearReviewerFeedback(name);
      }
      return review || null;
    }
    function getReviewerRequestPayload(name) {
      const ctx = getReviewerContext(name);
      if (!ctx || !ctx.toggle || !ctx.toggle.checked) {
        if (ctx) {
          ctx.requestedIterations = null;
          setReviewerProgress(name, null, null);
        }
        return { enabled: false };
      }
      const input = ctx.iterations;
      let iterations = 2;
      if (input) {
        const value = parseInt(input.value, 10);
        if (Number.isFinite(value)) iterations = value;
        if (iterations < 1) iterations = 1;
        if (iterations > 5) iterations = 5;
        input.value = String(iterations);
      }
      const payload = {
        enabled: true,
        iterations,
        history: ctx.history || null
      };
      ctx.requestedIterations = iterations;
      return payload;
    }
    function syncReviewerContainerTheme(container, enabled) {
      if (!container) return;
      container.classList.toggle("reviewer-enabled", !!enabled);
    }
    function setupReviewerControls(containers) {
      if (!containers || typeof containers[Symbol.iterator] !== "function") return;
      Array.from(containers).forEach((container) => {
        const context = container.getAttribute("data-review-context");
        if (!context || reviewerControls.has(context)) return;
        const toggle = container.querySelector("[data-review-toggle]");
        const iterations = container.querySelector("[data-review-iterations]");
        const status = container.querySelector("[data-review-status]");
        const feedback = container.querySelector("[data-review-feedback]");
        const progress = container.querySelector("[data-review-progress]");
        const progressBar = container.querySelector("[data-review-progress-bar]");
        reviewerControls.set(context, {
          container,
          toggle,
          iterations,
          status,
          feedback,
          progress,
          progressBar,
          history: null,
          lastReview: null,
          lastStatus: null,
          requestedIterations: null
        });
        if (iterations) iterations.disabled = !(toggle && toggle.checked);
        syncReviewerContainerTheme(container, toggle ? toggle.checked : false);
        if (toggle) {
          toggle.addEventListener("change", () => {
            if (iterations) iterations.disabled = !toggle.checked;
            syncReviewerContainerTheme(container, toggle.checked);
            if (!toggle.checked) {
              clearReviewerFeedback(context);
              setReviewerProgress(context, null, null);
            } else {
              setReviewerStatus(context, "Reviewer loop will be requested on the next run.", "info");
            }
          });
        }
      });
    }
    setupReviewerControls(reviewerControlContainers);
    const reviewerApi = {
      getPayload: getReviewerRequestPayload,
      preparePayload: prepareReviewerPayload,
      applySummary: applyReviewerSummary,
      renderFeedback: renderReviewerFeedback,
      clearFeedback: clearReviewerFeedback,
      setStatus: setReviewerStatus
    };
    try {
      if (typeof window !== "undefined") {
        window.__reviewer = reviewerApi;
      }
    } catch (_) {
    }
    function updateRiskActionButtons() {
      const hasEvaluation = !!currentRiskEvaluation;
      const hasProject = typeof currentRiskProject === "string" && currentRiskProject.trim() !== "";
      const canSave = hasEvaluation && hasProject && riskEvaluationDirty;
      if (riskEvalSaveBtn) {
        riskEvalSaveBtn.classList.toggle("d-none", !canSave);
        riskEvalSaveBtn.disabled = !canSave;
      }
      const canOpen = hasEvaluation && hasProject && !riskEvaluationDirty && (!!currentRiskReportUrl || !!currentRiskReportId);
      if (riskEvalOpenReportBtn) {
        riskEvalOpenReportBtn.classList.toggle("d-none", !canOpen);
        riskEvalOpenReportBtn.disabled = !canOpen;
        if (canOpen && currentRiskReportUrl) {
          riskEvalOpenReportBtn.dataset.url = currentRiskReportUrl;
        } else {
          delete riskEvalOpenReportBtn.dataset.url;
        }
      }
    }
    function setCompareStatus(message, tone, options = {}) {
      const opts = { ...options };
      if (tone === "success") {
        if (typeof opts.celebrate === "undefined") {
          opts.celebrate = true;
        }
        if (typeof opts.suppressToast === "undefined") {
          opts.suppressToast = true;
        }
      }
      displayStatusForContext("compare", "Model Comparison", message, tone, opts);
    }
    function renderComparisonReport(report, baseProject, targetProject, options = {}) {
      currentComparisonReport = report || null;
      const previousTargetProject = currentComparisonTarget;
      if (typeof baseProject === "string" && baseProject) currentComparisonProject = baseProject;
      if (typeof targetProject === "string") currentComparisonTarget = targetProject;
      const hasProvidedVersion = options && Object.prototype.hasOwnProperty.call(options, "targetVersion");
      if (hasProvidedVersion) {
        currentComparisonTargetVersion = normaliseComparisonVersion(options.targetVersion);
      } else if (previousTargetProject !== currentComparisonTarget) {
        currentComparisonTargetVersion = null;
      }
      const persisted = Object.prototype.hasOwnProperty.call(options || {}, "persisted") ? !!options.persisted : true;
      const providedUrl = options && options.reportUrl ? String(options.reportUrl) : "";
      if (!report) {
        comparisonReportDirty = false;
        currentComparisonReportUrl = "";
        updateComparisonActionButtons();
        updateUnloadProtection();
        if (!compareSummary) return;
        compareSummary.classList.add("d-none");
        if (compareSummaryContent) compareSummaryContent.innerHTML = "";
        return;
      }
      comparisonReportDirty = !persisted;
      currentComparisonReportUrl = persisted ? providedUrl : "";
      updateComparisonActionButtons();
      updateUnloadProtection();
      if (!compareSummary) return;
      const esc = (val) => {
        if (window.UI && typeof window.UI.escapeHtml === "function") {
          return window.UI.escapeHtml(val);
        }
        if (val == null) return "";
        return String(val);
      };
      const rows = [];
      if (currentComparisonProject || currentComparisonTarget) {
        const parts = [];
        if (currentComparisonProject) parts.push(`Base: ${esc(currentComparisonProject)}`);
        if (currentComparisonTarget) {
          const versionLabel = currentComparisonTargetVersion != null ? ` (v${esc(currentComparisonTargetVersion)})` : "";
          parts.push(`Target: ${esc(currentComparisonTarget)}${versionLabel}`);
        }
        if (parts.length) {
          rows.push(`<div><strong>Scope:</strong> ${parts.join(" | ")}</div>`);
        }
      }
      if (report.summary) {
        rows.push(`<div class="mt-2"><strong>Summary:</strong> ${esc(report.summary)}</div>`);
      }
      if (report.betterModel) {
        const rationale = report.betterModelRationale ? ` <span class="text-muted">${esc(report.betterModelRationale)}</span>` : "";
        rows.push(`<div class="mt-2"><strong>Better Model:</strong> ${esc(report.betterModel)}${rationale}</div>`);
      }
      if (Array.isArray(report.differences) && report.differences.length) {
        const items = report.differences.map((diff) => {
          const title = diff.area ? `<strong>${esc(diff.area)}</strong>` : "<strong>Difference</strong>";
          const impact = diff.impact ? `<div class="text-muted">Impact: ${esc(diff.impact)}</div>` : "";
          const notes = diff.notes ? `<div>${esc(diff.notes)}</div>` : "";
          const base = diff.base ? `<div class="text-muted">Base: ${esc(diff.base)}</div>` : "";
          const target = diff.target ? `<div class="text-muted">Target: ${esc(diff.target)}</div>` : "";
          return `<li>${title}${impact}${notes}${base}${target}</li>`;
        }).join("");
        rows.push(`<div class="mt-3"><strong>Key Differences</strong><ul class="mb-0">${items}</ul></div>`);
      }
      if (report.riskAssessment && typeof report.riskAssessment === "object") {
        const riskAssessment = report.riskAssessment;
        const listMarkup = (items, emptyLabel) => {
          if (Array.isArray(items) && items.length) {
            return `<ul class="mb-0">${items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;
          }
          return `<div class="text-muted">${emptyLabel}</div>`;
        };
        const renderBlock = (label, data) => {
          const riskLevel = data && data.risk ? esc(data.risk) : "Unknown";
          const strengths = listMarkup(data && data.strengths, "No strengths listed.");
          const weaknesses = listMarkup(data && data.weaknesses, "No weaknesses listed.");
          return `<div class="col-md-6"><div class="fw-bold">${label} (${riskLevel})</div><div class="mt-1">${strengths}</div><div class="mt-2">${weaknesses}</div></div>`;
        };
        const baseBlock = renderBlock("Base", riskAssessment && riskAssessment.base || {});
        const targetBlock = renderBlock("Target", riskAssessment && riskAssessment.target || {});
        rows.push(`<div class="mt-3"><strong>Risk Assessment</strong><div class="row small g-3">${baseBlock}${targetBlock}</div></div>`);
      }
      if (Array.isArray(report.recommendations) && report.recommendations.length) {
        const items = report.recommendations.map((rec) => {
          const title = rec.title ? `<strong>${esc(rec.title)}</strong>` : "<strong>Recommendation</strong>";
          const priority = rec.priority ? `<div class="text-muted">Priority: ${esc(rec.priority)}</div>` : "";
          const description = rec.description ? `<div>${esc(rec.description)}</div>` : "";
          return `<li>${title}${priority}${description}</li>`;
        }).join("");
        rows.push(`<div class="mt-3"><strong>Recommendations</strong><ul class="mb-0">${items}</ul></div>`);
      }
      if (report.confidence) {
        rows.push(`<div class="mt-3"><strong>Confidence:</strong> ${esc(report.confidence)}</div>`);
      }
      if (compareSummaryContent) {
        compareSummaryContent.innerHTML = rows.join("");
      }
      compareSummary.classList.remove("d-none");
    }
    function updateComparisonActionButtons() {
      const hasReport = !!currentComparisonReport;
      const hasProject = typeof currentComparisonProject === "string" && currentComparisonProject.trim() !== "";
      const canSave = hasReport && hasProject && (comparisonReportDirty || !currentComparisonReportUrl);
      if (compareSaveReportBtn) {
        compareSaveReportBtn.classList.toggle("d-none", !canSave);
        compareSaveReportBtn.disabled = !canSave;
      }
      const canOpen = hasReport && !!currentComparisonReportUrl && !comparisonReportDirty;
      if (compareOpenReportBtn) {
        compareOpenReportBtn.classList.toggle("d-none", !canOpen);
        compareOpenReportBtn.disabled = !canOpen;
        if (canOpen) {
          compareOpenReportBtn.dataset.url = currentComparisonReportUrl;
        } else {
          delete compareOpenReportBtn.dataset.url;
        }
      }
    }
    function normaliseComparisonVersion(value) {
      if (value === null || value === void 0) return null;
      if (typeof value === "number" && Number.isFinite(value)) return value;
      const parsed = Number.parseInt(String(value), 10);
      return Number.isFinite(parsed) ? parsed : null;
    }
    function getTargetVersionForProject(projectName) {
      if (!compareTargetVersionSelect) return null;
      const trimmedProject = (projectName || "").trim();
      if (!trimmedProject) return null;
      const loadedProject = compareTargetVersionSelect.dataset ? compareTargetVersionSelect.dataset.project || "" : "";
      if (!loadedProject || loadedProject !== trimmedProject) return null;
      return normaliseComparisonVersion(compareTargetVersionSelect.value);
    }
    async function ensureCompareTargetVersionSelection(projectName, version) {
      if (typeof window === "undefined" || !window.__compareTargetVersion) return;
      const trimmedProject = (projectName || "").trim();
      if (!trimmedProject) {
        try {
          window.__compareTargetVersion.reset();
        } catch (_) {
        }
        return;
      }
      const targetVersion = normaliseComparisonVersion(version);
      try {
        await window.__compareTargetVersion.update(trimmedProject, { selectedVersion: targetVersion });
        if (compareTargetVersionSelect) {
          const expectedValue = targetVersion !== null ? String(targetVersion) : "";
          if (compareTargetVersionSelect.value !== expectedValue) {
            compareTargetVersionSelect.value = expectedValue;
          }
        }
        if (compareTargetProjectSelect && trimmedProject === (compareTargetProjectSelect.value || "")) {
          currentComparisonTargetVersion = targetVersion;
        }
      } catch (err) {
        console.warn("Failed to synchronise target version selector", err);
      }
    }
    async function loadComparisonTargetModel(name, version) {
      const projectName = (name || "").trim();
      if (!projectName) return null;
      const versionValue = normaliseComparisonVersion(version);
      const cacheKey = `${projectName}::${versionValue !== null ? versionValue : "latest"}`;
      if (comparisonTargetCache.has(cacheKey)) {
        return comparisonTargetCache.get(cacheKey);
      }
      let url = `/project_model/${encodeURIComponent(projectName)}`;
      if (versionValue !== null) {
        url += `?version=${encodeURIComponent(versionValue)}`;
      }
      const res = await fetch(url);
      let data = null;
      try {
        data = await res.json();
      } catch (_) {
      }
      if (!res.ok) {
        const msg = data && data.error ? data.error : `Failed to load project model (${res.status})`;
        throw new Error(msg);
      }
      if (!data || typeof data.model !== "object") {
        throw new Error("Project model response malformed.");
      }
      comparisonTargetCache.set(cacheKey, data.model);
      return data.model;
    }
    if (compareTargetProjectSelect) {
      compareTargetProjectSelect.addEventListener("change", () => {
        const selectedProject = compareTargetProjectSelect.value || "";
        const loadedProject = compareTargetVersionSelect && compareTargetVersionSelect.dataset ? compareTargetVersionSelect.dataset.project || "" : "";
        if (!loadedProject || loadedProject !== selectedProject) {
          currentComparisonTargetVersion = null;
        }
      });
    }
    if (compareTargetVersionSelect) {
      compareTargetVersionSelect.addEventListener("change", () => {
        const associatedProject = compareTargetVersionSelect.dataset ? compareTargetVersionSelect.dataset.project || "" : "";
        if (compareTargetProjectSelect && associatedProject) {
          const currentProjectSelection = compareTargetProjectSelect.value || "";
          if (associatedProject !== currentProjectSelection) {
            return;
          }
        }
        currentComparisonTargetVersion = normaliseComparisonVersion(compareTargetVersionSelect.value);
      });
    }
    async function loadStoredRiskEvaluation({ reportId } = {}) {
      const project = getCurrentProjectName();
      if (!project) {
        renderRiskEvaluation(null, "", { persisted: true });
        setRiskStatus("Save the project to persist risk evaluations.", "info");
        return;
      }
      try {
        let url = `/risk_evaluation/${encodeURIComponent(project)}`;
        if (reportId) {
          url += `?reportId=${encodeURIComponent(reportId)}`;
        }
        const res = await fetch(url);
        if (res.status === 404) {
          updateRiskReportOptions([], "");
          currentRiskReportId = "";
          currentRiskReportUrl = "";
          renderRiskEvaluation(null, project, { persisted: true });
          setRiskStatus("No stored evaluation yet. Run the assessment to generate one.", "info");
          return;
        }
        if (!res.ok) {
          throw new Error(`Failed to load risk evaluation (${res.status})`);
        }
        const data = await res.json();
        const evaluation = data && data.evaluation ? data.evaluation : null;
        const meta = Array.isArray(data && data.availableReports) ? data.availableReports : null;
        const activeId = data && data.reportId ? data.reportId : evaluation && evaluation.reportId ? evaluation.reportId : reportId || "";
        if (evaluation) {
          renderRiskEvaluation(evaluation, project, { persisted: true, reportId: activeId, reportUrl: data && data.reportUrl ? data.reportUrl : "", availableReports: meta });
          setRiskStatus("", "info");
        } else {
          renderRiskEvaluation(null, project, { persisted: true, reportId: activeId, reportUrl: data && data.reportUrl ? data.reportUrl : "", availableReports: meta });
          setRiskStatus("Stored evaluation is empty.", "warning");
        }
        applyReviewerSummary("risk", data && data.review, {
          successMessage: "Reviewer insights for this stored risk evaluation are ready below.",
          emptyMessage: "No reviewer feedback was captured for this risk evaluation."
        });
      } catch (error) {
        renderRiskEvaluation(null, project, { persisted: true });
        setRiskStatus(error && error.message ? error.message : "Failed to load risk evaluation.", "danger");
        applyReviewerSummary("risk", null, {
          emptyMessage: "Reviewer feedback is not available for this evaluation."
        });
      }
    }
    async function runRiskEvaluation() {
      if (!riskEvalGenerateBtn) return;
      const project = getCurrentProjectName();
      if (!project) {
        setRiskStatus("Open or save the project before running a risk evaluation.", "warning");
        return;
      }
      const model = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
      if (!model) {
        setRiskStatus("Threat model not loaded. Generate or load a model first.", "warning");
        return;
      }
      const controller = new AbortController();
      riskEvalAbortController = controller;
      setWorkflowStage("risk", "idle");
      let reviewRequest = null;
      try {
        riskEvalGenerateBtn.disabled = true;
        if (riskEvalCancelBtn) {
          riskEvalCancelBtn.classList.remove("d-none");
          riskEvalCancelBtn.disabled = false;
        }
        setRiskStatus("Running risk evaluation...", "info");
        if (riskEvalSummary) riskEvalSummary.classList.add("d-none");
        if (window.showGlobalProgress) {
          window.showGlobalProgress({ context: "risk", title: "Risk Evaluation", message: "Running risk evaluation..." });
        }
        let reportName = getRiskReportNameInputValue();
        if (!reportName) {
          const stamp = (/* @__PURE__ */ new Date()).toISOString().replace("T", " ").slice(0, 16);
          reportName = `Risk Evaluation ${stamp}`;
          if (riskEvalReportNameInput) riskEvalReportNameInput.value = reportName;
        }
        currentRiskReportName = reportName;
        currentRiskReportId = "";
        currentRiskReportUrl = "";
        reviewRequest = prepareReviewerPayload("risk", {
          pendingMessage: "Reviewer will evaluate this risk report after generation completes."
        });
        const payload = { project, model, reportName };
        if (reviewRequest) {
          payload.review = reviewRequest;
        }
        const res = await fetch("/generate_risk_evaluation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data && data.error ? data.error : "Failed to generate evaluation");
        }
        const evaluation = data && data.evaluation ? data.evaluation : null;
        if (evaluation) {
          const meta = Array.isArray(data && data.availableReports) ? data.availableReports : null;
          const activeId = data && data.reportId ? data.reportId : evaluation && evaluation.reportId ? evaluation.reportId : "";
          const reportUrl = data && data.reportUrl ? data.reportUrl : "";
          renderRiskEvaluation(evaluation, project, { persisted: true, reportId: activeId, reportUrl, availableReports: meta, reportName });
          setRiskStatus("Risk evaluation ready. Review the summary below.", "success", {
            autoHide: true,
            toastMessage: "Risk evaluation ready.",
            celebrate: true
          });
          setWorkflowStage("risk", "copy");
        } else {
          setRiskStatus("Risk evaluation completed but returned no data.", "warning");
          setWorkflowStage("risk", "start");
        }
        applyReviewerSummary("risk", data.review, {
          successMessage: "Reviewer insights for this risk evaluation are ready below.",
          emptyMessage: "Reviewer completed without additional risk evaluation notes."
        });
      } catch (err) {
        if (err && err.name === "AbortError") {
          setRiskStatus("Risk evaluation cancelled.", "warning");
        } else {
          setRiskStatus(err && err.message ? err.message : "Failed to generate risk evaluation.", "danger");
        }
        if (reviewRequest && reviewRequest.enabled) {
          const tone = err && err.name === "AbortError" ? "warning" : "danger";
          const message = tone === "warning" ? "Reviewer request cancelled." : "Reviewer improvements unavailable due to an error.";
          setReviewerStatus("risk", message, tone);
        }
        setWorkflowStage("risk", "start");
      } finally {
        riskEvalAbortController = null;
        riskEvalGenerateBtn.disabled = false;
        if (riskEvalCancelBtn) {
          riskEvalCancelBtn.classList.add("d-none");
          riskEvalCancelBtn.disabled = true;
        }
      }
    }
    async function persistRiskEvaluation() {
      const evaluation = currentRiskEvaluation;
      if (!evaluation) {
        setRiskStatus("No risk evaluation available to save.", "info");
        return;
      }
      const project = currentRiskProject || getCurrentProjectName();
      if (!project) {
        setRiskStatus("Open or save the project before saving risk evaluations.", "warning");
        return;
      }
      const reportName = getRiskReportNameInputValue();
      if (!reportName) {
        setRiskStatus("Enter a report name before saving the evaluation.", "warning");
        return;
      }
      currentRiskReportName = reportName;
      try {
        if (typeof evaluation === "object") evaluation.reportName = reportName;
      } catch (_) {
      }
      try {
        if (riskEvalSaveBtn) riskEvalSaveBtn.disabled = true;
        setRiskStatus("Saving risk evaluation...", "info");
        const res = await fetch(`/risk_evaluation/${encodeURIComponent(project)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ evaluation, reportName, reportId: currentRiskReportId || evaluation.reportId || null })
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data && data.error ? data.error : "Failed to save risk evaluation.");
        }
        const savedEval = data && data.evaluation ? data.evaluation : evaluation;
        const meta = Array.isArray(data && data.availableReports) ? data.availableReports : null;
        const activeId = data && data.reportId ? data.reportId : savedEval && savedEval.reportId ? savedEval.reportId : currentRiskReportId;
        const reportUrl = data && data.reportUrl ? data.reportUrl : "";
        renderRiskEvaluation(savedEval, project, { persisted: true, reportId: activeId, reportUrl, availableReports: meta, reportName });
        setRiskStatus("Risk evaluation saved to the project.", "success", {
          autoHide: true,
          toastMessage: "Risk evaluation saved.",
          celebrate: true
        });
      } catch (err) {
        setRiskStatus(err && err.message ? err.message : "Failed to save risk evaluation.", "danger");
      } finally {
        if (riskEvalSaveBtn) riskEvalSaveBtn.disabled = false;
      }
    }
    async function runComparison({ overwrite = false } = {}) {
      if (!compareGenerateBtn) return;
      const baseModelFull = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
      if (!baseModelFull) {
        setCompareStatus("Threat model not available. Generate or load the model first.", "warning");
        setWorkflowStage("compare", "start");
        return;
      }
      const baseProject = getCurrentProjectName();
      if (!baseProject) {
        setCompareStatus("Save the project before running a comparison.", "warning");
        setWorkflowStage("compare", "start");
        return;
      }
      const targetProject = compareTargetProjectSelect && compareTargetProjectSelect.value;
      if (!targetProject) {
        setCompareStatus("Select a target project to compare against.", "warning");
        setWorkflowStage("compare", "start");
        return;
      }
      const targetVersion = getTargetVersionForProject(targetProject);
      if (targetProject === baseProject && targetVersion === null) {
        setCompareStatus("Select a revision of the current project to compare against.", "warning");
        setWorkflowStage("compare", "start");
        return;
      }
      let targetModel;
      try {
        targetModel = await loadComparisonTargetModel(targetProject, targetVersion);
      } catch (err) {
        setCompareStatus(err && err.message ? err.message : "Failed to load target project model.", "danger");
        setWorkflowStage("compare", "start");
        return;
      }
      const controller = new AbortController();
      compareAbortController = controller;
      compareGenerateBtn.disabled = true;
      if (compareCancelBtn) {
        compareCancelBtn.classList.remove("d-none");
        compareCancelBtn.disabled = false;
      }
      setWorkflowStage("compare", "idle");
      setCompareStatus("Running comparison...", "info");
      if (window.showGlobalProgress) {
        window.showGlobalProgress({ context: "compare", title: "Model Comparison", message: "Running comparison..." });
      }
      const baseSanitized = sanitizeModelForGuided(baseModelFull);
      const targetSanitized = sanitizeModelForGuided(targetModel);
      const reportName = compareReportNameInput && typeof compareReportNameInput.value === "string" ? compareReportNameInput.value.trim() : "";
      const payload = {
        baseModel: baseSanitized,
        targetModel: targetSanitized,
        baseProject,
        targetProject,
        reportName,
        overwrite
      };
      if (targetVersion !== null) {
        payload.targetVersion = targetVersion;
      }
      let reviewRequest = null;
      reviewRequest = prepareReviewerPayload("compare", {
        pendingMessage: "Reviewer will evaluate this comparison after generation completes."
      });
      if (reviewRequest) {
        payload.review = reviewRequest;
      }
      try {
        const res = await fetch("/generate_comparison", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        const data = await res.json();
        if (res.status === 409 && !overwrite) {
          const shouldOverwrite = window.confirm("A comparison report with this name already exists. Overwrite it?");
          if (shouldOverwrite) {
            compareAbortController = null;
            compareGenerateBtn.disabled = false;
            if (compareCancelBtn) {
              compareCancelBtn.classList.add("d-none");
              compareCancelBtn.disabled = true;
            }
            setCompareStatus("Overwriting existing report\u2026", "info");
            return runComparison({ overwrite: true });
          }
          setCompareStatus("Existing comparison report was not overwritten.", "warning");
          setWorkflowStage("compare", "start");
          if (reviewRequest && reviewRequest.enabled) {
            setReviewerStatus("compare", "Reviewer request cancelled.", "warning");
          }
          return;
        }
        if (!res.ok) {
          throw new Error(data && data.error ? data.error : "Failed to generate comparison");
        }
        const reportLink = data.viewUrl || data.reportUrl || "";
        const responseTargetVersion = Object.prototype.hasOwnProperty.call(data, "targetVersion") ? normaliseComparisonVersion(data.targetVersion) : targetVersion;
        renderComparisonReport(data.report, baseProject, targetProject, {
          persisted: !!data.saved,
          reportUrl: reportLink,
          targetVersion: responseTargetVersion
        });
        const warningMessage = typeof data.warning === "string" ? data.warning : "";
        if (warningMessage) {
          setCompareStatus(warningMessage, "warning");
          setWorkflowStage("compare", "start");
        } else {
          setCompareStatus("Comparison ready. Review the summary below.", "success", {
            autoHide: true,
            toastMessage: "Comparison ready.",
            celebrate: true
          });
          setWorkflowStage("compare", "copy");
        }
        currentComparisonProject = baseProject;
        currentComparisonTarget = targetProject;
        currentComparisonTargetVersion = responseTargetVersion;
        if (targetProject === baseProject) {
          try {
            await ensureCompareTargetVersionSelection(targetProject, responseTargetVersion);
          } catch (_) {
          }
        }
        if (data.saved && baseProject) {
          refreshComparisonReportsList(baseProject);
        }
        applyReviewerSummary("compare", data.review, {
          successMessage: "Reviewer insights for this comparison are ready below.",
          emptyMessage: "Reviewer completed without additional comparison notes."
        });
      } catch (err) {
        if (err && err.name === "AbortError") {
          setCompareStatus("Comparison cancelled.", "warning");
        } else {
          setCompareStatus(err && err.message ? err.message : "Failed to generate comparison.", "danger");
        }
        if (reviewRequest && reviewRequest.enabled) {
          const tone = err && err.name === "AbortError" ? "warning" : "danger";
          const message = tone === "warning" ? "Reviewer request cancelled." : "Reviewer improvements unavailable due to an error.";
          setReviewerStatus("compare", message, tone);
        }
        setWorkflowStage("compare", "start");
      } finally {
        compareAbortController = null;
        compareGenerateBtn.disabled = false;
        if (compareCancelBtn) {
          compareCancelBtn.classList.add("d-none");
          compareCancelBtn.disabled = true;
        }
      }
    }
    async function persistComparisonReport() {
      const report = currentComparisonReport;
      if (!report) {
        setCompareStatus("No comparison report available to save.", "info");
        return;
      }
      const project = (currentComparisonProject || getCurrentProjectName() || "").trim();
      if (!project) {
        setCompareStatus("Open or save the project before saving comparison reports.", "warning");
        return;
      }
      let reportName = "";
      if (compareReportNameInput && typeof compareReportNameInput.value === "string") {
        reportName = compareReportNameInput.value.trim();
      }
      if (!reportName) {
        const fallback = currentComparisonTarget || "comparison";
        reportName = fallback;
        if (compareReportNameInput) compareReportNameInput.value = fallback;
      }
      const payload = {
        report,
        reportName,
        targetProject: currentComparisonTarget || null,
        targetVersion: currentComparisonTargetVersion != null ? currentComparisonTargetVersion : null
      };
      try {
        if (compareSaveReportBtn) compareSaveReportBtn.disabled = true;
        setCompareStatus("Saving comparison report...", "info");
        const res = await fetch(`/comparison_reports/${encodeURIComponent(project)}/${encodeURIComponent(reportName)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data && data.error ? data.error : "Failed to save comparison report.");
        }
        const savedReport = data && data.report ? data.report : report;
        const targetProject = data && data.targetProject ? data.targetProject : currentComparisonTarget;
        const targetVersion = Object.prototype.hasOwnProperty.call(data || {}, "targetVersion") ? normaliseComparisonVersion(data.targetVersion) : currentComparisonTargetVersion;
        const link = data && (data.viewUrl || data.reportUrl) || "";
        renderComparisonReport(savedReport, project, targetProject, { persisted: true, reportUrl: link, targetVersion });
        if (compareReportNameInput) {
          if (data && data.reportName) compareReportNameInput.value = data.reportName;
        }
        currentComparisonTargetVersion = targetVersion;
        if (targetProject === project) {
          try {
            await ensureCompareTargetVersionSelection(targetProject, targetVersion);
          } catch (_) {
          }
        }
        setCompareStatus("Comparison report saved to the project.", "success", {
          autoHide: true,
          toastMessage: "Comparison report saved.",
          celebrate: true
        });
        refreshComparisonReportsList(project);
      } catch (err) {
        setCompareStatus(err && err.message ? err.message : "Failed to save comparison report.", "danger");
      } finally {
        if (compareSaveReportBtn) compareSaveReportBtn.disabled = false;
      }
    }
    async function refreshComparisonReportsList(projectName) {
      if (!compareSavedReportsSelect) return;
      const project = (projectName || currentComparisonProject || getCurrentProjectName() || "").trim();
      if (!project) {
        compareSavedReportsSelect.innerHTML = '<option value="">None</option>';
        if (compareLoadReportBtn) {
          compareLoadReportBtn.classList.add("d-none");
          compareLoadReportBtn.disabled = true;
        }
        return;
      }
      try {
        const res = await fetch(`/comparison_reports/${encodeURIComponent(project)}`);
        if (!res.ok) {
          throw new Error(`Failed to load comparison reports (${res.status})`);
        }
        const data = await res.json();
        const reports = Array.isArray(data && data.reports) ? data.reports : [];
        const previous = compareSavedReportsSelect.value;
        compareSavedReportsSelect.innerHTML = '<option value="">None</option>';
        reports.forEach((item) => {
          if (!item) return;
          const option = document.createElement("option");
          const url = item.url || "";
          let safeName = "";
          if (url) {
            const parts = String(url).split("/");
            safeName = decodeURIComponent(parts[parts.length - 1] || "");
          }
          option.value = safeName || item.name || "";
          const versionLabel = Object.prototype.hasOwnProperty.call(item, "targetVersion") ? item.targetVersion : null;
          const versionSuffix = versionLabel !== null && versionLabel !== void 0 && String(versionLabel).trim() !== "" ? ` (v${versionLabel})` : "";
          option.textContent = (item.name || safeName || "Report") + versionSuffix;
          option.dataset.url = url;
          option.dataset.viewUrl = item.viewUrl || "";
          option.dataset.targetProject = item.targetProject || "";
          if (versionSuffix) {
            option.dataset.targetVersion = String(versionLabel);
          }
          compareSavedReportsSelect.appendChild(option);
        });
        if (previous && Array.from(compareSavedReportsSelect.options).some((opt) => opt.value === previous)) {
          compareSavedReportsSelect.value = previous;
        }
        if (compareLoadReportBtn) {
          const hasReports = reports.length > 0;
          compareLoadReportBtn.classList.toggle("d-none", !hasReports);
          compareLoadReportBtn.disabled = !hasReports;
        }
      } catch (err) {
        console.warn("Failed to load comparison reports", err);
        compareSavedReportsSelect.innerHTML = '<option value="">None</option>';
        if (compareLoadReportBtn) {
          compareLoadReportBtn.classList.add("d-none");
          compareLoadReportBtn.disabled = true;
        }
      }
    }
    function setGuidedEnabled(on) {
      try {
        document.body.classList.toggle("guided-on", !!on);
      } catch (_) {
      }
      try {
        if (guidedModeSwitch) guidedModeSwitch.checked = !!on;
        if (guidedModeSwitchAtk) guidedModeSwitchAtk.checked = !!on;
        if (guidedModeSwitchKC) guidedModeSwitchKC.checked = !!on;
        if (guidedModeSwitchRisk) guidedModeSwitchRisk.checked = !!on;
        if (guidedModeSwitchEmb3d) guidedModeSwitchEmb3d.checked = !!on;
        if (guidedModeSwitchCompare) guidedModeSwitchCompare.checked = !!on;
        if (guidedModeSwitchCompliance) guidedModeSwitchCompliance.checked = !!on;
      } catch (_) {
      }
      guided.enabled = !!on;
      if (guided.enabled) {
        try {
          if (llmPanelEl && window.bootstrap && window.bootstrap.Collapse) {
            const collapse = window.bootstrap.Collapse.getOrCreateInstance(llmPanelEl, { toggle: false });
            collapse.show();
          }
        } catch (_) {
        }
        setGuidedControlsVisible(true);
        guided.sessionStarted = false;
        guided.stepIndex = 0;
        guided.architecture = null;
        guided.threats = [];
        guided.attackTrees = [];
        guided.attackTreeIndex = 0;
        guided.attackTreeOnly = false;
        guided.attackTreeTargetThreatId = null;
        guided.killChainOnly = false;
        guided.killChainTargetThreatId = null;
        guided.promptCopied = false;
        guidedHelp.classList.remove("d-none");
        if (guidedHelpAtk) guidedHelpAtk.classList.add("d-none");
        if (guidedHelpKC) guidedHelpKC.classList.add("d-none");
        if (guidedHelpRisk) guidedHelpRisk.classList.add("d-none");
        if (guidedHelpEmb3d) guidedHelpEmb3d.classList.add("d-none");
        if (guidedHelpCompare) guidedHelpCompare.classList.add("d-none");
        if (guidedHelpCompliance) guidedHelpCompliance.classList.add("d-none");
        copyPromptBtn.disabled = false;
        if (copyPromptBtnAtk) copyPromptBtnAtk.disabled = false;
        if (sendClipboardBtnAtk) sendClipboardBtnAtk.disabled = false;
        if (copyPromptBtnKC) copyPromptBtnKC.disabled = false;
        if (sendClipboardBtnKC) sendClipboardBtnKC.disabled = false;
        if (copyPromptBtnRisk) copyPromptBtnRisk.disabled = false;
        if (sendClipboardBtnRisk) sendClipboardBtnRisk.disabled = false;
        if (copyPromptBtnEmb3d) copyPromptBtnEmb3d.disabled = false;
        if (sendClipboardBtnEmb3d) sendClipboardBtnEmb3d.disabled = false;
        if (copyPromptBtnCompare) copyPromptBtnCompare.disabled = false;
        if (sendClipboardBtnCompare) sendClipboardBtnCompare.disabled = false;
        if (copyPromptBtnCompliance) copyPromptBtnCompliance.disabled = false;
        if (sendClipboardBtnCompliance) sendClipboardBtnCompliance.disabled = false;
        analyzeDescBtn.disabled = false;
        appDescription.disabled = false;
        analyzeDescBtnText.textContent = "Start Guided";
        guidedStepLabel.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
        if (guidedStepLabelAtk) guidedStepLabelAtk.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
        setWorkflowStage("analysis", "start");
        setWorkflowStage("attack", "start");
        setWorkflowStage("kill", "start");
        setWorkflowStage("risk", "start");
        setWorkflowStage("emb3d", "start");
        setWorkflowStage("compare", "start");
        setWorkflowStage("compliance", "start");
        setModelSelectsVisible(false);
        setAnalyzeColFullWidth(true);
        try {
          const atkBtnLabel = document.getElementById("llmAttackTreeBtnText");
          if (atkBtnLabel) atkBtnLabel.textContent = "Start Guided (Attack Tree)";
          const kcBtnLabel = document.getElementById("llmKillChainBtnText");
          if (kcBtnLabel) kcBtnLabel.textContent = "Start Guided (Cyber Kill Chain)";
        } catch (_) {
        }
      } else {
        setGuidedControlsVisible(false);
        guidedHelp.classList.add("d-none");
        if (guidedHelpAtk) guidedHelpAtk.classList.add("d-none");
        if (guidedHelpKC) guidedHelpKC.classList.add("d-none");
        if (guidedHelpRisk) guidedHelpRisk.classList.add("d-none");
        if (guidedHelpEmb3d) guidedHelpEmb3d.classList.add("d-none");
        if (guidedHelpCompare) guidedHelpCompare.classList.add("d-none");
        if (guidedHelpCompliance) guidedHelpCompliance.classList.add("d-none");
        copyPromptBtn.disabled = true;
        if (copyPromptBtnAtk) copyPromptBtnAtk.disabled = true;
        if (copyPromptBtnKC) copyPromptBtnKC.disabled = true;
        if (sendClipboardBtnAtk) sendClipboardBtnAtk.disabled = true;
        if (sendClipboardBtnKC) sendClipboardBtnKC.disabled = true;
        if (copyPromptBtnRisk) copyPromptBtnRisk.disabled = true;
        if (sendClipboardBtnRisk) sendClipboardBtnRisk.disabled = true;
        if (copyPromptBtnEmb3d) copyPromptBtnEmb3d.disabled = true;
        if (sendClipboardBtnEmb3d) sendClipboardBtnEmb3d.disabled = true;
        if (copyPromptBtnCompare) copyPromptBtnCompare.disabled = true;
        if (sendClipboardBtnCompare) sendClipboardBtnCompare.disabled = true;
        if (copyPromptBtnCompliance) copyPromptBtnCompliance.disabled = true;
        if (sendClipboardBtnCompliance) sendClipboardBtnCompliance.disabled = true;
        analyzeDescBtn.disabled = false;
        appDescription.disabled = false;
        analyzeDescBtnText.textContent = "Analyze Description";
        appDescription.placeholder = "Describe your medical device architecture, components, data flows, trust boundaries, PHI/PII, BLE control, OTA, keys...";
        setWorkflowStage("analysis", "idle");
        setWorkflowStage("attack", "idle");
        setWorkflowStage("kill", "idle");
        setWorkflowStage("risk", "idle");
        setWorkflowStage("emb3d", "idle");
        setWorkflowStage("compare", "idle");
        setWorkflowStage("compliance", "idle");
        setModelSelectsVisible(true);
        setAnalyzeColFullWidth(false);
        try {
          const atkBtnLabel = document.getElementById("llmAttackTreeBtnText");
          if (atkBtnLabel) atkBtnLabel.textContent = "Generate Attack Tree";
          const kcBtnLabel = document.getElementById("llmKillChainBtnText");
          if (kcBtnLabel) kcBtnLabel.textContent = "Generate Cyber Kill Chain";
        } catch (_) {
        }
      }
    }
    if (guidedModeSwitch) {
      guidedModeSwitch.addEventListener("change", (e) => {
        const on = !!e.target.checked;
        setGuidedEnabled(on);
      });
    }
    if (guidedModeSwitchAtk) {
      guidedModeSwitchAtk.addEventListener("change", (e) => {
        const on = !!e.target.checked;
        setGuidedEnabled(on);
      });
    }
    if (guidedModeSwitchKC) {
      guidedModeSwitchKC.addEventListener("change", (e) => {
        const on = !!e.target.checked;
        setGuidedEnabled(on);
      });
    }
    if (guidedModeSwitchRisk) {
      guidedModeSwitchRisk.addEventListener("change", (e) => {
        const on = !!e.target.checked;
        setGuidedEnabled(on);
        setWorkflowStage("risk", on ? "start" : "idle");
      });
    }
    if (guidedModeSwitchEmb3d) {
      guidedModeSwitchEmb3d.addEventListener("change", (e) => {
        const on = !!e.target.checked;
        setGuidedEnabled(on);
        setWorkflowStage("emb3d", on ? "start" : "idle");
      });
    }
    if (guidedModeSwitchCompare) {
      guidedModeSwitchCompare.addEventListener("change", (e) => {
        const on = !!e.target.checked;
        setGuidedEnabled(on);
        setWorkflowStage("compare", on ? "start" : "idle");
      });
    }
    if (guidedModeSwitchCompliance) {
      guidedModeSwitchCompliance.addEventListener("change", (e) => {
        const on = !!e.target.checked;
        setGuidedEnabled(on);
        setWorkflowStage("compliance", on ? "start" : "idle");
      });
    }
    if (modifyModeSwitch) {
      modifyModeSwitch.addEventListener("change", () => {
        updateModifyModeUI();
      });
    }
    setGuidedEnabled(guidedModeSwitch && guidedModeSwitch.checked || guidedModeSwitchAtk && guidedModeSwitchAtk.checked || guidedModeSwitchKC && guidedModeSwitchKC.checked || guidedModeSwitchRisk && guidedModeSwitchRisk.checked || guidedModeSwitchEmb3d && guidedModeSwitchEmb3d.checked || guidedModeSwitchCompare && guidedModeSwitchCompare.checked || guidedModeSwitchCompliance && guidedModeSwitchCompliance.checked);
    updateModifyModeUI();
    if (riskEvalGenerateBtn) {
      riskEvalGenerateBtn.addEventListener("click", () => runRiskEvaluation());
    }
    if (riskEvalSaveBtn) {
      riskEvalSaveBtn.addEventListener("click", () => persistRiskEvaluation());
    }
    if (riskEvalOpenReportBtn) {
      riskEvalOpenReportBtn.addEventListener("click", () => {
        if (riskEvaluationDirty) {
          setRiskStatus("Save the risk evaluation before opening the report.", "warning");
          return;
        }
        const project = currentRiskProject || getCurrentProjectName();
        if (!project) {
          setRiskStatus("No stored evaluation available for this project.", "info");
          return;
        }
        if (!currentRiskEvaluation) {
          setRiskStatus("Generate a risk evaluation before opening the report.", "info");
          return;
        }
        const slugSource = currentRiskProjectSlug || project;
        const baseUrl = `/risk_evaluation_view/${encodeURIComponent(slugSource)}`;
        const explicit = riskEvalOpenReportBtn.dataset.url;
        const selectedReportId = riskEvalReportSelect && typeof riskEvalReportSelect.value === "string" ? riskEvalReportSelect.value.trim() : "";
        let targetReportId = currentRiskReportId;
        if (selectedReportId && selectedReportId !== String(currentRiskReportId || "")) {
          targetReportId = selectedReportId;
        } else if (!targetReportId && selectedReportId) {
          targetReportId = selectedReportId;
        }
        const useExplicitUrl = explicit && (!targetReportId || String(targetReportId) === String(currentRiskReportId || ""));
        const url = useExplicitUrl ? explicit : targetReportId ? `${baseUrl}?reportId=${encodeURIComponent(targetReportId)}` : baseUrl;
        window.open(url, "_blank");
      });
    }
    if (riskEvalReportNameInput) {
      riskEvalReportNameInput.addEventListener("input", () => {
        const name = getRiskReportNameInputValue();
        currentRiskReportName = name;
        if (currentRiskEvaluation && !riskEvaluationDirty) {
          const storedName = typeof currentRiskEvaluation.reportName === "string" ? currentRiskEvaluation.reportName.trim() : "";
          if (storedName !== name) {
            riskEvaluationDirty = true;
            updateRiskActionButtons();
            updateUnloadProtection();
          }
        }
      });
    }
    if (riskEvalLoadReportBtn) {
      riskEvalLoadReportBtn.addEventListener("click", () => {
        if (riskEvaluationDirty) {
          setRiskStatus("Save or discard the current evaluation before loading another report.", "warning");
          return;
        }
        const selected = riskEvalReportSelect && riskEvalReportSelect.value;
        if (!selected) {
          setRiskStatus("Select a saved risk evaluation report to load.", "info");
          return;
        }
        loadStoredRiskEvaluation({ reportId: selected }).catch((err) => {
          setRiskStatus(err && err.message ? err.message : "Failed to load the selected report.", "danger");
        });
      });
    }
    if (riskEvalHistoryBody) {
      const handleHistorySelection = (reportId) => {
        if (!reportId) return;
        if (riskEvaluationDirty) {
          setRiskStatus("Save or discard the current evaluation before loading another report.", "warning");
          return;
        }
        if (riskEvalReportSelect) {
          try {
            riskEvalReportSelect.value = reportId;
          } catch (_) {
          }
        }
        loadStoredRiskEvaluation({ reportId }).catch((err) => {
          setRiskStatus(err && err.message ? err.message : "Failed to load the selected report.", "danger");
        });
      };
      riskEvalHistoryBody.addEventListener("click", (event) => {
        const row = event.target && event.target.closest("tr[data-report-id]");
        if (!row) return;
        handleHistorySelection(row.dataset.reportId);
      });
      riskEvalHistoryBody.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        const row = event.target && event.target.closest("tr[data-report-id]");
        if (!row) return;
        event.preventDefault();
        handleHistorySelection(row.dataset.reportId);
      });
    }
    if (emb3dReevalStartBtn) {
      emb3dReevalStartBtn.addEventListener("click", () => runEmb3dReevaluation());
    }
    if (emb3dReevalCancelBtn) {
      emb3dReevalCancelBtn.addEventListener("click", () => {
        if (emb3dReevalAbortController) {
          try {
            emb3dReevalAbortController.abort();
          } catch (_) {
          }
        }
        setWorkflowStage("emb3d", "start");
      });
    }
    (function setupRiskTabWatcher() {
      try {
        const tabBtn = document.getElementById("tab-risk");
        if (tabBtn && window.bootstrap && window.bootstrap.Tab) {
          tabBtn.addEventListener("shown.bs.tab", () => {
            loadStoredRiskEvaluation();
          });
        }
      } catch (_) {
      }
    })();
    renderRiskEvaluation(null, "", { persisted: true });
    renderEmb3dReevaluation(null);
    (function setupCompareTabWatcher() {
      try {
        const tabBtn = document.getElementById("tab-compare");
        if (tabBtn && window.bootstrap && window.bootstrap.Tab) {
          tabBtn.addEventListener("shown.bs.tab", () => {
            refreshComparisonReportsList();
          });
        }
      } catch (_) {
      }
    })();
    refreshComparisonReportsList();
    updateComparisonActionButtons();
    (function setupLlmStatusReset() {
      try {
        const tabButtons = document.querySelectorAll("#llmPanel .nav-link");
        if (!tabButtons || !tabButtons.forEach) return;
        tabButtons.forEach((btn) => {
          btn.addEventListener("shown.bs.tab", () => {
            hideError();
            if (!analysisProgress) return;
            if (analysisProgress.dataset.state === "status") {
              hideProgress();
            }
          });
        });
      } catch (_) {
      }
    })();
    async function handleCopyGuidedPromptClick(ev) {
      if (!guided.enabled) return;
      let txt;
      const isAttackTreesCopy = !!(ev && ev.currentTarget === copyPromptBtnAtk);
      if (guided.attackTreeOnly || isAttackTreesCopy) {
        try {
          const modelFull = window.currentThreatModel || null;
          let thid = guided.attackTreeTargetThreatId;
          if (!thid && isAttackTreesCopy) {
            try {
              const selEl = document.getElementById("llmAttackTreeThreatSelect");
              if (selEl && selEl.value) thid = selEl.value;
            } catch (_) {
            }
          }
          const all = modelFull && Array.isArray(modelFull.threats) ? modelFull.threats : [];
          const cur = all.find((t) => String(t.id) === String(thid));
          if (!modelFull || !cur) {
            showError("Current model or selected threat not available. Select a threat and click Generate Attack Tree first.");
            return;
          }
          const model = sanitizeModelForGuided(modelFull);
          const prom = await ensureGuidedPrompts();
          if (!prom || !prom.attackTree) {
            showError("Attack tree prompt unavailable. Please refresh and try again.");
            setWorkflowStage("attack", "copy");
            return;
          }
          const sysBase = prom && prom.attackTree || "You are a medical device product security architect. Build a precise, actionable ATTACK TREE.";
          const sys = sysBase + "\nFor this guided workflow: output MUST be valid JSON with no markdown fences or extra commentary.";
          const formatNote = "Important: Return ONLY valid JSON. Do not include markdown fences or extra commentary.";
          const user = 'Context model JSON follows; use IDs/names as provided. Include any newly identified threats in "newThreats".\n\nMODEL (ARCHITECTURE ONLY):\n' + JSON.stringify(model, null, 2) + "\n\nTARGET THREAT (omit description):\n" + JSON.stringify({ id: cur.id, name: cur.name, category: cur.category, affectedComponents: cur.affectedComponents, affectedDataFlows: cur.affectedDataFlows, cwes: cur.cwes }, null, 2);
          txt = `SYSTEM INSTRUCTIONS:
${sys}

${formatNote}

USER MESSAGE:
${user}`;
          txt = minifyPrompt(txt);
          setWorkflowStage("attack", "copy");
        } catch (e) {
          setWorkflowStage("attack", "copy");
          showError("Failed to build prompt: " + (e && e.message || String(e)));
          return;
        }
      } else {
        txt = await buildNextPrompt();
      }
      try {
        await navigator.clipboard.writeText(txt);
        if (guidedStepLabelAtk) guidedStepLabelAtk.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
        setCopyPromptHighlight(false);
        guided.promptCopied = true;
        appDescription.disabled = false;
        analyzeDescBtn.disabled = false;
        appDescription.focus();
        if (guided.attackTreeOnly || isAttackTreesCopy) {
          setWorkflowStage("attack", "paste");
          setSendClipboardHighlight(true);
          setAnalyzeBtnHighlight(false);
        } else {
          setAnalyzeBtnHighlight(true);
        }
      } catch (e) {
        console.error("Clipboard write failed:", e);
        showError("Could not copy to clipboard. You can select and copy manually.");
        if (guided.attackTreeOnly || isAttackTreesCopy) setWorkflowStage("attack", "copy");
      }
    }
    if (copyPromptBtn) copyPromptBtn.addEventListener("click", handleCopyGuidedPromptClick);
    if (copyPromptBtnAtk) copyPromptBtnAtk.addEventListener("click", handleCopyGuidedPromptClick);
    if (copyPromptBtnKC) copyPromptBtnKC.addEventListener("click", async () => {
      if (!guided.enabled) return;
      try {
        const modelFull = window.currentThreatModel || null;
        const prom = await ensureGuidedPrompts();
        const sysBase = prom && prom.killChain || "You are a product security analyst. Build a precise CYBER KILL CHAIN for the selected scope.";
        const formatNote = "Important: Return ONLY valid JSON. Do not include markdown fences or extra commentary.";
        const stages = ["Reconnaissance", "Weaponization", "Delivery", "Exploitation", "Installation", "Command and Control", "Actions on Objectives"];
        const btn = copyPromptBtnKC;
        const selectedThreatId = btn.getAttribute("data-threat-id") || "";
        let scope = {};
        if (selectedThreatId && modelFull && Array.isArray(modelFull.threats)) {
          const th = modelFull.threats.find((t) => String(t.id) === String(selectedThreatId));
          if (th) scope = { threat: th };
        }
        const baseModel = sanitizeModelForGuided(modelFull);
        const ctxSource = scope && Object.keys(scope).length ? scope : baseModel || {};
        const ctx = JSON.stringify(ctxSource, null, 2);
        const user = 'Using ONLY the provided context (threat/model subset) output a JSON object { "id": string, "title": string, "stages": [ { "name": string, "description": string, "detections": string[], "mitigations": string[], "preconditions": string[], "effects": string[], "confidence": "Low|Medium|High", "attckTechniques": [ {"id": string, "title": string, "url": string } ], "notApplicableReason": string } , ... ] }.\nInclude ALL canonical stages in this exact order: ' + stages.join(" -> ") + ". For each stage: if applicable, fill description/detections/mitigations/preconditions/effects/confidence/attckTechniques; if not applicable, leave description empty and set notApplicableReason with a concise rationale.\n\nCONTEXT:\n" + ctx;
        const txt = minifyPrompt(`SYSTEM INSTRUCTIONS:
${sysBase}

${formatNote}

USER MESSAGE:
${user}`);
        await navigator.clipboard.writeText(txt);
        setCopyPromptHighlight(false);
        if (sendClipboardBtnKC) setSendClipboardHighlight(true);
      } catch (e) {
        showError("Failed to build Kill Chain prompt: " + (e && e.message || String(e)));
      }
    });
    if (sendClipboardBtnKC) sendClipboardBtnKC.addEventListener("click", async () => {
      try {
        const txt = await navigator.clipboard.readText();
        if (!txt || !String(txt).trim()) {
          showError("Clipboard is empty.");
          return;
        }
        appDescription.value = txt;
        appDescription.disabled = false;
        analyzeDescBtn.disabled = false;
        setSendClipboardHighlight(false);
        try {
          analyzeDescBtn.click();
        } catch (_) {
        }
      } catch (e) {
        showError("Clipboard read failed: " + (e && e.message || String(e)));
        setWorkflowStage("compare", "start");
      }
    });
    if (copyPromptBtnRisk) copyPromptBtnRisk.addEventListener("click", async () => {
      if (!guided.enabled) return;
      try {
        const modelFull = window.currentThreatModel || null;
        if (!modelFull) {
          showError("Threat model not available. Generate or load the model first.");
          return;
        }
        const prom = await ensureGuidedPrompts();
        const sysBase = prom && prom.risk || RISK_SYSTEM_PROMPT_FALLBACK;
        const formatNote = "Return ONLY the JSON object (must be valid JSON, no Markdown fences or commentary).";
        const sanitized = sanitizeModelForGuided(modelFull);
        const user = "Threat model data follows as JSON. Analyse and respond with the mandated schema.\n\n" + JSON.stringify(sanitized, null, 2) + "\n\nReturn only the JSON object.";
        const txt = minifyPrompt(`SYSTEM INSTRUCTIONS:
${sysBase}

${formatNote}

USER MESSAGE:
${user}`);
        await navigator.clipboard.writeText(txt);
        setWorkflowStage("risk", "paste");
        setRiskStatus('Prompt copied. Paste into your assistant, then use "Send Clipboard".', "info");
        if (guidedHelpRisk) guidedHelpRisk.classList.remove("d-none");
      } catch (e) {
        showError("Failed to build risk evaluation prompt: " + (e && e.message || String(e)));
        setWorkflowStage("risk", "start");
      }
    });
    if (sendClipboardBtnRisk) sendClipboardBtnRisk.addEventListener("click", async () => {
      try {
        const txt = await navigator.clipboard.readText();
        if (!txt || !String(txt).trim()) {
          showError("Clipboard is empty.");
          return;
        }
        let evaluation;
        try {
          evaluation = parseJsonFromText(txt);
        } catch (err) {
          showError("Clipboard content is not valid JSON risk evaluation: " + (err && err.message || String(err)));
          return;
        }
        if (!evaluation || typeof evaluation !== "object") {
          showError("Expected a JSON object for the risk evaluation.");
          return;
        }
        renderRiskEvaluation(evaluation, currentRiskProject || getCurrentProjectName(), { persisted: false });
        setRiskStatus("Risk evaluation applied from clipboard. Save to persist before leaving.", "warning");
        setWorkflowStage("risk", "idle");
        if (guidedHelpRisk) guidedHelpRisk.classList.add("d-none");
      } catch (e) {
        showError("Clipboard read failed: " + (e && e.message || String(e)));
        setWorkflowStage("compare", "start");
      }
    });
    if (copyPromptBtnEmb3d) copyPromptBtnEmb3d.addEventListener("click", async () => {
      if (!guided.enabled) return;
      try {
        const modelFull = window.currentThreatModel || null;
        if (!modelFull) {
          showError("Threat model not available. Generate or load the model first.");
          return;
        }
        const targets = collectEmb3dTargets(modelFull);
        if (!targets.length) {
          setEmb3dStatus("No EMB3D threats require reevaluation.", "info");
          setWorkflowStage("emb3d", "start");
          return;
        }
        const prom = await ensureGuidedPrompts();
        const sysBase = prom && prom.emb3d || EMB3D_REEVAL_PROMPT_FALLBACK;
        const formatNote = "Return ONLY valid JSON. Do not include Markdown fences or commentary.";
        const user = 'Review the following EMB3D threats. Only provide values for the fields listed in "missingFields" for each threat. Return the JSON object described in the system instructions.\n\n' + JSON.stringify({ threats: targets }, null, 2);
        const txt = minifyPrompt(`SYSTEM INSTRUCTIONS:
${sysBase}

${formatNote}

USER MESSAGE:
${user}`);
        await navigator.clipboard.writeText(txt);
        setWorkflowStage("emb3d", "paste");
        setEmb3dStatus('Prompt copied. Paste into your assistant, then use "Send Clipboard".', "info");
        if (guidedHelpEmb3d) guidedHelpEmb3d.classList.remove("d-none");
      } catch (e) {
        showError("Failed to build EMB3D reevaluation prompt: " + (e && e.message || String(e)));
        setWorkflowStage("emb3d", "start");
      }
    });
    if (sendClipboardBtnEmb3d) sendClipboardBtnEmb3d.addEventListener("click", async () => {
      try {
        const txt = await navigator.clipboard.readText();
        if (!txt || !String(txt).trim()) {
          showError("Clipboard is empty.");
          return;
        }
        let parsed;
        try {
          parsed = parseJsonFromText(txt);
        } catch (err) {
          showError("Clipboard content is not valid JSON for EMB3D updates: " + (err && err.message || String(err)));
          return;
        }
        let updates = null;
        let summaryText = "";
        let infoMessage = "";
        if (Array.isArray(parsed)) {
          updates = parsed;
        } else if (parsed && typeof parsed === "object") {
          if (Array.isArray(parsed.updates)) updates = parsed.updates;
          else if (Array.isArray(parsed.threats)) updates = parsed.threats;
          summaryText = typeof parsed.summary === "string" ? parsed.summary : "";
          infoMessage = typeof parsed.info === "string" ? parsed.info : "";
        }
        if (!updates) {
          showError('Expected a JSON object with an "updates" array.');
          return;
        }
        const applied = applyEmb3dUpdatesToModel(updates);
        const summary = summaryText || (applied.applied ? `Applied updates to ${applied.applied} EMB3D threat${applied.applied === 1 ? "" : "s"}.` : "No EMB3D updates were applied.");
        renderEmb3dReevaluation({ summary, details: applied.details });
        if (applied.applied) {
          const toastMessage = "EMB3D updates applied.";
          const statusMessage = infoMessage || "Updates applied from clipboard. Save the project to persist changes.";
          setEmb3dStatus(statusMessage, "success", {
            autoHide: true,
            toastMessage,
            celebrate: true
          });
        } else {
          setEmb3dStatus(infoMessage || "Clipboard response did not contain applicable EMB3D updates.", "warning");
        }
        setWorkflowStage("emb3d", "idle");
        if (guidedHelpEmb3d) guidedHelpEmb3d.classList.add("d-none");
      } catch (e) {
        showError("Clipboard read failed: " + (e && e.message || String(e)));
        setWorkflowStage("emb3d", "start");
      }
    });
    if (riskEvalCancelBtn) riskEvalCancelBtn.addEventListener("click", () => {
      if (riskEvalAbortController) {
        try {
          riskEvalAbortController.abort();
        } catch (_) {
        }
      }
      setWorkflowStage("risk", "start");
      setRiskStatus("Risk evaluation cancelled.", "warning");
    });
    if (compareGenerateBtn) compareGenerateBtn.addEventListener("click", () => runComparison({ overwrite: false }));
    if (compareSaveReportBtn) compareSaveReportBtn.addEventListener("click", () => persistComparisonReport());
    if (compareOpenReportBtn) {
      compareOpenReportBtn.addEventListener("click", () => {
        if (comparisonReportDirty) {
          setCompareStatus("Save the comparison report before opening it.", "warning");
          return;
        }
        const url = compareOpenReportBtn.dataset.url || currentComparisonReportUrl;
        if (!url) {
          setCompareStatus("No saved comparison report available to open.", "info");
          return;
        }
        window.open(url, "_blank");
      });
    }
    if (compareLoadReportBtn) {
      compareLoadReportBtn.addEventListener("click", async () => {
        const project = (currentComparisonProject || getCurrentProjectName() || "").trim();
        if (!project) {
          setCompareStatus("Open or save a project to load comparison reports.", "warning");
          return;
        }
        const selected = compareSavedReportsSelect && compareSavedReportsSelect.value;
        const selectedOption = compareSavedReportsSelect && compareSavedReportsSelect.selectedOptions && compareSavedReportsSelect.selectedOptions[0];
        if (!selected) {
          setCompareStatus("Select a saved report to load.", "info");
          return;
        }
        try {
          setCompareStatus("Loading saved comparison report...", "info");
          const res = await fetch(`/comparison_reports/${encodeURIComponent(project)}/${encodeURIComponent(selected)}`);
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data && data.error ? data.error : "Failed to load comparison report.");
          }
          const report = data && data.report ? data.report : null;
          if (!report) {
            throw new Error("Saved comparison report is empty.");
          }
          const baseProject = data && data.baseProject ? data.baseProject : project;
          const targetProject = data && data.targetProject ? data.targetProject : currentComparisonTarget;
          const optionVersion = selectedOption && selectedOption.dataset ? selectedOption.dataset.targetVersion : "";
          const responseTargetVersion = Object.prototype.hasOwnProperty.call(data || {}, "targetVersion") ? normaliseComparisonVersion(data.targetVersion) : normaliseComparisonVersion(optionVersion);
          const reportName = data && data.reportName ? data.reportName : selected;
          if (compareReportNameInput) compareReportNameInput.value = reportName;
          if (compareTargetProjectSelect && targetProject) {
            compareTargetProjectSelect.value = targetProject;
            compareTargetProjectSelect.dispatchEvent(new Event("change"));
          }
          const optionView = selectedOption && selectedOption.dataset ? selectedOption.dataset.viewUrl : "";
          const reportUrl = data && (data.viewUrl || data.reportUrl) || optionView || `/comparison_reports/${encodeURIComponent(project)}/${encodeURIComponent(selected)}`;
          renderComparisonReport(report, baseProject, targetProject, { persisted: true, reportUrl, targetVersion: responseTargetVersion });
          currentComparisonTargetVersion = responseTargetVersion;
          if (targetProject && baseProject && targetProject === baseProject) {
            try {
              await ensureCompareTargetVersionSelection(targetProject, responseTargetVersion);
            } catch (_) {
            }
          }
          setCompareStatus(`Loaded saved comparison report "${reportName}".`, "success");
          applyReviewerSummary("compare", data && data.review, {
            successMessage: "Reviewer insights for this comparison are ready below.",
            emptyMessage: "No reviewer feedback was captured for this comparison report."
          });
        } catch (err) {
          setCompareStatus(err && err.message ? err.message : "Failed to load comparison report.", "danger");
          applyReviewerSummary("compare", null, {
            emptyMessage: "Reviewer feedback is not available for this comparison report."
          });
        }
      });
    }
    if (compareCancelBtn) compareCancelBtn.addEventListener("click", () => {
      if (compareAbortController) {
        try {
          compareAbortController.abort();
        } catch (_) {
        }
      }
      setCompareStatus("Comparison cancelled.", "warning");
      setWorkflowStage("compare", "start");
    });
    if (copyPromptBtnCompare) copyPromptBtnCompare.addEventListener("click", async () => {
      if (!guided.enabled) return;
      try {
        const baseModelFull = window.currentThreatModel || null;
        if (!baseModelFull) {
          showError("Threat model not available. Generate or load the model first.");
          return;
        }
        const targetProject = compareTargetProjectSelect && compareTargetProjectSelect.value;
        if (!targetProject) {
          showError("Select a target project to compare against.");
          return;
        }
        const targetVersion = getTargetVersionForProject(targetProject);
        const targetModel = await loadComparisonTargetModel(targetProject, targetVersion);
        if (!targetModel || typeof targetModel !== "object") {
          showError("Target project model not available.");
          return;
        }
        const prom = await ensureGuidedPrompts();
        const sysBase = prom && prom.comparison || COMPARISON_SYSTEM_PROMPT_FALLBACK;
        const formatNote = "Return ONLY the JSON object (must be valid JSON, no Markdown fences or commentary).";
        const baseSanitized = sanitizeModelForGuided(baseModelFull);
        const targetSanitized = sanitizeModelForGuided(targetModel);
        const user = "BASE_MODEL:\n" + JSON.stringify(baseSanitized, null, 2) + "\n\nTARGET_MODEL:\n" + JSON.stringify(targetSanitized, null, 2) + "\n\nReturn only the JSON object.";
        const txt = minifyPrompt(`SYSTEM INSTRUCTIONS:
${sysBase}

${formatNote}

USER MESSAGE:
${user}`);
        await navigator.clipboard.writeText(txt);
        setWorkflowStage("compare", "paste");
        currentComparisonProject = getCurrentProjectName();
        currentComparisonTarget = targetProject;
        currentComparisonTargetVersion = targetVersion;
        if (targetProject === currentComparisonProject) {
          try {
            await ensureCompareTargetVersionSelection(targetProject, targetVersion);
          } catch (_) {
          }
        }
        setCompareStatus('Prompt copied. Paste into your assistant, then use "Send Clipboard".', "info");
        if (guidedHelpCompare) guidedHelpCompare.classList.remove("d-none");
      } catch (e) {
        showError("Failed to build comparison prompt: " + (e && e.message || String(e)));
        setWorkflowStage("compare", "start");
      }
    });
    if (sendClipboardBtnCompare) sendClipboardBtnCompare.addEventListener("click", async () => {
      try {
        const txt = await navigator.clipboard.readText();
        if (!txt || !String(txt).trim()) {
          showError("Clipboard is empty.");
          return;
        }
        let report;
        try {
          report = parseJsonFromText(txt);
        } catch (err) {
          showError("Clipboard content is not valid JSON comparison report: " + (err && err.message || String(err)));
          return;
        }
        if (!report || typeof report !== "object") {
          showError("Expected a JSON object for the comparison report.");
          return;
        }
        const baseProject = currentComparisonProject || getCurrentProjectName();
        const targetProject = currentComparisonTarget || compareTargetProjectSelect && compareTargetProjectSelect.value || "";
        const versionHint = currentComparisonTargetVersion != null ? currentComparisonTargetVersion : getTargetVersionForProject(targetProject);
        renderComparisonReport(report, baseProject, targetProject, { persisted: false, targetVersion: versionHint });
        currentComparisonTargetVersion = normaliseComparisonVersion(versionHint);
        if (targetProject && baseProject && targetProject === baseProject) {
          try {
            await ensureCompareTargetVersionSelection(targetProject, currentComparisonTargetVersion);
          } catch (_) {
          }
        }
        const hasProject = typeof baseProject === "string" && baseProject.trim() !== "";
        if (hasProject) {
          setCompareStatus("Comparison report applied from clipboard. Save to persist before leaving.", "warning");
        } else {
          setCompareStatus("Comparison report applied from clipboard. Save the project to enable saving this report.", "warning");
        }
        setWorkflowStage("compare", "idle");
        if (guidedHelpCompare) guidedHelpCompare.classList.add("d-none");
      } catch (e) {
        showError("Clipboard read failed: " + (e && e.message || String(e)));
        setWorkflowStage("compare", "start");
      }
    });
    async function handleSendClipboardClick() {
      try {
        const txt = await navigator.clipboard.readText();
        if (!txt || !String(txt).trim()) {
          showError("Clipboard is empty.");
          return;
        }
        appDescription.value = txt;
        appDescription.disabled = false;
        analyzeDescBtn.disabled = false;
        setSendClipboardHighlight(false);
        setAnalyzeBtnHighlight(false);
        if (guided.attackTreeOnly) setWorkflowStage("attack", "idle");
        try {
          analyzeDescBtn.click();
        } catch (_) {
        }
      } catch (e) {
        showError("Clipboard read failed: " + (e && e.message || String(e)));
        if (guided.attackTreeOnly) setWorkflowStage("attack", "copy");
      }
    }
    if (sendClipboardBtnAtk) sendClipboardBtnAtk.addEventListener("click", handleSendClipboardClick);
    function setCopyPromptHighlight(on, target = "all") {
      const buttons = {
        analysis: copyPromptBtn,
        stride: copyPromptBtnStride,
        attack: copyPromptBtnAtk,
        kill: copyPromptBtnKC,
        risk: copyPromptBtnRisk,
        emb3d: copyPromptBtnEmb3d,
        compare: copyPromptBtnCompare,
        compliance: copyPromptBtnCompliance
      };
      Object.entries(buttons).forEach(([key, btn]) => {
        if (!btn) return;
        if (target !== "all" && target !== key) {
          if (!on) {
            btn.classList.remove("btn-warning", "shadow");
            btn.classList.add("btn-outline-secondary");
          }
          return;
        }
        btn.classList.toggle("btn-warning", !!on);
        btn.classList.toggle("btn-outline-secondary", !on);
        btn.classList.toggle("shadow", !!on);
      });
    }
    function setSendClipboardHighlight(on, target = "all") {
      const buttons = {
        stride: sendClipboardBtnStride,
        attack: sendClipboardBtnAtk,
        kill: sendClipboardBtnKC,
        risk: sendClipboardBtnRisk,
        emb3d: sendClipboardBtnEmb3d,
        compare: sendClipboardBtnCompare,
        compliance: sendClipboardBtnCompliance
      };
      Object.entries(buttons).forEach(([key, btn]) => {
        if (!btn) return;
        if (target !== "all" && target !== key) {
          if (!on) {
            btn.classList.remove("btn-success", "shadow");
            btn.classList.add("btn-outline-secondary");
          }
          return;
        }
        btn.classList.toggle("btn-success", !!on);
        btn.classList.toggle("btn-outline-secondary", !on);
        btn.classList.toggle("shadow", !!on);
      });
    }
    function setModelSelectsVisible(visible) {
      if (!modelSettingsGuidanceDesc) return;
      modelSettingsGuidanceDesc.classList.toggle("d-none", !visible);
    }
    function setGuidedControlsVisible(visible) {
      if (copyPromptBtn) copyPromptBtn.classList.toggle("d-none", !visible);
      if (copyPromptBtnAtk) copyPromptBtnAtk.classList.toggle("d-none", !visible);
      if (copyPromptBtnKC) copyPromptBtnKC.classList.toggle("d-none", !visible);
      if (copyPromptBtnRisk) copyPromptBtnRisk.classList.toggle("d-none", !visible);
      if (copyPromptBtnEmb3d) copyPromptBtnEmb3d.classList.toggle("d-none", !visible);
      if (copyPromptBtnCompare) copyPromptBtnCompare.classList.toggle("d-none", !visible);
      if (copyPromptBtnCompliance) copyPromptBtnCompliance.classList.toggle("d-none", !visible);
      if (sendClipboardBtnAtk) sendClipboardBtnAtk.classList.toggle("d-none", !visible);
      if (sendClipboardBtnKC) sendClipboardBtnKC.classList.toggle("d-none", !visible);
      if (sendClipboardBtnRisk) sendClipboardBtnRisk.classList.toggle("d-none", !visible);
      if (sendClipboardBtnEmb3d) sendClipboardBtnEmb3d.classList.toggle("d-none", !visible);
      if (sendClipboardBtnCompare) sendClipboardBtnCompare.classList.toggle("d-none", !visible);
      if (sendClipboardBtnCompliance) sendClipboardBtnCompliance.classList.toggle("d-none", !visible);
      const showReset = !!visible && !!(guided && guided.sessionStarted);
      if (guidedResetBtn) guidedResetBtn.classList.toggle("d-none", !showReset);
      if (guidedResetBtnAtk) guidedResetBtnAtk.classList.add("d-none");
    }
    function setAnalyzeColFullWidth(wide) {
      if (!analyzeBtnCol) return;
      if (wide) {
        analyzeBtnCol.classList.remove("col-sm-6");
        analyzeBtnCol.classList.add("col-12");
        analyzeBtnCol.classList.add("text-end");
      } else {
        analyzeBtnCol.classList.remove("col-12");
        analyzeBtnCol.classList.add("col-sm-6");
        analyzeBtnCol.classList.remove("text-end");
      }
    }
    function setAnalyzeBtnHighlight(on) {
      if (!analyzeDescBtn) return;
      analyzeDescBtn.classList.toggle("shadow", !!on);
      analyzeDescBtn.classList.toggle("btn-warning", !!on);
      analyzeDescBtn.classList.toggle("btn-primary", !on);
    }
    function setAttackTreeBtnHighlight(on) {
      if (!llmAttackTreeGenerateBtn) return;
      llmAttackTreeGenerateBtn.classList.toggle("shadow", !!on);
      llmAttackTreeGenerateBtn.classList.toggle("btn-warning", !!on);
      llmAttackTreeGenerateBtn.classList.toggle("btn-primary", !on);
    }
    function setKillChainBtnHighlight(on) {
      if (!llmKillChainGenerateBtn) return;
      llmKillChainGenerateBtn.classList.toggle("shadow", !!on);
      llmKillChainGenerateBtn.classList.toggle("btn-warning", !!on);
      llmKillChainGenerateBtn.classList.toggle("btn-primary", !on);
    }
    function setRiskStartHighlight(on) {
      if (!riskEvalGenerateBtn) return;
      riskEvalGenerateBtn.classList.toggle("shadow", !!on);
      riskEvalGenerateBtn.classList.toggle("btn-warning", !!on);
      riskEvalGenerateBtn.classList.toggle("btn-primary", !on);
    }
    function setEmb3dStartHighlight(on) {
      if (!emb3dReevalStartBtn) return;
      emb3dReevalStartBtn.classList.toggle("shadow", !!on);
      emb3dReevalStartBtn.classList.toggle("btn-warning", !!on);
      emb3dReevalStartBtn.classList.toggle("btn-primary", !on);
    }
    function setCompareStartHighlight(on) {
      if (!compareGenerateBtn) return;
      compareGenerateBtn.classList.toggle("shadow", !!on);
      compareGenerateBtn.classList.toggle("btn-warning", !!on);
      compareGenerateBtn.classList.toggle("btn-primary", !on);
    }
    function setComplianceStartHighlight(on) {
      if (!complianceExpertRunBtn) return;
      complianceExpertRunBtn.classList.toggle("shadow", !!on);
      complianceExpertRunBtn.classList.toggle("btn-warning", !!on);
      complianceExpertRunBtn.classList.toggle("btn-primary", !on);
    }
    async function buildNextPrompt() {
      const prom = await ensureGuidedPrompts();
      const step = GUIDED_STEPS[guided.stepIndex];
      const formatNote = "Important: Return ONLY valid JSON. Do not include markdown fences or extra commentary.";
      if (step === "Completeness Check") {
        const system2 = prom && prom.completeness || `You are an expert in application security threat modeling. Evaluate if the description has enough detail for STRIDE.`;
        const user2 = `Application Description:

${guided.userDescription}

Is this description detailed enough for STRIDE threat modeling?`;
        return `SYSTEM INSTRUCTIONS:
${system2}

${formatNote}

USER MESSAGE:
${user2}`;
      }
      if (step === "Architecture Extraction") {
        const system2 = prom && prom.architecture || "You are a medical device product security architect.";
        const user2 = `Application Description:

${guided.userDescription}

Based on this description, identify and extract all system data flow elements (components, assets, data flows, trust boundaries) needed for threat modeling.`;
        return `SYSTEM INSTRUCTIONS:
${system2}

${formatNote}

USER MESSAGE:
${user2}`;
      }
      const cat = step;
      const sysStride = prom && prom.stride && prom.stride[cat] || `You are a medical device product security expert focusing on ${cat.toUpperCase()} threats.`;
      const system = sysStride;
      const arch = JSON.stringify(guided.architecture || {}, null, 2);
      const user = `System Data Flow:
${arch}

Identify all potential ${cat} threats in this system.`;
      return `SYSTEM INSTRUCTIONS:
${system}

${formatNote}

USER MESSAGE:
${user}`;
    }
    function parseJsonFromText(text) {
      function cleanEscapes(s) {
        return s.replace(/\\_/g, "_").replace(/\\\[/g, "[").replace(/\\\]/g, "]").replace(/\\\(/g, "(").replace(/\\\)/g, ")");
      }
      let t = (text || "").trim();
      if (!t) throw new Error("Empty response. Paste the LLM output and try again.");
      let m = t.match(/```json\s*([\s\S]*?)\s*```/i);
      if (m) {
        const raw = cleanEscapes(m[1].trim());
        return JSON.parse(raw);
      }
      m = t.match(/```\s*([\s\S]*?)\s*```/);
      if (m) {
        const raw = cleanEscapes(m[1].trim());
        return JSON.parse(raw);
      }
      function extractBalancedJSON(s) {
        const startIdx = (() => {
          const i1 = s.indexOf("{");
          const i2 = s.indexOf("[");
          if (i1 === -1) return i2;
          if (i2 === -1) return i1;
          return Math.min(i1, i2);
        })();
        if (startIdx === -1) return null;
        let depth = 0;
        let inStr = false;
        let escape = false;
        let endIdx = -1;
        for (let i = startIdx; i < s.length; i++) {
          const ch = s[i];
          if (inStr) {
            if (escape) {
              escape = false;
              continue;
            }
            if (ch === "\\") {
              escape = true;
              continue;
            }
            if (ch === '"') {
              inStr = false;
              continue;
            }
            continue;
          }
          if (ch === '"') {
            inStr = true;
            continue;
          }
          if (ch === "{" || ch === "[") depth++;
          else if (ch === "}" || ch === "]") depth--;
          if (depth === 0) {
            endIdx = i;
            break;
          }
        }
        if (endIdx === -1) return null;
        return s.substring(startIdx, endIdx + 1);
      }
      const candidate = extractBalancedJSON(t);
      if (candidate) {
        const raw = cleanEscapes(candidate.trim());
        return JSON.parse(raw);
      }
      if (t.startsWith("{") && t.endsWith("}") || t.startsWith("[") && t.endsWith("]")) {
        t = cleanEscapes(t);
        return JSON.parse(t);
      }
      throw new Error("Could not find valid JSON in the response.");
    }
    function sanitizeCompleteness(obj) {
      const out = { complete: "no", feedback: [], confirmation: "" };
      try {
        const c = String(obj && obj.complete || "").toLowerCase();
        out.complete = c === "yes" || c === "true" ? "yes" : "no";
        if (obj && Array.isArray(obj.feedback)) out.feedback = obj.feedback.map((x) => String(x));
        if (obj && typeof obj.confirmation === "string") out.confirmation = obj.confirmation.trim();
      } catch (_) {
      }
      return out;
    }
    function safeId(raw) {
      const s = String(raw == null ? "" : raw).trim();
      const t = s.replace(/\s+/g, "-").replace(/[^A-Za-z0-9_-]/g, "");
      return t || "id";
    }
    function ensureUniqueIds(items, getId, setId) {
      const seen = /* @__PURE__ */ new Set();
      items.forEach((it) => {
        let id = getId(it);
        id = safeId(id);
        let base = id || "id";
        let n = 2;
        while (seen.has(id)) {
          id = base + "-" + n;
          n++;
        }
        seen.add(id);
        setId(it, id);
      });
    }
    function pick(obj, keys) {
      const out = {};
      keys.forEach((k) => {
        if (obj[k] !== void 0) out[k] = obj[k];
      });
      return out;
    }
    const DFD_TYPE_NORMALIZATION = {
      externalentity: "externalEntity",
      externalsystem: "externalEntity",
      externalsvc: "externalEntity",
      externalactor: "externalEntity",
      actor: "externalEntity",
      entity: "externalEntity",
      externalsource: "externalEntity",
      externaltarget: "externalEntity",
      process: "process",
      service: "process",
      application: "process",
      appliance: "process",
      module: "process",
      workflow: "process",
      gateway: "process",
      controller: "process",
      datastore: "dataStore",
      datastorage: "dataStore",
      database: "dataStore",
      db: "dataStore",
      storage: "dataStore",
      repository: "dataStore",
      filestore: "dataStore",
      keystore: "dataStore"
    };
    function normalizeDfdElementType(value) {
      if (value === null || value === void 0) return void 0;
      const raw = String(value).trim();
      if (!raw) return void 0;
      if (raw === "externalEntity" || raw === "process" || raw === "dataStore") return raw;
      const key = raw.toLowerCase().replace(/[\s_-]+/g, "");
      return DFD_TYPE_NORMALIZATION[key];
    }
    function toStringArray(value) {
      if (Array.isArray(value)) {
        return value.map((item) => String(item || "").trim()).filter(Boolean);
      }
      if (typeof value === "string") {
        return value.split(/[,;]/).map((part) => part.trim()).filter(Boolean);
      }
      return [];
    }
    function inferDataClassification(confidentialityText) {
      const t = String(confidentialityText || "").toLowerCase();
      if (!t) return void 0;
      if (t.includes("none") || t.includes("plaintext") || t.includes("public")) return "Unclassified";
      if (t.includes("internal")) return "Internal";
      if (t.includes("restricted") || t.includes("sensitive")) return "Restricted";
      if (t.includes("confidential") || t.includes("encrypted")) return "Confidential";
      return void 0;
    }
    function ensureCvssVectorString(text) {
      if (typeof text !== "string") return "";
      const trimmed = text.trim();
      if (!trimmed) return "";
      const upper = trimmed.toUpperCase();
      if (upper.includes("/AT:")) return trimmed;
      if (upper.startsWith("CVSS:4.0")) {
        return trimmed.endsWith("/") ? `${trimmed}AT:H` : `${trimmed}/AT:H`;
      }
      return trimmed;
    }
    function sanitizeArchitecture(input) {
      const arch = { components: [], assets: [], dataFlows: [], trustBoundaries: [] };
      if (!input || typeof input !== "object") return arch;
      if (Array.isArray(input.components)) {
        arch.components = input.components.map((c) => {
          const o = Object.assign({}, c);
          o.id = safeId(o.id || o.identifier || o.key || o.name || "component");
          o.name = (o.name || o.displayName || o.id || "").toString();
          o.type = (o.type || o.kind || "").toString();
          o.description = (o.description || o.desc || "").toString();
          const normalizedDfd = normalizeDfdElementType(
            o.dfdElementType || o.dfd_element_type || o.elementType || o.element_type
          );
          if (normalizedDfd) {
            o.dfdElementType = normalizedDfd;
          } else {
            delete o.dfdElementType;
          }
          o.assets = toStringArray(o.assets || c.assets);
          if (o.trust && !o.trustLevel) o.trustLevel = o.trust;
          return pick(o, ["id", "name", "type", "dfdElementType", "description", "assets", "trustLevel"]);
        });
        ensureUniqueIds(arch.components, (x) => x.id, (x, v) => x.id = v);
      }
      if (Array.isArray(input.assets)) {
        arch.assets = input.assets.map((a) => {
          const o = Object.assign({}, a);
          o.id = safeId(o.id || o.identifier || o.key || o.name || "asset");
          o.name = (o.name || o.title || o.id || "").toString();
          o.description = (o.description || o.desc || "").toString();
          o.sensitivity = (o.sensitivity || o.level || "").toString();
          return pick(o, ["id", "name", "description", "sensitivity"]);
        });
        ensureUniqueIds(arch.assets, (x) => x.id, (x, v) => x.id = v);
      }
      if (Array.isArray(input.dataFlows)) {
        arch.dataFlows = input.dataFlows.map((f) => {
          const o = Object.assign({}, f);
          o.id = safeId(o.id || o.identifier || o.key || "flow");
          o.source = safeId(o.source || o.from || "");
          o.destination = safeId(o.destination || o.to || "");
          const parts = [];
          if (o.description) parts.push(String(o.description));
          else {
            if (o.protocol) parts.push(String(o.protocol));
            if (Array.isArray(o.data) && o.data.length) parts.push("Data: " + o.data.join(", "));
          }
          o.description = parts.join(" - ").slice(0, 200) || `Flow ${o.id}`;
          o.dataClassification = o.dataClassification || inferDataClassification(o.confidentiality) || "Unclassified";
          return pick(o, ["id", "source", "destination", "description", "dataClassification"]);
        });
        ensureUniqueIds(arch.dataFlows, (x) => x.id, (x, v) => x.id = v);
      }
      if (Array.isArray(input.trustBoundaries)) {
        arch.trustBoundaries = input.trustBoundaries.map((b) => {
          const o = Object.assign({}, b);
          o.id = safeId(o.id || o.identifier || o.key || "boundary");
          o.name = (o.name || o.title || o.id || "Boundary").toString();
          o.description = (o.description || o.desc || "").toString();
          if (!Array.isArray(o.components) && Array.isArray(o.componentsInside)) o.components = o.componentsInside;
          o.components = toStringArray(o.components);
          o.components = o.components.map(safeId);
          return pick(o, ["id", "name", "description", "components"]);
        });
        ensureUniqueIds(arch.trustBoundaries, (x) => x.id, (x, v) => x.id = v);
      }
      const compSet = new Set(arch.components.map((c) => c.id));
      arch.dataFlows = arch.dataFlows.filter((f) => compSet.has(f.source) && compSet.has(f.destination));
      return arch;
    }
    function sanitizeThreats(input, defaultCategory) {
      const out = [];
      if (!Array.isArray(input)) return out;
      input.forEach((t) => {
        if (!t || typeof t !== "object") return;
        const o = Object.assign({}, t);
        o.name = (o.name || o.title || "Threat").toString();
        o.category = (o.category || defaultCategory || "").toString();
        o.description = (o.description || "").toString();
        if (!Array.isArray(o.affectedComponents)) o.affectedComponents = [];
        if (!Array.isArray(o.affectedDataFlows)) o.affectedDataFlows = [];
        if (Array.isArray(o.cwes)) {
          o.cwes = o.cwes.map((c) => {
            if (typeof c === "string") return { id: c };
            const id = c && (c.id || c.cwe || c.identifier) || "";
            const title = c && (c.title || c.name);
            const url = c && c.url;
            return pick({ id, title, url }, ["id", "title", "url"]);
          }).filter((c) => c && c.id);
        }
        if (Array.isArray(o.mitigationProposals)) {
          o.mitigationProposals = o.mitigationProposals.map((m) => {
            if (typeof m === "string") return { text: m, aiGenerated: true, implemented: false };
            const text = m && (m.text || m.name || m.id) || "";
            const level = m && m.level;
            const implemented = !!(m && m.implemented);
            const mm = pick({ text, level, implemented }, ["text", "level", "implemented"]);
            mm.aiGenerated = true;
            return mm;
          }).filter((m) => m.text);
        }
        if (o.cvss && typeof o.cvss === "object") {
          const v = {
            vector: ensureCvssVectorString(o.cvss.vector || ""),
            baseScore: typeof o.cvss.baseScore === "number" ? o.cvss.baseScore : void 0,
            severity: o.cvss.severity,
            exploitability: typeof o.cvss.exploitability === "number" ? o.cvss.exploitability : void 0
          };
          o.cvss = pick(v, ["vector", "baseScore", "severity", "exploitability"]);
        }
        if (typeof o.cvssRationale === "string") {
          o.cvssRationale = o.cvssRationale.trim();
          if (!o.cvssRationale) delete o.cvssRationale;
        }
        o.aiGenerated = true;
        out.push(pick(o, ["name", "category", "description", "affectedComponents", "affectedDataFlows", "patientSafetyImpact", "cvss", "cvssRationale", "cwes", "mitigationProposals", "riskConsiderations"]));
      });
      return out;
    }
    function startMessageRotation() {
      if (loadingMessage) {
        loadingMessage.textContent = DEFAULT_LOADING_MESSAGE;
      }
      if (currentLoadingStyle === "fireflies") {
        if (loadingCharacterInterval) {
          clearInterval(loadingCharacterInterval);
          loadingCharacterInterval = null;
        }
        if (blobBulkInterval) {
          clearInterval(blobBulkInterval);
          blobBulkInterval = null;
        }
        if (loadingAlien) {
          stopBlobMotion();
          loadingAlien.classList.add("d-none");
        }
        startFireflyMotion();
        return;
      }
      if (loadingFireflies) {
        stopFireflyMotion();
      }
      if (loadingAlien) {
        if (loadingCharacterInterval) {
          clearInterval(loadingCharacterInterval);
          loadingCharacterInterval = null;
        }
        if (LOADING_CHARACTERS.length) {
          loadingCharacterIndex = 0;
          setLoadingCharacter(loadingCharacterIndex);
          loadingCharacterInterval = setInterval(() => {
            loadingCharacterIndex = (loadingCharacterIndex + 1) % LOADING_CHARACTERS.length;
            setLoadingCharacter(loadingCharacterIndex);
          }, 1800);
        }
        loadingAlien.classList.remove("d-none");
        startBlobMotion();
        if (blobBulkInterval) {
          clearInterval(blobBulkInterval);
        }
        updateBlobBulkiness();
        blobBulkInterval = setInterval(updateBlobBulkiness, 1600);
      }
    }
    function stopMessageRotation(resetMessage = true) {
      if (loadingCharacterInterval) {
        clearInterval(loadingCharacterInterval);
        loadingCharacterInterval = null;
      }
      if (blobBulkInterval) {
        clearInterval(blobBulkInterval);
        blobBulkInterval = null;
      }
      if (loadingAlienIcon) {
        loadingAlienIcon.style.setProperty("--blob-bulk-offset", "0");
      }
      if (LOADING_CHARACTERS.length) {
        loadingCharacterIndex = 0;
        setLoadingCharacter(loadingCharacterIndex);
      }
      if (loadingAlien) {
        stopBlobMotion();
        loadingAlien.classList.add("d-none");
      }
      stopFireflyCelebration();
      stopFireflyMotion();
      if (loadingMessage && resetMessage) {
        loadingMessage.textContent = DEFAULT_LOADING_MESSAGE;
      }
    }
    function startBlobCelebration() {
      if (!loadingAlien) return;
      if (blobBulkInterval) {
        clearInterval(blobBulkInterval);
        blobBulkInterval = null;
      }
      if (blobCelebrateTimeouts.length) {
        blobCelebrateTimeouts.forEach((timeoutId) => clearTimeout(timeoutId));
        blobCelebrateTimeouts = [];
      }
      loadingAlien.classList.remove("d-none", SUCCESS_BLOB_FADE_CLASS);
      loadingAlien.classList.add("loading-alien-celebrate");
      stopBlobMotion();
      loadingAlien.classList.remove(SUCCESS_BLOB_VISIBLE_CLASS, SUCCESS_BLOB_BOUNCE_CLASS);
      void loadingAlien.offsetWidth;
      loadingAlien.classList.add(SUCCESS_BLOB_VISIBLE_CLASS, SUCCESS_BLOB_BOUNCE_CLASS);
      const fadeTimeout = setTimeout(() => {
        loadingAlien.classList.remove(SUCCESS_BLOB_BOUNCE_CLASS);
        loadingAlien.classList.add(SUCCESS_BLOB_FADE_CLASS);
      }, SUCCESS_BLOB_VISIBLE_MS);
      const hideTimeout = setTimeout(() => {
        loadingAlien.classList.remove(SUCCESS_BLOB_VISIBLE_CLASS, SUCCESS_BLOB_FADE_CLASS, "loading-alien-celebrate");
        loadingAlien.classList.add("d-none");
      }, SUCCESS_BLOB_VISIBLE_MS + SUCCESS_BLOB_FADE_MS);
      blobCelebrateTimeouts.push(fadeTimeout, hideTimeout);
    }
    function stopBlobCelebration() {
      if (!loadingAlien) return;
      loadingAlien.classList.remove("loading-alien-celebrate", SUCCESS_BLOB_VISIBLE_CLASS, SUCCESS_BLOB_BOUNCE_CLASS, SUCCESS_BLOB_FADE_CLASS);
      if (blobBulkInterval) {
        clearInterval(blobBulkInterval);
        blobBulkInterval = null;
      }
      stopBlobMotion();
      if (!loadingAlien.classList.contains("d-none")) {
        loadingAlien.classList.add("d-none");
      }
    }
    function startLoadingCelebration() {
      if (currentLoadingStyle === "fireflies") {
        startFireflyCelebration();
      } else {
        startBlobCelebration();
      }
    }
    function stopLoadingCelebration() {
      stopBlobCelebration();
      stopFireflyCelebration();
      stopFireflyMotion();
    }
    function normalizeLoadingStyle(value) {
      if (value === "fireflies") return "fireflies";
      return DEFAULT_LOADING_STYLE;
    }
    function persistLoadingStyle(style) {
      if (typeof window === "undefined" || !window.localStorage) return;
      try {
        window.localStorage.setItem("loadingStyle", style);
      } catch (_) {
      }
    }
    function dispatchLoadingStyleChange(style) {
      if (typeof window === "undefined") return;
      const CustomEventCtor = window.CustomEvent || window.Event;
      if (typeof window.dispatchEvent !== "function" || typeof CustomEventCtor !== "function") return;
      try {
        window.dispatchEvent(new CustomEventCtor("loading-style-change", { detail: { style } }));
      } catch (_) {
      }
    }
    function setLoadingStyle(style, options = {}) {
      const normalized = normalizeLoadingStyle(style);
      const { force = false, skipStorage = false, skipRestart = false } = options || {};
      const progressActive = analysisProgress && !analysisProgress.classList.contains("d-none") && analysisProgress.dataset.state === "progress";
      const statusActive = analysisProgress && !analysisProgress.classList.contains("d-none") && analysisProgress.dataset.state === "status";
      if (force || normalized !== currentLoadingStyle) {
        stopMessageRotation(false);
        stopLoadingCelebration();
        currentLoadingStyle = normalized;
      }
      if (!skipStorage) {
        persistLoadingStyle(normalized);
      }
      if (loadingStyleSelect && loadingStyleSelect.value !== normalized) {
        loadingStyleSelect.value = normalized;
      }
      if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.dataset.loadingStyle = normalized;
      }
      dispatchLoadingStyleChange(normalized);
      if (!skipRestart) {
        if (progressActive) {
          startMessageRotation();
        } else if (statusActive) {
          stopMessageRotation(false);
        } else {
          stopMessageRotation(false);
        }
      }
      return normalized;
    }
    const storedLoadingStyle = (() => {
      if (typeof window === "undefined" || !window.localStorage) return null;
      try {
        return window.localStorage.getItem("loadingStyle");
      } catch (_) {
        return null;
      }
    })();
    setLoadingStyle(storedLoadingStyle || DEFAULT_LOADING_STYLE, { force: true, skipStorage: true, skipRestart: true });
    if (loadingStyleSelect) {
      loadingStyleSelect.value = currentLoadingStyle;
      loadingStyleSelect.addEventListener("change", (event) => {
        setLoadingStyle(event && event.target ? event.target.value : DEFAULT_LOADING_STYLE);
      });
    }
    let currentTaskId = null;
    let currentPollInterval = null;
    if (descriptionForm) {
      descriptionForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideError();
        if (guided.enabled && !guided.sessionStarted) {
          const desc = appDescription.value.trim();
          if (!desc) {
            showError("Please provide a description of your application to start Guided Mode.");
            return;
          }
          guided.userDescription = desc;
          guided.sessionStarted = true;
          appDescription.value = "";
          appDescription.placeholder = "Paste the external LLM response here for the current step...";
          guided.stepIndex = 0;
          guided.architecture = null;
          guided.threats = [];
          guided.promptCopied = false;
          setCopyPromptHighlight(true);
          appDescription.disabled = true;
          analyzeDescBtn.disabled = true;
          analyzeDescBtnText.textContent = "Apply Response";
          guidedStepLabel.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
          setAnalyzeBtnHighlight(false);
          return;
        }
        if (guided.enabled && guided.sessionStarted) {
          try {
            const pasted = appDescription.value;
            if (guided.attackTreeOnly) {
              const obj = parseJsonFromText(pasted);
              let tree = obj;
              let newThreats = [];
              if (obj && typeof obj === "object" && (obj.attackTree || obj.newThreats || obj.relatedThreats)) {
                tree = obj.attackTree || {};
                newThreats = Array.isArray(obj.newThreats) ? obj.newThreats : Array.isArray(obj.relatedThreats) ? obj.relatedThreats : [];
              }
              if (!tree || typeof tree !== "object" || !tree.root) throw new Error("Expected a single attack tree JSON object with a root node.");
              const targetId = guided.attackTreeTargetThreatId;
              if (!tree.threatId && targetId) tree.threatId = targetId;
              window.dispatchEvent(new CustomEvent("attacktree:add", { detail: { tree, newThreats } }));
              guided.attackTreeOnly = false;
              guided.attackTreeTargetThreatId = null;
              guided.sessionStarted = false;
              appDescription.value = "";
              appDescription.placeholder = "Describe your medical device architecture, components, data flows, trust boundaries, PHI/PII, BLE control, OTA, keys...";
              analyzeDescBtnText.textContent = "Analyze Description";
              if (guidedStepLabelAtk) guidedStepLabelAtk.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
              setCopyPromptHighlight(false);
              setAnalyzeBtnHighlight(false);
              copyPromptBtn.disabled = true;
              guidedHelp.classList.add("d-none");
              if (guidedHelpAtk) guidedHelpAtk.classList.add("d-none");
              showSuccess("Attack tree added. You can now integrate it into the system description.");
              setAttackTreeBtnHighlight(false);
              setWorkflowStage("attack", "idle");
              return;
            }
            try {
              const objKC = parseJsonFromText(pasted);
              if (objKC && typeof objKC === "object" && Array.isArray(objKC.stages)) {
                try {
                  const issues = window.validateKillChain ? window.validateKillChain(objKC) : [];
                  if (issues && issues.length) {
                    showError("Kill Chain validation failed:<br>" + issues.map((x) => "- " + x).join("<br>"));
                    return;
                  }
                } catch (_) {
                }
                window.dispatchEvent(new CustomEvent("killchain:add", { detail: { chain: objKC } }));
                guided.killChainOnly = false;
                guided.killChainTargetThreatId = null;
                guided.sessionStarted = false;
                appDescription.value = "";
                appDescription.placeholder = "Describe your medical device architecture, components, data flows, trust boundaries, PHI/PII, BLE control, OTA, keys...";
                analyzeDescBtnText.textContent = "Analyze Description";
                if (guidedStepLabelAtk) guidedStepLabelAtk.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
                setCopyPromptHighlight(false);
                setAnalyzeBtnHighlight(false);
                copyPromptBtn.disabled = true;
                if (guidedHelpAtk) guidedHelpAtk.classList.add("d-none");
                if (guidedHelpKC) guidedHelpKC.classList.add("d-none");
                showSuccess("Kill chain added");
                setAttackTreeBtnHighlight(false);
                setKillChainBtnHighlight(false);
                return;
              }
            } catch (_) {
            }
            try {
              const objKC = parseJsonFromText(pasted);
              if (objKC && typeof objKC === "object" && Array.isArray(objKC.stages)) {
                window.dispatchEvent(new CustomEvent("killchain:add", { detail: { chain: objKC } }));
                showSuccess("Kill chain added");
                setCopyPromptHighlight(false);
                return;
              }
            } catch (_) {
            }
            const step = GUIDED_STEPS[guided.stepIndex];
            if (step === "Completeness Check") {
              const obj = parseJsonFromText(pasted);
              const complete = String(obj.complete || "").toLowerCase();
              if (complete !== "yes") {
                const fb = obj.feedback || [];
                const msg = Array.isArray(fb) && fb.length ? "More details needed:\n<ul>" + fb.map((x) => `<li>${String(x)}</li>`).join("") + "</ul>" : "More details needed for effective threat modeling. Please expand your description.";
                showError(msg);
                return;
              }
              guided.stepIndex += 1;
              guidedStepLabel.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
              appDescription.value = "";
              setCopyPromptHighlight(true);
              guided.promptCopied = false;
              appDescription.disabled = true;
              analyzeDescBtn.disabled = true;
              setAnalyzeBtnHighlight(false);
              return;
            }
            if (step === "Architecture Extraction") {
              const archRaw = parseJsonFromText(pasted);
              const arch = sanitizeArchitecture(archRaw);
              if (!arch || !arch.components) throw new Error("Architecture JSON must include components, assets, dataFlows, trustBoundaries.");
              guided.architecture = arch;
              const model2 = {
                application: {
                  name: "Analyzed Application (Guided)",
                  description: guided.userDescription.length > 100 ? guided.userDescription.slice(0, 100) + "..." : guided.userDescription,
                  owner: "Threat Modeling Tool User"
                },
                components: arch.components || [],
                assets: arch.assets || [],
                dataFlows: arch.dataFlows || [],
                trustBoundaries: (arch.trustBoundaries || []).map((b) => {
                  const nb = Object.assign({}, b);
                  if (!nb.components && Array.isArray(nb.componentsInside)) {
                    nb.components = nb.componentsInside;
                  }
                  return nb;
                }),
                threats: [],
                // No threats yet - only architecture
                attackTrees: []
              };
              try {
                window.currentThreatModel = model2;
              } catch (_) {
              }
              window.dispatchEvent(new CustomEvent("architecture:modified", { detail: { model: model2 } }));
              try {
                const vizPanel = document.getElementById("visualizationPanel");
                if (vizPanel && window.bootstrap && window.bootstrap.Collapse) {
                  const collapse = window.bootstrap.Collapse.getOrCreateInstance(vizPanel, { toggle: false });
                  collapse.show();
                }
              } catch (_) {
              }
              guided.enabled = false;
              guided.sessionStarted = false;
              if (guidedModeSwitch) guidedModeSwitch.checked = false;
              appDescription.value = "";
              appDescription.placeholder = defaultDescriptionPlaceholder;
              appDescription.disabled = false;
              analyzeDescBtn.disabled = false;
              analyzeDescBtnText.textContent = "Generate Architecture";
              setCopyPromptHighlight(false);
              setAnalyzeBtnHighlight(false);
              copyPromptBtn.disabled = true;
              guidedHelp.classList.add("d-none");
              showSuccess("Architecture generated successfully! You can now perform STRIDE Analysis in the STRIDE Analysis tab.");
              return;
            }
            const currentCat = GUIDED_STEPS[guided.stepIndex];
            const arrRaw = parseJsonFromText(pasted);
            const arr = sanitizeThreats(arrRaw, currentCat);
            if (!Array.isArray(arr)) throw new Error("Expected a JSON array of threat objects.");
            arr.forEach((t) => {
              if (t && typeof t === "object") {
                if (!t.category) t.category = currentCat;
                t.aiGenerated = true;
                if (Array.isArray(t.mitigationProposals)) {
                  t.mitigationProposals = t.mitigationProposals.map((m) => {
                    if (m && typeof m === "object") {
                      const cp = Object.assign({}, m);
                      cp.aiGenerated = true;
                      if (!Object.prototype.hasOwnProperty.call(cp, "implemented")) cp.implemented = false;
                      return cp;
                    }
                    return m;
                  });
                }
                guided.threats.push(t);
              }
            });
            if (guided.stepIndex < GUIDED_STEPS.length - 1) {
              guided.stepIndex += 1;
              guidedStepLabel.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
              appDescription.value = "";
              setCopyPromptHighlight(true);
              guided.promptCopied = false;
              appDescription.disabled = true;
              analyzeDescBtn.disabled = true;
              setAnalyzeBtnHighlight(false);
              return;
            }
            const normalizedTB = (guided.architecture && guided.architecture.trustBoundaries || []).map((b) => {
              const nb = Object.assign({}, b);
              if (!nb.components && Array.isArray(nb.componentsInside)) {
                nb.components = nb.componentsInside;
              }
              return nb;
            });
            const model = {
              application: {
                name: "Analyzed Application (Guided)",
                description: guided.userDescription.length > 100 ? guided.userDescription.slice(0, 100) + "..." : guided.userDescription,
                owner: "Threat Modeling Tool User"
              },
              components: guided.architecture && guided.architecture.components || [],
              assets: guided.architecture && guided.architecture.assets || [],
              dataFlows: guided.architecture && guided.architecture.dataFlows || [],
              trustBoundaries: normalizedTB,
              threats: guided.threats,
              attackTrees: guided.attackTrees
            };
            showProgress({ context: "guided", message: "Finalizing guided session\u2026" });
            const resp = await fetch("/complete_guided", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ model })
            });
            const data = await resp.json();
            hideProgress("guided");
            if (!resp.ok) {
              showError(data.error || "Failed to complete guided flow.");
              return;
            }
            window.location.href = `/visualize/${data.task_id}`;
          } catch (err) {
            hideProgress("guided");
            showError("Guided step error: " + (err && err.message || String(err)));
          }
          return;
        }
        const modifyModeActive = modifyModeSwitch && modifyModeSwitch.checked;
        if (modifyModeActive) {
          const currentModel = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
          if (!currentModel) {
            showError("Load or generate a model before applying modifications.");
            return;
          }
          if (!appDescription.value.trim()) {
            showError("Describe the architecture change to apply.");
            return;
          }
          showProgress({ context: "modify", message: "Applying architecture modification..." });
          try {
            const payload = {
              baseModel: currentModel,
              addition: appDescription.value.trim()
            };
            const response = await fetch("/modify_architecture", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload)
            });
            const data = await response.json();
            if (!response.ok) {
              showError(data.error || "Failed to apply modification.");
            } else if (data && data.model) {
              const existingModel2 = typeof window !== "undefined" && window.currentThreatModel || {};
              const mergedModel = {
                ...data.model,
                attackTrees: existingModel2.attackTrees || data.model.attackTrees || [],
                killChains: existingModel2.killChains || data.model.killChains || []
              };
              try {
                window.currentThreatModel = mergedModel;
              } catch (_) {
              }
              window.dispatchEvent(new CustomEvent("architecture:modified", { detail: {
                model: mergedModel,
                addedThreats: data.addedThreats || [],
                newComponents: data.newComponents || [],
                newDataFlows: data.newDataFlows || []
              } }));
              appDescription.value = "";
              const addedCount = Array.isArray(data.addedThreats) ? data.addedThreats.length : 0;
              if (addedCount > 0) {
                showSuccess(`Applied modification. ${addedCount} new threat${addedCount === 1 ? "" : "s"} identified.`);
              } else {
                showSuccess("Applied modification.");
              }
            } else {
              showError("Modification request returned no model.");
            }
          } catch (error) {
            showError("Failed to apply modification: " + (error && error.message ? error.message : error));
          } finally {
            hideProgress("modify");
            if (loadingMessage) {
              loadingMessage.textContent = "";
            }
          }
          return;
        }
        if (!appDescription.value.trim()) {
          showError("Please provide a description of your application.");
          return;
        }
        const existingModel = typeof window !== "undefined" && window.currentThreatModel ? window.currentThreatModel : null;
        const projectName = getCurrentProjectName();
        if (projectName) {
          try {
            sessionStorage.setItem("activeProjectContext", projectName);
          } catch (_) {
          }
        }
        const hasArchitecture = !!(existingModel && (Array.isArray(existingModel.components) && existingModel.components.length || Array.isArray(existingModel.dataFlows) && existingModel.dataFlows.length || Array.isArray(existingModel.trustBoundaries) && existingModel.trustBoundaries.length));
        const hasExistingModel = !!(existingModel && (hasArchitecture || Array.isArray(existingModel.assets) && existingModel.assets.length || Array.isArray(existingModel.threats) && existingModel.threats.length || Array.isArray(existingModel.attackTrees) && existingModel.attackTrees.length));
        if (hasExistingModel) {
          const confirmed = window.confirm("A threat model is already loaded. Generating a new system data flow will overwrite it. Continue?");
          if (!confirmed) {
            return;
          }
        }
        try {
          if (!hasArchitecture && projectName) {
            sessionStorage.setItem("autoSaveProjectAfterAnalysis", projectName);
          } else {
            sessionStorage.removeItem("autoSaveProjectAfterAnalysis");
          }
        } catch (_) {
        }
        currentAnalysisContext = "description";
        showProgress({ context: "description", message: "Generating architecture\u2026", showCancel: true });
        const reviewRequest = prepareReviewerPayload("analysis", {
          pendingMessage: "Reviewer will analyse the generated model once analysis completes."
        });
        try {
          const payload = { description: appDescription.value };
          if (reviewRequest) {
            payload.review = reviewRequest;
          }
          if (window.currentProjectName) {
            payload.project = window.currentProjectName;
          }
          const response = await fetch("/generate_architecture", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const ct = (response.headers.get("content-type") || "").toLowerCase();
          let responsePayload = null;
          try {
            if (ct.includes("application/json")) {
              responsePayload = await response.json();
            } else {
              responsePayload = await response.text();
            }
          } catch (_) {
            try {
              responsePayload = await response.text();
            } catch (_2) {
              responsePayload = null;
            }
          }
          if (response.ok) {
            const data = typeof responsePayload === "object" && responsePayload ? responsePayload : {};
            const taskId2 = data.task_id || data.taskId || "";
            if (taskId2) {
              currentTaskId = taskId2;
              pollTaskStatus(currentTaskId);
            } else {
              showError("Analysis started but no task id returned.");
              hideProgress("description");
            }
          } else {
            const msg = responsePayload && responsePayload.error ? responsePayload.error : typeof responsePayload === "string" ? responsePayload : `Failed to start analysis (${response.status})`;
            showError(msg);
            hideProgress("description");
          }
        } catch (error) {
          if (reviewRequest && reviewRequest.enabled) {
            setReviewerStatus("analysis", "Reviewer request failed to start.", "danger");
          }
          showError("Error submitting analysis: " + (error && error.message ? error.message : String(error)));
          hideProgress("description");
        }
      });
    }
    if (guidedResetBtn) guidedResetBtn.addEventListener("click", () => {
      if (guidedModeSwitch) guidedModeSwitch.checked = true;
      if (guidedModeSwitchAtk) guidedModeSwitchAtk.checked = true;
      guided.enabled = true;
      guided.sessionStarted = false;
      guided.stepIndex = 0;
      guided.userDescription = "";
      guided.architecture = null;
      guided.threats = [];
      guided.attackTrees = [];
      guided.attackTreeIndex = 0;
      guided.promptCopied = false;
      guided.attackTreeOnly = false;
      guided.attackTreeTargetThreatId = null;
      guidedHelp.classList.remove("d-none");
      if (guidedHelpAtk) guidedHelpAtk.classList.remove("d-none");
      guidedStepLabel.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
      if (guidedStepLabelAtk) guidedStepLabelAtk.textContent = GUIDED_STEPS[guided.stepIndex] || "\u2014";
      copyPromptBtn.disabled = false;
    });
    if (guidedResetBtnAtk) guidedResetBtnAtk.addEventListener("click", () => {
      try {
        if (guidedResetBtn) guidedResetBtn.click();
      } catch (_) {
      }
    });
    if (strideSelectAllBtn) {
      strideSelectAllBtn.addEventListener("click", () => {
        strideCategoryCheckboxes.forEach((cb) => cb.checked = true);
      });
    }
    if (strideDeselectAllBtn) {
      strideDeselectAllBtn.addEventListener("click", () => {
        strideCategoryCheckboxes.forEach((cb) => cb.checked = false);
      });
    }
    function getSelectedStrideCategories() {
      const selected = [];
      strideCategoryCheckboxes.forEach((cb) => {
        if (cb.checked) {
          selected.push(cb.value);
        }
      });
      return selected;
    }
    function hasArchitectureForStride() {
      const model = window.currentThreatModel || null;
      return !!(model && model.components && model.components.length > 0);
    }
    function setStrideStatus(message, type = "info") {
      if (!strideAnalysisStatus) return;
      strideAnalysisStatus.innerHTML = `<div class="alert alert-${type} mb-0">${message}</div>`;
    }
    function setStrideControlsEnabled(enabled) {
      if (analyzeSelectedBtn) analyzeSelectedBtn.disabled = !enabled;
      if (analyzeAllStrideBtn) analyzeAllStrideBtn.disabled = !enabled;
    }
    function updateStrideProgress(category, status, icon = "") {
      if (!strideProgressList) return;
      const normalizedCategory = strideLabelFromValue(category);
      if (!normalizedCategory) return;
      const escapedCategory = CSS.escape(normalizedCategory);
      const existingItem = strideProgressList.querySelector(`[data-category="${escapedCategory}"]`);
      if (existingItem) {
        existingItem.querySelector(".stride-progress-status").textContent = status;
        if (icon) existingItem.querySelector(".stride-progress-icon").innerHTML = icon;
      } else {
        const item = document.createElement("li");
        item.className = "list-group-item d-flex justify-content-between align-items-center";
        item.dataset.category = normalizedCategory;
        item.innerHTML = `
                <span><span class="stride-progress-icon">${icon}</span> <strong>${normalizedCategory}</strong></span>
                <span class="stride-progress-status badge bg-secondary">${status}</span>
            `;
        strideProgressList.appendChild(item);
      }
      if (strideProgressContainer) {
        strideProgressContainer.classList.remove("d-none");
      }
    }
    function completeStrideAnalysis(resultModel) {
      try {
        if (pendingStrideCategories.length) {
          pendingStrideCategories.forEach((cat) => {
            updateStrideProgress(cat, "Completed", '<i class="bi bi-check-circle-fill text-success"></i>');
          });
        }
        setStrideStatus("STRIDE analysis completed. Threat model updated.", "success");
        setStrideControlsEnabled(true);
        const newModel = resultModel && typeof resultModel === "object" ? resultModel : null;
        if (newModel) {
          const existingModel = typeof window !== "undefined" && window.currentThreatModel || {};
          const mergedModel = {
            ...newModel,
            // Preserve attack trees and kill chains from existing model
            attackTrees: existingModel.attackTrees || newModel.attackTrees || [],
            killChains: existingModel.killChains || newModel.killChains || []
          };
          try {
            window.currentThreatModel = mergedModel;
          } catch (_) {
          }
          window.dispatchEvent(new CustomEvent("architecture:modified", { detail: { model: mergedModel } }));
        }
        if (typeof showSuccess === "function") {
          showSuccess("STRIDE analysis completed.");
        }
      } catch (err) {
        console.error("Failed to finalize STRIDE analysis:", err);
      } finally {
        pendingStrideCategories = [];
      }
    }
    if (analyzeSelectedBtn) {
      analyzeSelectedBtn.addEventListener("click", async () => {
        if (!hasArchitectureForStride()) {
          setStrideStatus("Please generate a System Architecture first in the Architecture tab.", "warning");
          return;
        }
        const selectedCategories = getSelectedStrideCategories();
        if (selectedCategories.length === 0) {
          setStrideStatus("Please select at least one STRIDE category to analyze.", "warning");
          return;
        }
        const categoryLabels = strideLabelsFromValues(selectedCategories);
        if (categoryLabels.length === 0) {
          setStrideStatus("Selected categories are not valid.", "danger");
          return;
        }
        pendingStrideCategories = categoryLabels.slice();
        if (strideProgressList) strideProgressList.innerHTML = "";
        setStrideStatus(`Analyzing ${categoryLabels.length} selected categor${categoryLabels.length > 1 ? "ies" : "y"}...`, "info");
        setStrideControlsEnabled(false);
        try {
          const currentModel = window.currentThreatModel || null;
          if (!currentModel) {
            setStrideStatus("No architecture model found. Please generate a System Architecture first.", "danger");
            setStrideControlsEnabled(true);
            pendingStrideCategories = [];
            return;
          }
          const reviewRequest = prepareReviewerPayload("stride", {
            pendingMessage: "Reviewer will analyse STRIDE threats once analysis completes."
          });
          const payload = {
            architecture: currentModel,
            categories: categoryLabels
          };
          if (window.currentProjectName) {
            payload.project = window.currentProjectName;
          }
          if (reviewRequest) {
            payload.review = reviewRequest;
          }
          currentAnalysisContext = "stride";
          showProgress({ context: "stride", message: "STRIDE analysis in progress...", showCancel: true });
          categoryLabels.forEach((label) => {
            updateStrideProgress(label, "Queued", '<i class="bi bi-hourglass-split"></i>');
          });
          const response = await fetch("/analyze_stride", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const ct = (response.headers.get("content-type") || "").toLowerCase();
          let responsePayload = null;
          try {
            if (ct.includes("application/json")) {
              responsePayload = await response.json();
            } else {
              responsePayload = await response.text();
            }
          } catch (_) {
            try {
              responsePayload = await response.text();
            } catch (_2) {
              responsePayload = null;
            }
          }
          if (response.ok) {
            const data = typeof responsePayload === "object" && responsePayload ? responsePayload : {};
            const taskId2 = data.task_id || data.taskId || "";
            if (taskId2) {
              currentTaskId = taskId2;
              pollTaskStatus(currentTaskId);
              categoryLabels.forEach((label) => {
                updateStrideProgress(label, "Processing", '<i class="bi bi-arrow-repeat"></i>');
              });
            } else {
              setStrideStatus("Analysis started but no task id returned.", "danger");
              hideProgress("stride");
              setStrideControlsEnabled(true);
              pendingStrideCategories = [];
            }
          } else {
            const msg = responsePayload && responsePayload.error ? responsePayload.error : typeof responsePayload === "string" ? responsePayload : `Failed to start analysis (${response.status})`;
            setStrideStatus(msg, "danger");
            hideProgress("stride");
            setStrideControlsEnabled(true);
            pendingStrideCategories = [];
          }
        } catch (error) {
          setStrideStatus("Error submitting analysis: " + (error && error.message ? error.message : String(error)), "danger");
          hideProgress("stride");
          setStrideControlsEnabled(true);
          pendingStrideCategories = [];
        }
      });
    }
    if (analyzeAllStrideBtn) {
      analyzeAllStrideBtn.addEventListener("click", () => {
        if (!hasArchitectureForStride()) {
          setStrideStatus("Please generate a System Architecture first in the Architecture tab.", "warning");
          return;
        }
        strideCategoryCheckboxes.forEach((cb) => cb.checked = true);
        if (analyzeSelectedBtn) analyzeSelectedBtn.click();
      });
    }
    if (guidedModeSwitchStride) {
      guidedModeSwitchStride.addEventListener("change", function() {
        if (this.checked) {
          if (guidedModeSwitch) guidedModeSwitch.checked = true;
          guided.enabled = true;
          if (guidedHelpStride) guidedHelpStride.classList.remove("d-none");
          if (copyPromptBtnStride) {
            copyPromptBtnStride.classList.remove("d-none");
            copyPromptBtnStride.disabled = false;
          }
          if (sendClipboardBtnStride) {
            sendClipboardBtnStride.classList.remove("d-none");
            sendClipboardBtnStride.disabled = true;
          }
          if (guidedResetBtnStride) guidedResetBtnStride.classList.remove("d-none");
          if (analyzeSelectedBtn) analyzeSelectedBtn.classList.add("d-none");
          if (analyzeAllStrideBtn) analyzeAllStrideBtn.classList.add("d-none");
          setWorkflowStage("stride", "copy");
          setStrideStatus('Guided mode enabled. Click "Copy Next Prompt" to begin.', "info");
        } else {
          if (guidedHelpStride) guidedHelpStride.classList.add("d-none");
          if (copyPromptBtnStride) copyPromptBtnStride.classList.add("d-none");
          if (sendClipboardBtnStride) sendClipboardBtnStride.classList.add("d-none");
          if (guidedResetBtnStride) guidedResetBtnStride.classList.add("d-none");
          if (analyzeSelectedBtn) analyzeSelectedBtn.classList.remove("d-none");
          if (analyzeAllStrideBtn) analyzeAllStrideBtn.classList.remove("d-none");
          setWorkflowStage("stride", "idle");
          setStrideStatus("", "info");
        }
      });
    }
    if (copyPromptBtnStride) {
      copyPromptBtnStride.addEventListener("click", async () => {
        if (!guided.enabled && !guidedModeSwitchStride?.checked) return;
        try {
          const modelFull = window.currentThreatModel || null;
          if (!modelFull) {
            showError("Threat model not available. Generate architecture first in the Architecture tab.");
            return;
          }
          const selectedCategories = getSelectedStrideCategories();
          if (selectedCategories.length === 0) {
            showError("Please select at least one STRIDE category.");
            return;
          }
          const prom = await ensureGuidedPrompts();
          const categoryValue = selectedCategories[0];
          const categoryLabel = strideLabelFromValue(categoryValue);
          const sysStride = prom && prom.stride && prom.stride[categoryLabel] || `You are a medical device product security expert focusing on ${categoryLabel.toUpperCase()} threats.`;
          const sys = sysStride + "\nFor this guided workflow: output MUST be valid JSON with no markdown fences or extra commentary.";
          const arch = {
            components: modelFull.components || [],
            assets: modelFull.assets || [],
            dataFlows: modelFull.dataFlows || [],
            trustBoundaries: modelFull.trustBoundaries || []
          };
          const jsonSchema = `[
  {
    "id": "TID-AI-001",
    "name": "Short threat name",
    "category": "${categoryLabel}",
    "description": "Detailed description of threat and impact",
    "affectedComponents": ["component-id"],
    "affectedDataFlows": ["flow-id"],
    "patientSafetyImpact": "None/Negligible/Minor/Serious/Critical",
    "cvss": {
      "vector": "CVSS:4.0/AV:N/AC:L/AT:N/PR:N/UI:N/VC:H/VI:H/VA:H/SC:N/SI:N/SA:N"
    },
    "cvssRationale": "Short justification for CVSS metrics",
    "cwes": [{"id": "CWE-XXX", "title": "CWE Title"}],
    "riskConsiderations": "Why this matters for patient safety/regulatory",
    "mitigationProposals": [
      {"text": "Foundational mitigation", "level": "foundational"},
      {"text": "Intermediate hardening", "level": "intermediate"},
      {"text": "Advanced control", "level": "leading"}
    ]
  }
]`;
          const guidelines = `Guidelines:
- For CVSS v4.0, set ALL base metrics explicitly: AV (N/A/L/P), AC (L/H), AT (N/P), PR (N/L/H), UI (N/P/A), VC/VI/VA (H/L/N), and SC/SI/SA (H/L/N for subsequent impact)
- Include cvssRationale explaining key metric choices
- Assign patientSafetyImpact: None/Negligible/Minor/Serious/Critical
- Include relevant CWEs with id and title
- Provide 3 mitigation proposals (foundational, intermediate, leading levels)
- Use "TID-AI-XXX" for new threat IDs
- Reference component/flow IDs in affectedComponents and affectedDataFlows
- Return ONLY the JSON array, no markdown fences or commentary`;
          const user = `System Architecture (JSON):

${JSON.stringify(arch, null, 2)}

Identify all potential ${categoryLabel} threats in this medical device system.

Expected JSON Output Format:
${jsonSchema}

${guidelines}`;
          let txt = `SYSTEM INSTRUCTIONS:
${sys}

USER MESSAGE:
${user}`;
          txt = minifyPrompt(txt);
          await navigator.clipboard.writeText(txt);
          if (guidedStepLabelStride) guidedStepLabelStride.textContent = categoryLabel;
          if (sendClipboardBtnStride) sendClipboardBtnStride.disabled = false;
          setWorkflowStage("stride", "paste");
          setCopyPromptHighlight(false, "stride");
          setSendClipboardHighlight(true, "stride");
          setStrideStatus(`Prompt for ${categoryLabel} copied! Paste it into your LLM, then use "Send to Clipboard" to paste the response.`, "info");
        } catch (e) {
          console.error("Clipboard write failed:", e);
          showError("Could not copy to clipboard. " + (e && e.message || String(e)));
          setWorkflowStage("stride", "copy");
        }
      });
    }
    if (sendClipboardBtnStride) {
      sendClipboardBtnStride.addEventListener("click", async () => {
        if (!guided.enabled && !guidedModeSwitchStride?.checked) return;
        try {
          const txt = await navigator.clipboard.readText();
          if (!txt || !String(txt).trim()) {
            showError("Clipboard is empty.");
            return;
          }
          const threats = parseJsonFromText(txt);
          if (!Array.isArray(threats) || threats.length === 0) {
            showError("Could not parse threats from clipboard. Expected a JSON array of threats.");
            return;
          }
          const modelFull = window.currentThreatModel || null;
          if (!modelFull) {
            showError("Threat model not available.");
            return;
          }
          if (!Array.isArray(modelFull.threats)) {
            modelFull.threats = [];
          }
          modelFull.threats.push(...threats);
          if (typeof window.loadThreatModel === "function") {
            window.loadThreatModel(modelFull);
          }
          setSendClipboardHighlight(false, "stride");
          setWorkflowStage("stride", "idle");
          setStrideStatus(`Successfully added ${threats.length} threat(s) to the model!`, "success");
          showSuccess(`Added ${threats.length} threat(s) from external LLM.`);
        } catch (e) {
          showError("Failed to process clipboard content: " + (e && e.message || String(e)));
          setWorkflowStage("stride", "paste");
        }
      });
    }
    if (guidedResetBtnStride) {
      guidedResetBtnStride.addEventListener("click", () => {
        if (guidedModeSwitchStride) guidedModeSwitchStride.checked = false;
        if (guidedHelpStride) guidedHelpStride.classList.add("d-none");
        if (guidedStepLabelStride) guidedStepLabelStride.textContent = "\u2014";
        if (copyPromptBtnStride) copyPromptBtnStride.classList.add("d-none");
        if (sendClipboardBtnStride) sendClipboardBtnStride.classList.add("d-none");
        if (guidedResetBtnStride) guidedResetBtnStride.classList.add("d-none");
        if (analyzeSelectedBtn) analyzeSelectedBtn.classList.remove("d-none");
        if (analyzeAllStrideBtn) analyzeAllStrideBtn.classList.remove("d-none");
        setWorkflowStage("stride", "idle");
        setCopyPromptHighlight(false, "stride");
        setSendClipboardHighlight(false, "stride");
        setStrideStatus("", "info");
      });
    }
    window.addEventListener("attacktree:guided:start", (ev) => {
      try {
        const d = ev && ev.detail || {};
        const threatId = d.threatId;
        if (!guided.enabled) return;
        guided.attackTreeOnly = true;
        guided.attackTreeTargetThreatId = threatId;
        guided.sessionStarted = true;
        guided.stepIndex = 0;
        guided.promptCopied = false;
        setGuidedControlsVisible(true);
        guidedHelp.classList.remove("d-none");
        if (guidedHelpAtk) guidedHelpAtk.classList.add("d-none");
        guidedStepLabel.textContent = "Attack Tree";
        appDescription.value = "";
        appDescription.disabled = true;
        analyzeDescBtn.disabled = true;
        analyzeDescBtnText.textContent = "Apply Response";
        setAnalyzeBtnHighlight(false);
        setWorkflowStage("attack", "copy");
        setCopyPromptHighlight(false);
        setCopyPromptHighlight(true, "attack");
        setSendClipboardHighlight(false, "attack");
        try {
          if (llmPanelEl && window.bootstrap && window.bootstrap.Collapse) {
            const c = window.bootstrap.Collapse.getOrCreateInstance(llmPanelEl, { toggle: false });
            c.show();
          }
        } catch (_) {
        }
      } catch (e) {
        showError("Failed to start guided Attack Tree: " + (e && e.message || String(e)));
      }
    });
    window.addEventListener("killchain:guided:start", (ev) => {
      try {
        const d = ev && ev.detail || {};
        const threatId = d.threatId;
        if (!guided.enabled) return;
        guided.killChainOnly = true;
        guided.killChainTargetThreatId = threatId;
        guided.sessionStarted = true;
        guided.stepIndex = 0;
        guided.promptCopied = false;
        setGuidedControlsVisible(true);
        guidedHelp.classList.remove("d-none");
        if (guidedHelpAtk) guidedHelpAtk.classList.add("d-none");
        if (guidedHelpKC) guidedHelpKC.classList.add("d-none");
        guidedStepLabel.textContent = "Cyber Kill Chain";
        appDescription.value = "";
        appDescription.disabled = true;
        analyzeDescBtn.disabled = true;
        analyzeDescBtnText.textContent = "Apply Response";
        setAnalyzeBtnHighlight(false);
        setCopyPromptHighlight(true);
        setSendClipboardHighlight(false);
        try {
          if (llmPanelEl && window.bootstrap && window.bootstrap.Collapse) {
            const c = window.bootstrap.Collapse.getOrCreateInstance(llmPanelEl, { toggle: false });
            c.show();
          }
        } catch (_) {
        }
      } catch (e) {
        showError("Failed to start guided Kill Chain: " + (e && e.message || String(e)));
      }
    });
    function pollTaskStatus(taskId2) {
      if (currentPollInterval) clearInterval(currentPollInterval);
      currentPollInterval = setInterval(async () => {
        try {
          const response = await fetch(`/task_status/${taskId2}`);
          const data = await response.json();
          if (response.ok) {
            if (data.status === "completed") {
              clearInterval(currentPollInterval);
              currentPollInterval = null;
              const finishedContext = currentAnalysisContext || void 0;
              hideProgress(finishedContext);
              currentTaskId = null;
              currentAnalysisContext = null;
              const resultModel = data.result;
              if (finishedContext === "stride" && resultModel && typeof resultModel === "object") {
                completeStrideAnalysis(resultModel);
              } else {
                window.location.href = `/visualize/${taskId2}`;
              }
            } else if (data.status === "failed") {
              clearInterval(currentPollInterval);
              currentPollInterval = null;
              if (currentAnalysisContext === "stride") {
                setStrideControlsEnabled(true);
                const failedCats = pendingStrideCategories.length ? pendingStrideCategories.slice() : strideLabelsFromValues(getSelectedStrideCategories());
                failedCats.forEach((cat) => {
                  updateStrideProgress(cat, "Failed", '<i class="bi bi-x-circle-fill text-danger"></i>');
                });
                setStrideStatus(data.error || "Analysis failed.", "danger");
                pendingStrideCategories = [];
              }
              hideProgress(currentAnalysisContext || void 0);
              showError(data.error || "Analysis failed.");
              currentAnalysisContext = null;
              currentTaskId = null;
            } else if (data.status === "cancelled") {
              clearInterval(currentPollInterval);
              currentPollInterval = null;
              if (currentAnalysisContext === "stride") {
                setStrideControlsEnabled(true);
                const cancelledCats = pendingStrideCategories.length ? pendingStrideCategories.slice() : strideLabelsFromValues(getSelectedStrideCategories());
                cancelledCats.forEach((cat) => {
                  updateStrideProgress(cat, "Cancelled", '<i class="bi bi-dash-circle text-warning"></i>');
                });
                setStrideStatus("Analysis cancelled.", "warning");
                pendingStrideCategories = [];
              }
              hideProgress(currentAnalysisContext || void 0);
              showError("Analysis cancelled.");
              currentAnalysisContext = null;
              currentTaskId = null;
            }
          } else {
            clearInterval(currentPollInterval);
            currentPollInterval = null;
            hideProgress(currentAnalysisContext || void 0);
            showError(data.error || "Failed to check analysis status.");
            currentAnalysisContext = null;
            currentTaskId = null;
          }
        } catch (error) {
          clearInterval(currentPollInterval);
          currentPollInterval = null;
          hideProgress(currentAnalysisContext || void 0);
          const message = error && error.message ? error.message : String(error);
          showError("Error checking analysis status: " + message);
          currentAnalysisContext = null;
          currentTaskId = null;
        }
      }, 2e3);
    }
    function showProgress(options = {}) {
      const { context = null, title = DEFAULT_PROGRESS_TITLE, message = DEFAULT_LOADING_MESSAGE, showCancel = false } = options || {};
      if (typeof context === "string") {
        currentAnalysisContext = context;
        const target = LLM_TAB_TARGETS[context];
        if (target && typeof window !== "undefined" && window.setLlmIntegrationBusy) {
          try {
            window.setLlmIntegrationBusy(context, target);
          } catch (_) {
          }
        }
      }
      if (!analysisProgress) return;
      clearStatusHideTimeout();
      stopLoadingCelebration();
      analysisProgress.dataset.state = "progress";
      applyProgressTone(null);
      if (analysisProgressTitle) {
        analysisProgressTitle.textContent = title;
      }
      analysisProgress.classList.remove("d-none");
      if (cancelAnalysisBtn) {
        cancelAnalysisBtn.classList.toggle("d-none", !showCancel);
        cancelAnalysisBtn.disabled = !showCancel;
      }
      startMessageRotation();
      if (loadingMessage && typeof message === "string") {
        loadingMessage.textContent = message;
      }
    }
    function updateProgress(options = {}) {
      if (!analysisProgress || analysisProgress.classList.contains("d-none")) return;
      const { title, message, showCancel, tone } = options || {};
      if (typeof title === "string" && analysisProgressTitle) {
        analysisProgressTitle.textContent = title;
      }
      if (typeof message === "string" && loadingMessage) {
        loadingMessage.textContent = message;
      }
      if (typeof showCancel === "boolean" && cancelAnalysisBtn) {
        cancelAnalysisBtn.classList.toggle("d-none", !showCancel);
        cancelAnalysisBtn.disabled = !showCancel;
      }
      if (typeof tone === "string") {
        applyProgressTone(tone);
      }
    }
    function hideProgress(context = null) {
      const ctx = context || currentAnalysisContext || null;
      if (ctx) {
        const target = LLM_TAB_TARGETS[ctx];
        if (target && typeof window !== "undefined" && window.clearLlmIntegrationBusy) {
          try {
            window.clearLlmIntegrationBusy(ctx);
          } catch (_) {
          }
        }
        if (ctx === "stride") {
          if (analyzeSelectedBtn) analyzeSelectedBtn.disabled = false;
          if (analyzeAllStrideBtn) analyzeAllStrideBtn.disabled = false;
        }
      }
      if (!analysisProgress) return;
      if (context && currentAnalysisContext && context !== currentAnalysisContext) {
        return;
      }
      clearStatusHideTimeout();
      stopLoadingCelebration();
      analysisProgress.classList.add("d-none");
      analysisProgress.removeAttribute("data-state");
      applyProgressTone(null);
      if (cancelAnalysisBtn) {
        cancelAnalysisBtn.classList.add("d-none");
        cancelAnalysisBtn.disabled = true;
      }
      if (analysisProgressTitle) {
        analysisProgressTitle.textContent = DEFAULT_PROGRESS_TITLE;
      }
      stopMessageRotation();
      currentAnalysisContext = null;
    }
    function showStatusCard(options = {}) {
      const { context = null, title = DEFAULT_PROGRESS_TITLE, message = "", tone = "info", autoHide = false, celebrate = false } = options || {};
      clearStatusHideTimeout();
      if (context && typeof window !== "undefined" && window.clearLlmIntegrationBusy) {
        try {
          window.clearLlmIntegrationBusy(context);
        } catch (_) {
        }
      }
      currentAnalysisContext = null;
      if (!analysisProgress) return;
      analysisProgress.classList.remove("d-none");
      analysisProgress.dataset.state = "status";
      applyProgressTone(tone);
      if (analysisProgressTitle) {
        analysisProgressTitle.textContent = title || DEFAULT_PROGRESS_TITLE;
      }
      if (loadingMessage) {
        loadingMessage.textContent = typeof message === "string" ? message : "";
      }
      stopMessageRotation(false);
      if (tone === "success" && celebrate) {
        startLoadingCelebration();
      } else {
        stopLoadingCelebration();
      }
      if (cancelAnalysisBtn) {
        cancelAnalysisBtn.classList.add("d-none");
        cancelAnalysisBtn.disabled = true;
      }
      if (autoHide) {
        statusHideTimeout = setTimeout(() => {
          if (!analysisProgress || analysisProgress.dataset.state !== "status") return;
          hideProgress(context || void 0);
        }, 6e3);
      }
    }
    async function cancelCurrentAnalysis() {
      if (currentTaskId) {
        try {
          await fetch(`/cancel_task/${currentTaskId}`, { method: "POST" });
        } catch (_) {
        }
      }
      if (currentPollInterval) {
        clearInterval(currentPollInterval);
        currentPollInterval = null;
      }
      currentTaskId = null;
      hideProgress(currentAnalysisContext || void 0);
      showError("Analysis cancelled.");
      currentAnalysisContext = null;
    }
    try {
      if (typeof window !== "undefined") {
        window.showGlobalProgress = showProgress;
        window.hideGlobalProgress = hideProgress;
        window.updateGlobalProgress = updateProgress;
        window.displayGlobalStatus = showStatusCard;
        window.ensureGuidedPrompts = ensureGuidedPrompts;
        window.setWorkflowStage = setWorkflowStage;
        window.minifyPrompt = minifyPrompt;
        window.parseJsonFromText = parseJsonFromText;
      }
    } catch (_) {
    }
    if (cancelAnalysisBtn) cancelAnalysisBtn.addEventListener("click", cancelCurrentAnalysis);
    (function setupSettingsModal() {
      const providerSelect = document.getElementById("settingsProviderSelect");
      const baseUrlInput = document.getElementById("settingsBaseUrl");
      const baseUrlHelp = document.getElementById("settingsBaseUrlHelp");
      const modelInput = document.getElementById("settingsModelInput");
      const modelHelp = document.getElementById("settingsModelHelp");
      const modelOptions = document.getElementById("settingsModelOptions");
      const modelFavoritesList = document.getElementById("settingsModelFavorites");
      const addFavoriteBtn = document.getElementById("settingsAddFavorite");
      const removeFavoriteBtn = document.getElementById("settingsRemoveFavorite");
      const apiKeyInput = document.getElementById("settingsApiKey");
      const apiKeyHint = document.getElementById("settingsApiKeyHint");
      const toggleKeyBtn = document.getElementById("settingsToggleKey");
      const clearKeyBtn = document.getElementById("settingsClearKey");
      const temperatureInput = document.getElementById("settingsTemperature");
      const topPInput = document.getElementById("settingsTopP");
      const maxTokensInput = document.getElementById("settingsMaxTokens");
      const promptFramingSelect = document.getElementById("settingsPromptFraming");
      const promptFramingHelp = document.getElementById("settingsPromptFramingHelp");
      const saveBtn = document.getElementById("saveSettingsBtn");
      const err = document.getElementById("settingsError");
      const settingsModalEl = document.getElementById("settingsModal");
      const contextList = document.getElementById("settingsContextList");
      const contextDescription = document.getElementById("settingsContextDescription");
      const projectsDirInput = document.getElementById("settingsProjectsDir");
      const projectsDirOptions = document.getElementById("settingsProjectsDirOptions");
      const projectsUseDefaultBtn = document.getElementById("settingsProjectsUseDefault");
      const projectsDirHelp = document.getElementById("settingsProjectsDirHelp");
      const projectsDirStatus = document.getElementById("settingsProjectsDirStatus");
      const llmHistoryToggle = document.getElementById("settingsLlmHistoryToggle");
      const backupToggle = document.getElementById("settingsBackupToggle");
      const backupDirInput = document.getElementById("settingsBackupDir");
      const backupDirOptions = document.getElementById("settingsBackupDirOptions");
      const backupTimeInput = document.getElementById("settingsBackupTime");
      const backupRunBtn = document.getElementById("settingsBackupRunNow");
      const backupStatusEl = document.getElementById("settingsBackupStatus");
      const backupErrorEl = document.getElementById("settingsBackupError");
      if (!settingsModalEl) return;
      let providerMeta = [];
      let secureStorage = true;
      let contextsMeta = [];
      let contextConfigs = {};
      let contextStates = {};
      let storedApiKeys = {};
      let providerDefaults = {};
      let providerFavorites = {};
      let activeContext = "default";
      let projectsDefaultDir = "";
      let projectsResolvedDir = "";
      let projectsResolvedExists = false;
      let backupConfig = { enabled: false, directory: "", time: "02:00", history: [] };
      let backupOptions = [];
      let backupStatusSnapshot = {};
      let promptFramingCatalog = [];
      function setErr(msg) {
        if (!err) return;
        if (msg) {
          err.textContent = String(msg);
          err.classList.remove("d-none");
        } else {
          err.textContent = "";
          err.classList.add("d-none");
        }
      }
      function updatePromptFramingHelp(value) {
        if (!promptFramingHelp) return;
        const option = promptFramingCatalog.find((opt) => opt && opt.id === value);
        if (option && option.description) {
          promptFramingHelp.textContent = option.description;
        } else {
          promptFramingHelp.textContent = "Choose how system prompts frame the model before each request.";
        }
      }
      function formatLocalTimestamp(value) {
        if (!value) return null;
        try {
          const dt = new Date(value);
          if (!Number.isNaN(dt.getTime())) {
            return dt.toLocaleString();
          }
        } catch (_err) {
        }
        return typeof value === "string" ? value : null;
      }
      function renderBackupOptions() {
        if (!backupDirOptions) return;
        backupDirOptions.innerHTML = "";
        (backupOptions || []).forEach((val) => {
          if (typeof val !== "string") return;
          const trimmed = val.trim();
          if (!trimmed) return;
          const opt = document.createElement("option");
          opt.value = trimmed;
          backupDirOptions.appendChild(opt);
        });
      }
      function ensureBackupOption(value) {
        if (typeof value !== "string") return;
        const trimmed = value.trim();
        if (!trimmed) return;
        if (!Array.isArray(backupOptions)) backupOptions = [];
        if (!backupOptions.includes(trimmed)) {
          backupOptions.push(trimmed);
          renderBackupOptions();
        }
      }
      function ensureBackupHistoryEntry(value) {
        if (typeof value !== "string") return;
        const trimmed = value.trim();
        if (!trimmed) return;
        if (!Array.isArray(backupConfig.history)) backupConfig.history = [];
        if (!backupConfig.history.includes(trimmed)) {
          backupConfig.history.unshift(trimmed);
          backupConfig.history = backupConfig.history.slice(0, 10);
        }
      }
      function updateBackupStatusDisplay(statusData) {
        if (!backupStatusEl) return;
        const status = statusData && typeof statusData === "object" ? statusData : {};
        if (status && status.status && typeof status.status === "object") {
          backupStatusSnapshot = status.status;
        } else {
          backupStatusSnapshot = status;
        }
        const snapshot = backupStatusSnapshot || {};
        const messages = [];
        if (backupToggle && !backupToggle.checked) {
          messages.push("Automatic backups disabled.");
        } else if (snapshot.nextRun) {
          const next = formatLocalTimestamp(snapshot.nextRun);
          if (next) messages.push(`Next run: ${next}`);
        }
        if (snapshot.running) {
          messages.push("Backup in progress\u2026");
        }
        if (snapshot.lastSuccess) {
          const last = formatLocalTimestamp(snapshot.lastSuccess);
          if (last) messages.push(`Last success: ${last}`);
        }
        if (snapshot.lastError) {
          messages.push(`Last error: ${snapshot.lastError}`);
        }
        const lastResult = snapshot.lastResult || {};
        if (lastResult && typeof lastResult === "object") {
          const filename = typeof lastResult.filename === "string" && lastResult.filename.trim() ? lastResult.filename.trim() : typeof lastResult.path === "string" ? lastResult.path.split(/[\\/]/).pop() : "";
          if (filename) {
            messages.push(`Last file: ${filename}`);
          }
        }
        if (messages.length === 0) {
          messages.push("No backups have been run yet.");
        }
        backupStatusEl.textContent = messages.join(" \u2022 ");
      }
      function updateProjectsStatus() {
        if (!projectsDirStatus) return;
        const value = projectsDirInput ? projectsDirInput.value.trim() : "";
        function isAppxVirtualizedPath(p) {
          if (typeof p !== "string" || !p) return false;
          const s = p.replace(/\\/g, "/").toLowerCase();
          return s.includes("/packages/pythonsoftwarefoundation.python") && s.includes("/localcache/roaming");
        }
        let msg = "";
        if (!value) {
          msg = projectsDefaultDir ? `Using default folder: ${projectsDefaultDir}` : "Using default projects folder.";
        } else if (value === projectsResolvedDir) {
          msg = projectsResolvedExists ? "Current folder is available." : "Folder will be created when saving a project.";
        } else {
          msg = "Folder will be created if it does not already exist.";
        }
        const warn = isAppxVirtualizedPath(projectsResolvedDir || value);
        projectsDirStatus.textContent = warn ? `${msg}  Warning: path appears to be sandboxed by Microsoft Store Python (LocalCache\\Roaming). Consider using C:\\Users\\<your user>\\medicalArrows\\projects or a non-Store Python.` : msg;
        try {
          projectsDirStatus.classList.toggle("text-warning", !!warn);
        } catch (_) {
        }
        if (projectsDirHelp) {
          const baseHelp = "Specify where newly saved threat models should be stored.";
          projectsDirHelp.textContent = warn ? `${baseHelp} Note: current path looks virtualized (LocalCache\\Roaming). Recommended: C:\\Users\\<your user>\\medicalArrows\\projects.` : baseHelp;
        }
      }
      function parseOptionalFloat(value) {
        if (value === null || value === void 0) return void 0;
        if (typeof value === "number" && Number.isFinite(value)) return value;
        if (typeof value === "string") {
          const trimmed = value.trim();
          if (!trimmed) return void 0;
          const parsed = Number(trimmed);
          if (Number.isFinite(parsed)) return parsed;
        }
        return void 0;
      }
      function parseOptionalInt(value) {
        const parsed = parseOptionalFloat(value);
        if (parsed === void 0) return void 0;
        const rounded = Math.round(parsed);
        return Number.isFinite(rounded) ? rounded : void 0;
      }
      function providerInfo(id) {
        return providerMeta.find((p) => (p && p.id) === id) || null;
      }
      function normalizeFavorites(list) {
        if (!Array.isArray(list)) return [];
        const seen = /* @__PURE__ */ new Set();
        const out = [];
        list.forEach((item) => {
          if (typeof item !== "string") return;
          const trimmed = item.trim();
          if (!trimmed || seen.has(trimmed)) return;
          seen.add(trimmed);
          out.push(trimmed);
        });
        return out;
      }
      function hasOverride(rawCfg, key) {
        return !!(rawCfg && Object.prototype.hasOwnProperty.call(rawCfg, key));
      }
      const optionalNumericKeys = ["temperature", "topP", "maxTokens"];
      function pruneOptionalOverrides(targetCfg, rawCfg) {
        if (!targetCfg) return;
        optionalNumericKeys.forEach((key) => {
          if (!hasOverride(rawCfg, key)) {
            delete targetCfg[key];
          }
        });
      }
      function favoritesFor(providerId) {
        if (!providerId) return [];
        const existing = providerFavorites[providerId];
        if (Array.isArray(existing)) return existing;
        providerFavorites[providerId] = [];
        return providerFavorites[providerId];
      }
      function getActiveProviderId() {
        if (!providerSelect) return "";
        return (providerSelect.value || "").trim().toLowerCase();
      }
      function syncFavoriteOptions(providerId) {
        if (!modelOptions) return;
        const favorites = providerId ? favoritesFor(providerId) : [];
        const favoriteSet = new Set(favorites);
        Array.from(modelOptions.querySelectorAll('option[data-favorite="1"]') || []).forEach((opt) => {
          if (!favoriteSet.has(opt.value)) opt.remove();
        });
        favorites.forEach((val) => {
          if (!val) return;
          const exists = Array.from(modelOptions.options || []).some((opt2) => opt2.value === val);
          if (exists) return;
          const opt = document.createElement("option");
          opt.value = val;
          opt.dataset.favorite = "1";
          modelOptions.appendChild(opt);
        });
      }
      function updateFavoriteControlsState(providerId) {
        const hasProvider = !!providerId;
        if (addFavoriteBtn) {
          addFavoriteBtn.disabled = !hasProvider;
        }
        if (removeFavoriteBtn) {
          const hasSelection = !!(modelFavoritesList && modelFavoritesList.value);
          removeFavoriteBtn.disabled = !hasProvider || !hasSelection;
        }
      }
      function renderFavorites(providerId) {
        if (!modelFavoritesList) return;
        const favorites = providerId ? favoritesFor(providerId).slice() : [];
        const previous = modelFavoritesList.value;
        modelFavoritesList.innerHTML = "";
        favorites.forEach((val) => {
          const opt = document.createElement("option");
          opt.value = val;
          opt.textContent = val;
          modelFavoritesList.appendChild(opt);
        });
        if (previous && favorites.includes(previous)) {
          modelFavoritesList.value = previous;
        } else if (favorites.length > 0) {
          modelFavoritesList.selectedIndex = 0;
        } else {
          modelFavoritesList.selectedIndex = -1;
        }
        modelFavoritesList.disabled = favorites.length === 0;
        if (modelFavoritesList.disabled) {
          modelFavoritesList.blur();
        }
        updateFavoriteControlsState(providerId);
        syncFavoriteOptions(providerId);
      }
      function ensureContext(id) {
        if (!contextConfigs[id]) contextConfigs[id] = {};
        return contextConfigs[id];
      }
      function ensureState(id) {
        if (!contextStates[id]) contextStates[id] = { hasStoredKey: false, keyDirty: false, pendingKey: "" };
        return contextStates[id];
      }
      function markApiKeyClean(stored) {
        const state = ensureState(activeContext);
        state.hasStoredKey = !!stored;
        state.keyDirty = false;
        state.pendingKey = "";
        if (!apiKeyInput) return;
        apiKeyInput.value = "";
        apiKeyInput.placeholder = stored ? "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" : "";
        apiKeyInput.dataset.stored = stored ? "1" : "0";
        apiKeyInput.dataset.dirty = "0";
        if (apiKeyHint) {
          const providerId = providerSelect ? (providerSelect.value || "").toLowerCase() : "";
          const info = providerInfo(providerId) || {};
          if (!secureStorage) {
            apiKeyHint.textContent = "Secure storage unavailable. API keys cannot be saved.";
          } else if (info && info.requiresApiKey) {
            apiKeyHint.textContent = stored ? "API key stored securely. Leave blank to keep it." : "API keys are stored securely on this device.";
          } else {
            apiKeyHint.textContent = "API key not required for this provider.";
          }
        }
      }
      function markApiKeyDirty() {
        if (!apiKeyInput) return;
        const state = ensureState(activeContext);
        const val = apiKeyInput.value ? apiKeyInput.value.trim() : "";
        state.keyDirty = true;
        state.pendingKey = val;
        apiKeyInput.dataset.dirty = "1";
        apiKeyInput.dataset.stored = state.hasStoredKey ? "1" : "0";
        if (apiKeyHint) {
          if (!secureStorage) {
            apiKeyHint.textContent = "Secure storage unavailable. API keys cannot be saved.";
          } else {
            apiKeyHint.textContent = "Provide a new API key or leave blank to clear it.";
          }
        }
      }
      async function fetchModels(provider) {
        if (!modelOptions || !provider) return;
        try {
          modelOptions.innerHTML = "";
          const res = await fetch(`/models?provider=${encodeURIComponent(provider)}`);
          const data = await res.json();
          const models = data && Array.isArray(data.models) ? data.models : [];
          models.forEach((item) => {
            const value = item.value || item.label || "";
            if (!value) return;
            const opt = document.createElement("option");
            opt.value = value;
            modelOptions.appendChild(opt);
          });
          if (models.length === 0 && modelHelp) {
            modelHelp.textContent = "No models discovered. Enter the identifier manually.";
          }
        } catch (_) {
          if (modelHelp) {
            modelHelp.textContent = "Failed to load model list; enter the identifier manually.";
          }
        } finally {
          syncFavoriteOptions(provider);
        }
      }
      function updateProviderUI(providerId, cfg, preserveInputs) {
        const info = providerInfo(providerId) || {};
        const defaults = providerDefaults[providerId] || {};
        const effectiveCfg = Object.assign({}, defaults, cfg || {});
        if (providerSelect) {
          providerSelect.value = providerId || "";
        }
        if (baseUrlInput) {
          baseUrlInput.dataset.currentProvider = providerId || "";
          const defaultBase = info.defaultBaseUrl || "";
          baseUrlInput.placeholder = defaultBase || "https://...";
          if (!preserveInputs) {
            const userBase = cfg && typeof cfg.baseUrl === "string" && cfg.baseUrl ? cfg.baseUrl : "";
            baseUrlInput.value = userBase;
          }
          if (baseUrlHelp) {
            baseUrlHelp.textContent = defaultBase ? `Default: ${defaultBase}` : "Specify the endpoint for this provider.";
          }
        }
        if (modelInput) {
          modelInput.dataset.currentProvider = providerId || "";
          const defaultModel = info.defaultModel || "";
          modelInput.placeholder = defaultModel || "Model identifier";
          if (!preserveInputs) {
            const userModel = cfg && typeof cfg.model === "string" && cfg.model ? cfg.model : "";
            modelInput.value = userModel;
          }
        }
        if (modelHelp) {
          if (info.supportsModelListing) {
            modelHelp.textContent = "Choose from detected models or type the identifier manually.";
          } else {
            modelHelp.textContent = "Enter the exact model identifier for this provider.";
          }
        }
        const globalDefaults = contextConfigs && contextConfigs.default ? contextConfigs.default : {};
        if (temperatureInput) {
          const userTemp = cfg && typeof cfg.temperature === "number" ? cfg.temperature : void 0;
          if (!preserveInputs) {
            temperatureInput.value = userTemp === void 0 ? "" : String(userTemp);
          }
          const providerTemp = parseOptionalFloat(defaults.temperature);
          const fallbackTemp = providerTemp !== void 0 ? providerTemp : parseOptionalFloat(globalDefaults.temperature) ?? 0.7;
          temperatureInput.placeholder = fallbackTemp !== void 0 ? String(fallbackTemp) : "-";
        }
        if (topPInput) {
          const userTopP = cfg && typeof cfg.topP === "number" ? cfg.topP : void 0;
          if (!preserveInputs) {
            topPInput.value = userTopP === void 0 ? "" : String(userTopP);
          }
          const providerTopP = parseOptionalFloat(defaults.topP);
          const fallbackTopP = providerTopP !== void 0 ? providerTopP : parseOptionalFloat(globalDefaults.topP);
          topPInput.placeholder = fallbackTopP !== void 0 ? String(fallbackTopP) : "-";
        }
        if (maxTokensInput) {
          const userMax = cfg && typeof cfg.maxTokens === "number" ? cfg.maxTokens : void 0;
          if (!preserveInputs) {
            maxTokensInput.value = userMax === void 0 ? "" : String(userMax);
          }
          const providerMax = parseOptionalInt(defaults.maxTokens);
          const fallbackMax = providerMax !== void 0 ? providerMax : parseOptionalInt(globalDefaults.maxTokens);
          maxTokensInput.placeholder = fallbackMax !== void 0 ? String(fallbackMax) : "-";
        }
        if (promptFramingSelect) {
          const effectiveFraming = effectiveCfg && typeof effectiveCfg.promptFraming === "string" && effectiveCfg.promptFraming ? effectiveCfg.promptFraming : "expert";
          if (!preserveInputs) {
            promptFramingSelect.value = effectiveFraming;
          }
          if (!promptFramingSelect.value) {
            promptFramingSelect.value = effectiveFraming;
          }
          updatePromptFramingHelp(promptFramingSelect.value || effectiveFraming);
        }
        if (apiKeyHint) {
          if (info.requiresApiKey) {
            if (!secureStorage) {
              apiKeyHint.textContent = "Secure storage unavailable. API keys cannot be saved.";
            } else {
              apiKeyHint.textContent = "API keys are stored securely on this device.";
            }
          } else {
            apiKeyHint.textContent = "API key not required for this provider.";
          }
        }
        if (modelOptions) {
          modelOptions.innerHTML = "";
        }
        renderFavorites(providerId);
        if (info.supportsModelListing) {
          fetchModels(providerId);
        } else {
          syncFavoriteOptions(providerId);
        }
      }
      function renderContextList() {
        if (!contextList) return;
        contextList.innerHTML = "";
        contextsMeta.forEach((meta) => {
          if (!meta || !meta.id) return;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "list-group-item list-group-item-action";
          if (meta.id === activeContext) btn.classList.add("active");
          btn.textContent = meta.label || meta.id;
          btn.dataset.contextId = meta.id;
          btn.addEventListener("click", () => {
            const id = btn.dataset.contextId;
            if (id) switchContext(id);
          });
          contextList.appendChild(btn);
        });
      }
      function updateContextDescription() {
        if (!contextDescription) return;
        const meta = contextsMeta.find((item) => item && item.id === activeContext);
        contextDescription.textContent = meta && meta.description ? meta.description : "";
      }
      function applyActiveContext() {
        const cfg = ensureContext(activeContext);
        const providerId = (cfg.provider || providerMeta[0] && providerMeta[0].id || "").toLowerCase();
        updateProviderUI(providerId, cfg, false);
        const state = ensureState(activeContext);
        if (state.keyDirty) {
          if (apiKeyInput) {
            apiKeyInput.value = state.pendingKey || "";
            apiKeyInput.dataset.dirty = "1";
            apiKeyInput.dataset.stored = state.hasStoredKey ? "1" : "0";
          }
          if (apiKeyHint) {
            if (!secureStorage) {
              apiKeyHint.textContent = "Secure storage unavailable. API keys cannot be saved.";
            } else {
              apiKeyHint.textContent = "Provide a new API key or leave blank to clear it.";
            }
          }
        } else {
          markApiKeyClean(state.hasStoredKey);
        }
        updateContextDescription();
      }
      function storeActiveConfig() {
        const cfg = ensureContext(activeContext);
        if (providerSelect) {
          const id = providerSelect.value ? providerSelect.value.trim().toLowerCase() : "";
          if (id) cfg.provider = id;
          else delete cfg.provider;
        }
        if (baseUrlInput) {
          const val = baseUrlInput.value ? baseUrlInput.value.trim() : "";
          if (val) cfg.baseUrl = val;
          else delete cfg.baseUrl;
        }
        if (modelInput) {
          const val = modelInput.value ? modelInput.value.trim() : "";
          if (val) cfg.model = val;
          else delete cfg.model;
        }
        if (temperatureInput) {
          const tempVal = parseOptionalFloat(temperatureInput.value);
          if (tempVal !== void 0) cfg.temperature = tempVal;
          else delete cfg.temperature;
        }
        if (topPInput) {
          const topVal = parseOptionalFloat(topPInput.value);
          if (topVal !== void 0) cfg.topP = topVal;
          else delete cfg.topP;
        }
        if (maxTokensInput) {
          const maxVal = parseOptionalInt(maxTokensInput.value);
          if (maxVal !== void 0) cfg.maxTokens = maxVal;
          else delete cfg.maxTokens;
        }
        if (promptFramingSelect) {
          const val = promptFramingSelect.value ? promptFramingSelect.value.trim() : "";
          if (val) {
            cfg.promptFraming = val;
          } else {
            delete cfg.promptFraming;
          }
        }
        const prov = cfg.provider || "";
        if (prov) {
          const entry = Object.assign({}, providerDefaults[prov] || {});
          if (cfg.baseUrl) {
            entry.baseUrl = cfg.baseUrl;
          } else {
            delete entry.baseUrl;
          }
          if (cfg.model) {
            entry.model = cfg.model;
          } else {
            delete entry.model;
          }
          if (cfg.temperature !== void 0) {
            entry.temperature = cfg.temperature;
          } else {
            delete entry.temperature;
          }
          if (cfg.topP !== void 0) {
            entry.topP = cfg.topP;
          } else {
            delete entry.topP;
          }
          if (cfg.maxTokens !== void 0) {
            entry.maxTokens = cfg.maxTokens;
          } else {
            delete entry.maxTokens;
          }
          entry.provider = prov;
          providerDefaults[prov] = entry;
          if (!Array.isArray(providerFavorites[prov])) providerFavorites[prov] = [];
        }
      }
      function switchContext(id) {
        if (!id || id === activeContext) return;
        storeActiveConfig();
        activeContext = id;
        renderContextList();
        applyActiveContext();
      }
      function normalizeConfig(raw) {
        const out = {};
        let hasApiKey = false;
        let favorites = [];
        if (raw && typeof raw === "object") {
          if (raw.provider) {
            const providerId = String(raw.provider).toLowerCase().trim();
            if (providerId) out.provider = providerId;
          }
          const base = raw.baseUrl || raw.base_url;
          if (typeof base === "string") {
            const trimmedBase = base.trim();
            if (trimmedBase) out.baseUrl = trimmedBase;
          }
          if (typeof raw.model === "string") {
            const trimmedModel = raw.model.trim();
            if (trimmedModel) out.model = trimmedModel;
          }
          if (raw.temperature !== void 0) {
            const tempVal = parseOptionalFloat(raw.temperature);
            if (tempVal !== void 0) out.temperature = tempVal;
          }
          if (raw.topP !== void 0) {
            const topVal = parseOptionalFloat(raw.topP);
            if (topVal !== void 0) out.topP = topVal;
          }
          if (raw.maxTokens !== void 0) {
            const maxTokensVal = parseOptionalInt(raw.maxTokens);
            if (maxTokensVal !== void 0) out.maxTokens = maxTokensVal;
          }
          if (typeof raw.promptFraming === "string") {
            const framingVal = raw.promptFraming.trim();
            if (framingVal) out.promptFraming = framingVal;
          }
          if (raw.hasApiKey) {
            hasApiKey = !!raw.hasApiKey;
          }
          if (Array.isArray(raw.favorites)) {
            favorites = normalizeFavorites(raw.favorites);
          }
        }
        return { config: out, hasApiKey, favorites };
      }
      async function loadSettings() {
        try {
          setErr("");
          const res = await fetch("/settings");
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || "Failed to load settings");
          }
          secureStorage = !!data.secureStorage;
          providerMeta = Array.isArray(data.availableProviders) ? data.availableProviders : [];
          contextsMeta = Array.isArray(data.llmContexts) ? data.llmContexts : [];
          if (!contextsMeta.find((meta) => meta && meta.id === "default")) {
            contextsMeta.unshift({ id: "default", label: "Default (All Tabs)", description: "Used when a dedicated configuration is not set for a tab." });
          }
          storedApiKeys = data.llm && typeof data.llm === "object" && data.llm.storedApiKeys && typeof data.llm.storedApiKeys === "object" ? data.llm.storedApiKeys : {};
          if (providerSelect) {
            providerSelect.innerHTML = "";
            providerMeta.forEach((info) => {
              if (!info || !info.id) return;
              const opt = document.createElement("option");
              opt.value = info.id;
              opt.textContent = info.label || info.id;
              providerSelect.appendChild(opt);
            });
          }
          const llm = data && data.llm && typeof data.llm === "object" ? data.llm : {};
          const rawDefaultConfig = normalizeConfig(llm.rawDefault || {}).config || {};
          const contextsRaw = llm.rawContexts && typeof llm.rawContexts === "object" ? llm.rawContexts : {};
          promptFramingCatalog = Array.isArray(llm.framingOptions) ? llm.framingOptions.slice() : [];
          if (!promptFramingCatalog.some((opt) => opt && opt.id === "expert")) {
            promptFramingCatalog.unshift({
              id: "expert",
              label: "Expert guidance (default)",
              description: "Use the standard expert instruction that shipped with MedicalArrow."
            });
          }
          if (promptFramingSelect) {
            promptFramingSelect.innerHTML = "";
            promptFramingCatalog.forEach((opt) => {
              if (!opt || !opt.id) return;
              const optionEl = document.createElement("option");
              optionEl.value = opt.id;
              optionEl.textContent = opt.label || opt.id;
              promptFramingSelect.appendChild(optionEl);
            });
            updatePromptFramingHelp(promptFramingSelect.value || "expert");
          }
          providerDefaults = {};
          providerFavorites = {};
          const loggingCfg = data && typeof data.logging === "object" ? data.logging : {};
          if (llmHistoryToggle) {
            if (loggingCfg && Object.prototype.hasOwnProperty.call(loggingCfg, "llmHistory")) {
              llmHistoryToggle.checked = !!loggingCfg.llmHistory;
            } else {
              llmHistoryToggle.checked = true;
            }
          }
          const defaultNorm = normalizeConfig(llm.default || llm);
          const providersRaw = llm.providers && typeof llm.providers === "object" ? llm.providers : {};
          Object.keys(providersRaw).forEach((pid) => {
            const rawCfg = providersRaw[pid];
            if (!rawCfg || typeof rawCfg !== "object") return;
            const norm = normalizeConfig(Object.assign({ provider: pid }, rawCfg));
            if (norm && norm.config && norm.config.provider) {
              providerDefaults[norm.config.provider] = norm.config;
              providerFavorites[norm.config.provider] = Array.isArray(norm.favorites) ? norm.favorites.slice() : [];
            }
          });
          if (defaultNorm && defaultNorm.config && defaultNorm.config.provider) {
            const pid = defaultNorm.config.provider;
            providerDefaults[pid] = Object.assign({}, providerDefaults[pid] || {}, defaultNorm.config);
            if (Array.isArray(defaultNorm.favorites) && defaultNorm.favorites.length) {
              providerFavorites[pid] = defaultNorm.favorites.slice();
            } else if (!Array.isArray(providerFavorites[pid])) {
              providerFavorites[pid] = [];
            }
          }
          contextConfigs = { default: defaultNorm.config };
          pruneOptionalOverrides(contextConfigs.default, rawDefaultConfig);
          contextStates = { default: { hasStoredKey: !!defaultNorm.hasApiKey, keyDirty: false, pendingKey: "" } };
          const contexts = llm.contexts && typeof llm.contexts === "object" ? llm.contexts : {};
          Object.keys(contexts).forEach((id) => {
            if (!contextsMeta.find((meta) => meta && meta.id === id)) {
              contextsMeta.push({ id, label: id, description: "" });
            }
          });
          contextsMeta.forEach((meta) => {
            if (!meta || !meta.id || meta.id === "default") return;
            const norm = normalizeConfig(contexts[meta.id] || llm.default || llm);
            contextConfigs[meta.id] = norm.config;
            const rawNorm = normalizeConfig(contextsRaw && contextsRaw[meta.id] || {});
            pruneOptionalOverrides(contextConfigs[meta.id], rawNorm.config);
            if (norm && norm.config && norm.config.provider) {
              const pid = norm.config.provider;
              providerDefaults[pid] = Object.assign({}, providerDefaults[pid] || {}, norm.config);
              if (!Array.isArray(providerFavorites[pid])) providerFavorites[pid] = [];
            }
            contextStates[meta.id] = { hasStoredKey: !!norm.hasApiKey, keyDirty: false, pendingKey: "" };
          });
          Object.keys(providerDefaults).forEach((pid) => {
            if (!Array.isArray(providerFavorites[pid])) providerFavorites[pid] = [];
          });
          contextsMeta.forEach((meta) => {
            if (!meta || !meta.id) return;
            ensureContext(meta.id);
            ensureState(meta.id);
          });
          const projects = data && typeof data.projects === "object" ? data.projects : {};
          projectsDefaultDir = typeof projects.defaultDirectory === "string" && projects.defaultDirectory.trim() ? projects.defaultDirectory.trim() : "";
          projectsResolvedDir = typeof projects.directory === "string" && projects.directory.trim() ? projects.directory.trim() : "";
          projectsResolvedExists = !!projects.exists;
          if (projectsDirInput) {
            projectsDirInput.value = projectsResolvedDir || "";
            projectsDirInput.dataset.defaultDir = projectsDefaultDir;
          }
          if (projectsDirOptions) {
            projectsDirOptions.innerHTML = "";
            const opts = Array.isArray(projects.options) ? projects.options : [];
            opts.forEach((val) => {
              if (!val || typeof val !== "string") return;
              const trimmed = val.trim();
              if (!trimmed) return;
              const opt = document.createElement("option");
              opt.value = trimmed;
              projectsDirOptions.appendChild(opt);
            });
          }
          if (projectsDirHelp) {
            let helpMsg = "Specify where newly saved threat models should be stored.";
            if (projectsDefaultDir) {
              helpMsg += ` Default: ${projectsDefaultDir}`;
            }
            projectsDirHelp.textContent = helpMsg;
          }
          updateProjectsStatus();
          const backups = data && typeof data.backups === "object" ? data.backups : {};
          backupConfig = {
            enabled: !!backups.enabled,
            directory: typeof backups.directory === "string" ? backups.directory : "",
            time: typeof backups.time === "string" && backups.time ? backups.time : "02:00",
            history: Array.isArray(backups.history) ? backups.history.filter((val) => typeof val === "string" && val.trim()).map((val) => val.trim()).slice(0, 10) : []
          };
          if (backupToggle) {
            backupToggle.checked = !!backupConfig.enabled;
          }
          if (backupDirInput) {
            backupDirInput.value = backupConfig.directory || "";
          }
          if (backupTimeInput) {
            backupTimeInput.value = backupConfig.time || "02:00";
          }
          const optionCandidates = [];
          if (Array.isArray(backups.options)) optionCandidates.push(...backups.options);
          ["directory", "resolvedDirectory", "defaultDirectory"].forEach((key) => {
            const val = backups[key];
            if (typeof val === "string") optionCandidates.push(val);
          });
          backupOptions = [];
          const seenOptions = /* @__PURE__ */ new Set();
          optionCandidates.forEach((val) => {
            if (typeof val !== "string") return;
            const trimmed = val.trim();
            if (!trimmed || seenOptions.has(trimmed)) return;
            seenOptions.add(trimmed);
            backupOptions.push(trimmed);
          });
          renderBackupOptions();
          updateBackupStatusDisplay(backups);
          if (backupErrorEl) {
            backupErrorEl.textContent = "";
            backupErrorEl.classList.add("d-none");
          }
          activeContext = "default";
          renderContextList();
          applyActiveContext();
          if (!secureStorage && apiKeyHint) {
            apiKeyHint.textContent = "Secure storage unavailable. API keys cannot be saved.";
          }
        } catch (e) {
          setErr(e && e.message ? e.message : String(e));
        }
      }
      if (providerSelect) {
        providerSelect.addEventListener("change", () => {
          const id = (providerSelect.value || "").toLowerCase();
          const cfg = ensureContext(activeContext);
          const prevProvider = cfg.provider || "";
          if (prevProvider) {
            const prevEntry = Object.assign({}, providerDefaults[prevProvider] || {});
            if (baseUrlInput) {
              const prevBase = baseUrlInput.value ? baseUrlInput.value.trim() : "";
              if (prevBase) {
                prevEntry.baseUrl = prevBase;
              } else {
                delete prevEntry.baseUrl;
              }
            }
            if (modelInput) {
              const prevModel = modelInput.value ? modelInput.value.trim() : "";
              if (prevModel) {
                prevEntry.model = prevModel;
              } else {
                delete prevEntry.model;
              }
            }
            if (temperatureInput) {
              const prevTemp = parseOptionalFloat(temperatureInput.value);
              if (prevTemp !== void 0) {
                prevEntry.temperature = prevTemp;
              } else {
                delete prevEntry.temperature;
              }
            } else if (cfg.temperature !== void 0) {
              prevEntry.temperature = cfg.temperature;
            } else {
              delete prevEntry.temperature;
            }
            if (topPInput) {
              const prevTop = parseOptionalFloat(topPInput.value);
              if (prevTop !== void 0) {
                prevEntry.topP = prevTop;
              } else {
                delete prevEntry.topP;
              }
            } else if (cfg.topP !== void 0) {
              prevEntry.topP = cfg.topP;
            } else {
              delete prevEntry.topP;
            }
            if (maxTokensInput) {
              const prevMax = parseOptionalInt(maxTokensInput.value);
              if (prevMax !== void 0) {
                prevEntry.maxTokens = prevMax;
              } else {
                delete prevEntry.maxTokens;
              }
            } else if (cfg.maxTokens !== void 0) {
              prevEntry.maxTokens = cfg.maxTokens;
            } else {
              delete prevEntry.maxTokens;
            }
            prevEntry.provider = prevProvider;
            providerDefaults[prevProvider] = prevEntry;
          }
          if (id) cfg.provider = id;
          else delete cfg.provider;
          const info = providerInfo(id) || {};
          const entry = Object.assign({}, providerDefaults[id] || {});
          if (!entry.baseUrl && info.defaultBaseUrl) {
            entry.baseUrl = info.defaultBaseUrl;
          }
          if (!entry.model && info.defaultModel) {
            entry.model = info.defaultModel;
          }
          if (id) {
            entry.provider = id;
            providerDefaults[id] = entry;
            if (!Array.isArray(providerFavorites[id])) providerFavorites[id] = [];
          }
          if (entry.baseUrl) {
            cfg.baseUrl = entry.baseUrl;
          } else {
            delete cfg.baseUrl;
          }
          if (entry.model) {
            cfg.model = entry.model;
          } else {
            delete cfg.model;
          }
          if (entry.temperature !== void 0) {
            cfg.temperature = entry.temperature;
          } else {
            delete cfg.temperature;
          }
          if (entry.topP !== void 0) {
            cfg.topP = entry.topP;
          } else {
            delete cfg.topP;
          }
          if (entry.maxTokens !== void 0) {
            cfg.maxTokens = entry.maxTokens;
          } else {
            delete cfg.maxTokens;
          }
          const state = ensureState(activeContext);
          state.hasStoredKey = !!storedApiKeys[id];
          state.keyDirty = false;
          state.pendingKey = "";
          updateProviderUI(id, cfg, false);
          markApiKeyClean(state.hasStoredKey);
        });
      }
      if (apiKeyInput) {
        apiKeyInput.addEventListener("input", markApiKeyDirty);
      }
      if (toggleKeyBtn && apiKeyInput) {
        toggleKeyBtn.addEventListener("click", () => {
          const isPassword = apiKeyInput.type === "password";
          apiKeyInput.type = isPassword ? "text" : "password";
          const icon = toggleKeyBtn.querySelector("i");
          if (icon) {
            icon.classList.toggle("bi-eye", !isPassword);
            icon.classList.toggle("bi-eye-slash", isPassword);
          }
        });
      }
      if (clearKeyBtn) {
        clearKeyBtn.addEventListener("click", () => {
          if (!apiKeyInput) return;
          apiKeyInput.value = "";
          markApiKeyDirty();
        });
      }
      if (projectsDirInput) {
        projectsDirInput.addEventListener("input", updateProjectsStatus);
        projectsDirInput.addEventListener("change", updateProjectsStatus);
      }
      if (projectsUseDefaultBtn) {
        projectsUseDefaultBtn.addEventListener("click", () => {
          if (!projectsDirInput) return;
          projectsDirInput.value = projectsDefaultDir || "";
          updateProjectsStatus();
        });
      }
      if (backupToggle) {
        backupToggle.addEventListener("change", () => {
          backupConfig.enabled = !!backupToggle.checked;
          updateBackupStatusDisplay(backupStatusSnapshot);
        });
      }
      if (backupDirInput) {
        backupDirInput.addEventListener("input", () => {
          const value = backupDirInput.value ? backupDirInput.value.trim() : "";
          backupConfig.directory = value;
        });
        backupDirInput.addEventListener("change", () => {
          const value = backupDirInput.value ? backupDirInput.value.trim() : "";
          backupConfig.directory = value;
          if (value) {
            ensureBackupOption(value);
            ensureBackupHistoryEntry(value);
          }
        });
      }
      if (backupTimeInput) {
        backupTimeInput.addEventListener("change", () => {
          const value = backupTimeInput.value ? backupTimeInput.value.trim() : "";
          backupConfig.time = value || "02:00";
        });
      }
      if (backupRunBtn) {
        backupRunBtn.addEventListener("click", async () => {
          if (backupRunBtn.disabled) return;
          if (backupErrorEl) {
            backupErrorEl.textContent = "";
            backupErrorEl.classList.add("d-none");
          }
          const previousStatus = backupStatusEl ? backupStatusEl.textContent : "";
          if (backupStatusEl) {
            backupStatusEl.textContent = "Running backup\u2026";
          }
          backupRunBtn.disabled = true;
          backupRunBtn.classList.add("disabled");
          try {
            const runPayload = {};
            if (backupDirInput && typeof backupDirInput.value === "string") {
              const overrideDir = backupDirInput.value.trim();
              if (overrideDir) {
                runPayload.directory = overrideDir;
              }
            }
            const fetchOptions = { method: "POST" };
            if (Object.keys(runPayload).length > 0) {
              fetchOptions.headers = { "Content-Type": "application/json" };
              fetchOptions.body = JSON.stringify(runPayload);
            }
            const res = await fetch("/backups/run", fetchOptions);
            const data = await res.json();
            if (!res.ok || !data.ok) {
              const message = data.error || data.status && data.status.lastError || "Backup failed.";
              if (backupErrorEl) {
                backupErrorEl.textContent = message;
                backupErrorEl.classList.remove("d-none");
              }
              updateBackupStatusDisplay(data.status || data);
            } else {
              const dir = typeof data.directory === "string" ? data.directory.trim() : "";
              if (dir) {
                backupConfig.directory = dir;
                if (backupDirInput && !backupDirInput.value) {
                  backupDirInput.value = dir;
                }
                ensureBackupOption(dir);
                ensureBackupHistoryEntry(dir);
              }
              updateBackupStatusDisplay(data.status || data);
            }
          } catch (err2) {
            const message = err2 && err2.message ? err2.message : "Backup failed.";
            if (backupErrorEl) {
              backupErrorEl.textContent = message;
              backupErrorEl.classList.remove("d-none");
            }
            if (previousStatus && backupStatusEl) {
              backupStatusEl.textContent = previousStatus;
            }
          } finally {
            backupRunBtn.disabled = false;
            backupRunBtn.classList.remove("disabled");
          }
        });
      }
      if (modelFavoritesList) {
        modelFavoritesList.addEventListener("change", () => {
          const providerId = getActiveProviderId();
          if (modelInput && modelFavoritesList.value) {
            modelInput.value = modelFavoritesList.value;
          }
          updateFavoriteControlsState(providerId);
        });
        modelFavoritesList.addEventListener("dblclick", () => {
          if (modelInput && modelFavoritesList.value) {
            modelInput.value = modelFavoritesList.value;
            modelInput.focus();
          }
        });
      }
      if (promptFramingSelect) {
        promptFramingSelect.addEventListener("change", () => {
          const cfg = ensureContext(activeContext);
          const value = promptFramingSelect.value ? promptFramingSelect.value.trim() : "";
          if (value) {
            cfg.promptFraming = value;
          } else {
            delete cfg.promptFraming;
          }
          updatePromptFramingHelp(value || "expert");
        });
      }
      if (addFavoriteBtn) {
        addFavoriteBtn.addEventListener("click", () => {
          const providerId = getActiveProviderId();
          if (!providerId || !modelInput) return;
          const value = modelInput.value ? modelInput.value.trim() : "";
          if (!value) return;
          const favorites = favoritesFor(providerId);
          if (!favorites.includes(value)) {
            favorites.push(value);
          }
          renderFavorites(providerId);
          if (modelFavoritesList) {
            modelFavoritesList.value = value;
            updateFavoriteControlsState(providerId);
          }
        });
      }
      if (removeFavoriteBtn) {
        removeFavoriteBtn.addEventListener("click", () => {
          const providerId = getActiveProviderId();
          if (!providerId || !modelFavoritesList) return;
          const value = modelFavoritesList.value;
          if (!value) return;
          const favorites = favoritesFor(providerId);
          const idx = favorites.indexOf(value);
          if (idx >= 0) {
            favorites.splice(idx, 1);
          }
          renderFavorites(providerId);
        });
      }
      settingsModalEl.addEventListener("show.bs.modal", () => {
        loadSettings();
      });
      if (saveBtn) {
        saveBtn.addEventListener("click", async () => {
          try {
            let buildConfigPayload = function(id) {
              const cfg = ensureContext(id);
              const clean = {};
              if (cfg.provider) {
                clean.provider = cfg.provider;
              }
              if (cfg.baseUrl) {
                clean.baseUrl = cfg.baseUrl;
              }
              if (cfg.model) {
                clean.model = cfg.model;
              }
              if (cfg.temperature !== void 0) {
                clean.temperature = cfg.temperature;
              }
              if (cfg.topP !== void 0) {
                clean.topP = cfg.topP;
              }
              if (cfg.maxTokens !== void 0) {
                clean.maxTokens = cfg.maxTokens;
              }
              if (cfg.promptFraming) {
                clean.promptFraming = cfg.promptFraming;
              }
              const state = ensureState(id);
              let apiKeyInstruction;
              if (state.keyDirty) {
                apiKeyInstruction = state.pendingKey || "";
              } else if (state.hasStoredKey) {
                apiKeyInstruction = "__UNCHANGED__";
              }
              return { clean, apiKeyInstruction, provider: cfg.provider || "" };
            }, applyKeyResult = function(id, instruction) {
              const state = ensureState(id);
              if (instruction === void 0) return;
              if (instruction === "") state.hasStoredKey = false;
              else if (instruction && instruction !== "__UNCHANGED__") state.hasStoredKey = true;
              state.keyDirty = false;
              state.pendingKey = "";
              const cfg = ensureContext(id);
              const prov = cfg.provider || "";
              if (prov) storedApiKeys[prov] = state.hasStoredKey;
            };
            setErr("");
            storeActiveConfig();
            const payload = { llm: { default: {}, contexts: {} } };
            if (llmHistoryToggle) {
              payload.logging = { llmHistory: !!llmHistoryToggle.checked };
            }
            if (projectsDirInput) {
              const dirValue = projectsDirInput.value ? projectsDirInput.value.trim() : "";
              payload.projects = { directory: dirValue };
            }
            if (backupToggle || backupDirInput || backupTimeInput) {
              const backupPayload = {};
              const enabled = backupToggle ? !!backupToggle.checked : !!backupConfig.enabled;
              const directoryValue = backupDirInput && typeof backupDirInput.value === "string" ? backupDirInput.value.trim() : backupConfig.directory || "";
              const timeValue = backupTimeInput && backupTimeInput.value ? backupTimeInput.value : backupConfig.time || "02:00";
              backupPayload.enabled = enabled;
              if (directoryValue) {
                backupPayload.directory = directoryValue;
              }
              if (timeValue) {
                backupPayload.time = timeValue;
              }
              const history = Array.isArray(backupConfig.history) ? backupConfig.history.slice() : [];
              if (directoryValue && !history.includes(directoryValue)) {
                history.unshift(directoryValue);
              }
              backupPayload.history = history.slice(0, 10);
              payload.backups = backupPayload;
            }
            const defaultPayload = buildConfigPayload("default");
            payload.llm.default = defaultPayload.clean;
            if (defaultPayload.clean.provider) {
              payload.llm.provider = defaultPayload.clean.provider;
            }
            if (defaultPayload.clean.baseUrl !== void 0) {
              payload.llm.baseUrl = defaultPayload.clean.baseUrl;
            }
            if (defaultPayload.clean.model !== void 0) {
              payload.llm.model = defaultPayload.clean.model;
            }
            if (defaultPayload.clean.temperature !== void 0) {
              payload.llm.temperature = defaultPayload.clean.temperature;
            }
            if (defaultPayload.clean.topP !== void 0) {
              payload.llm.topP = defaultPayload.clean.topP;
            }
            if (defaultPayload.clean.maxTokens !== void 0) {
              payload.llm.maxTokens = defaultPayload.clean.maxTokens;
            }
            if (defaultPayload.clean.promptFraming !== void 0) {
              payload.llm.promptFraming = defaultPayload.clean.promptFraming;
            }
            if (defaultPayload.apiKeyInstruction !== void 0) {
              payload.llm.default.apiKey = defaultPayload.apiKeyInstruction;
            }
            Object.keys(contextConfigs).forEach((id) => {
              if (id === "default") return;
              const entry = buildConfigPayload(id);
              if (Object.keys(entry.clean).length > 0) {
                payload.llm.contexts[id] = entry.clean;
              }
              if (entry.apiKeyInstruction !== void 0) {
                if (!payload.llm.contexts[id]) payload.llm.contexts[id] = {};
                payload.llm.contexts[id].apiKey = entry.apiKeyInstruction;
              }
            });
            const providerKeys = /* @__PURE__ */ new Set([
              ...Object.keys(providerDefaults || {}),
              ...Object.keys(providerFavorites || {})
            ]);
            const providersPayload = {};
            providerKeys.forEach((pid) => {
              if (!pid) return;
              const entry = {};
              const defaults = providerDefaults[pid] || {};
              Object.keys(defaults).forEach((key) => {
                if (key === "provider") return;
                const value = defaults[key];
                if (value === void 0 || value === null) return;
                if (typeof value === "string") {
                  const trimmed = value.trim();
                  if (!trimmed) return;
                  entry[key] = trimmed;
                } else {
                  entry[key] = value;
                }
              });
              const favsRaw = Array.isArray(providerFavorites[pid]) ? providerFavorites[pid] : [];
              const favs = [];
              const seenFavs = /* @__PURE__ */ new Set();
              favsRaw.forEach((val) => {
                if (typeof val !== "string") return;
                const trimmed = val.trim();
                if (!trimmed || seenFavs.has(trimmed)) return;
                seenFavs.add(trimmed);
                favs.push(trimmed);
              });
              entry.favorites = favs;
              if (Object.keys(entry).length > 0) {
                providersPayload[pid] = entry;
              }
            });
            if (Object.keys(providersPayload).length > 0) {
              payload.llm.providers = providersPayload;
            }
            const res = await fetch("/settings", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
              throw new Error(data.error || "Failed to save settings");
            }
            applyKeyResult("default", defaultPayload.apiKeyInstruction);
            Object.keys(payload.llm.contexts || {}).forEach((id) => {
              const ctxPayload = payload.llm.contexts[id];
              if (ctxPayload) applyKeyResult(id, ctxPayload.apiKey);
            });
            if (projectsDirInput) {
              const savedDir = projectsDirInput.value ? projectsDirInput.value.trim() : "";
              projectsResolvedDir = savedDir || projectsDefaultDir || "";
              projectsResolvedExists = !!projectsResolvedDir;
              if (projectsDirOptions && savedDir) {
                const existing = Array.from(projectsDirOptions.options || []);
                const hasOption = existing.some((opt) => (opt && opt.value) === savedDir);
                if (!hasOption) {
                  const opt = document.createElement("option");
                  opt.value = savedDir;
                  projectsDirOptions.appendChild(opt);
                }
              }
              updateProjectsStatus();
            }
            applyActiveContext();
            if (window.bootstrap && settingsModalEl) {
              window.bootstrap.Modal.getOrCreateInstance(settingsModalEl).hide();
            }
            if (typeof showSuccess === "function") {
              showSuccess("Settings saved");
            }
            const detail = { contexts: {}, providers: {} };
            if (llmHistoryToggle) {
              detail.logging = { llmHistory: !!llmHistoryToggle.checked };
            }
            Object.keys(contextConfigs || {}).forEach((id) => {
              if (!id) return;
              detail.contexts[id] = Object.assign({}, contextConfigs[id] || {});
            });
            Object.keys(providerDefaults || {}).forEach((id) => {
              if (!id) return;
              detail.providers[id] = Object.assign({}, providerDefaults[id] || {});
            });
            document.dispatchEvent(new CustomEvent("llm-settings-updated", { detail }));
          } catch (e) {
            setErr(e && e.message ? e.message : String(e));
          }
        });
      }
    })();
    (function setupLlmHistoryModal() {
      const modalEl = document.getElementById("llmHistoryModal");
      if (!modalEl) return;
      const tableBody = document.getElementById("llmHistoryTableBody");
      const statusEl = document.getElementById("llmHistoryStatus");
      const errorEl = document.getElementById("llmHistoryError");
      const emptyEl = document.getElementById("llmHistoryEmpty");
      const disabledAlert = document.getElementById("llmHistoryDisabled");
      const countBadge = document.getElementById("llmHistoryCount");
      const projectFilter = document.getElementById("llmHistoryProjectFilter");
      const dayStartInput = document.getElementById("llmHistoryDayStart");
      const dayEndInput = document.getElementById("llmHistoryDayEnd");
      const clearDatesBtn = document.getElementById("llmHistoryClearDatesBtn");
      const refreshBtn = document.getElementById("llmHistoryRefreshBtn");
      const downloadBtn = document.getElementById("llmHistoryDownloadBtn");
      const downloadCsvBtn = document.getElementById("llmHistoryDownloadCsvBtn");
      const downloadJsonBtn = document.getElementById("llmHistoryDownloadJsonBtn");
      const snapshotsToggle = document.getElementById("llmHistoryShowSnapshots");
      const deleteProjectBtn = document.getElementById("llmHistoryDeleteProjectBtn");
      const tableWrapper = document.getElementById("llmHistoryTableWrapper");
      let lastProjectFilter = "";
      let isLoading = false;
      let enabledState = true;
      let isDeleting = false;
      let includeSnapshots = snapshotsToggle ? snapshotsToggle.checked : true;
      function setStatus(message) {
        if (!statusEl) return;
        if (message) {
          statusEl.textContent = String(message);
          statusEl.classList.remove("d-none");
        } else {
          statusEl.textContent = "";
          statusEl.classList.add("d-none");
        }
      }
      function setError(message) {
        if (!errorEl) return;
        if (message) {
          errorEl.textContent = String(message);
          errorEl.classList.remove("d-none");
        } else {
          errorEl.textContent = "";
          errorEl.classList.add("d-none");
        }
      }
      function clearTable() {
        if (tableBody) {
          tableBody.innerHTML = "";
        }
      }
      function extractDay(value) {
        if (!value) return "";
        const text = String(value);
        const match = text.match(/^(\d{4}-\d{2}-\d{2})/);
        return match ? match[1] : "";
      }
      function isSnapshotEntry(entry) {
        const meta = entry && entry.metadata ? entry.metadata : {};
        const stage = meta.logStage || meta.logstage || entry.logStage || "";
        if (!stage) return false;
        return String(stage).toLowerCase().includes("snapshot");
      }
      function computeGroupSummaries(entries) {
        const counter = /* @__PURE__ */ new Map();
        entries.forEach((entry) => {
          if (!entry || typeof entry !== "object") return;
          const createdDay = entry.createdDay || entry.created_day || extractDay(entry.createdAt || entry.created_at);
          if (!createdDay) return;
          const current = counter.get(createdDay) || 0;
          counter.set(createdDay, current + 1);
        });
        return Array.from(counter.entries()).sort((a, b) => {
          if (a[0] === b[0]) return 0;
          return a[0] < b[0] ? 1 : -1;
        }).map(([day, count]) => ({ day, count }));
      }
      function formatTimestamp(value) {
        if (!value) return "\u2014";
        try {
          const date = new Date(value);
          if (Number.isNaN(date.getTime())) return String(value);
          return date.toLocaleString();
        } catch (_) {
          return String(value);
        }
      }
      function renderEntries(entries, groupsMeta) {
        clearTable();
        if (!tableBody) return;
        const groupCounts = /* @__PURE__ */ new Map();
        if (Array.isArray(groupsMeta)) {
          groupsMeta.forEach((group) => {
            if (!group || typeof group !== "object") return;
            const day = typeof group.day === "string" ? group.day : "";
            if (day) {
              const count = typeof group.count === "number" ? group.count : 0;
              groupCounts.set(day, count);
            }
          });
        }
        let lastDay = "";
        entries.forEach((entry) => {
          if (!entry || typeof entry !== "object") return;
          const createdAt = entry.createdAt || entry.created_at;
          const createdDay = entry.createdDay || entry.created_day || extractDay(createdAt);
          if (createdDay && createdDay !== lastDay) {
            const groupRow = document.createElement("tr");
            groupRow.className = "theme-group-row";
            const groupCell = document.createElement("td");
            groupCell.colSpan = 7;
            const groupCount = groupCounts.has(createdDay) ? groupCounts.get(createdDay) : null;
            const labelParts = [`${createdDay}`];
            if (typeof groupCount === "number") {
              labelParts.push(groupCount === 1 ? "(1 entry)" : `(${groupCount} entries)`);
            }
            groupCell.textContent = labelParts.join(" ");
            groupRow.appendChild(groupCell);
            tableBody.appendChild(groupRow);
            lastDay = createdDay;
          }
          const row = document.createElement("tr");
          const tsCell = document.createElement("td");
          tsCell.textContent = formatTimestamp(createdAt);
          row.appendChild(tsCell);
          const projectCell = document.createElement("td");
          const display = entry.projectDisplay || entry.project || "\u2014";
          const id = entry.project && entry.project !== display ? entry.project : "";
          const displayEl = document.createElement("div");
          displayEl.className = "fw-semibold";
          displayEl.textContent = display || "\u2014";
          projectCell.appendChild(displayEl);
          if (id && id !== display) {
            const idEl = document.createElement("div");
            idEl.className = "text-muted small";
            idEl.textContent = id;
            projectCell.appendChild(idEl);
          }
          row.appendChild(projectCell);
          const sessionCell = document.createElement("td");
          sessionCell.textContent = entry.session || "default";
          row.appendChild(sessionCell);
          const metadata = entry.metadata && typeof entry.metadata === "object" ? entry.metadata : {};
          const sourceCell = document.createElement("td");
          const sourceValue = entry.source || metadata.source || (entry.entryType === "chatMessage" ? "chat" : "workflow");
          sourceCell.textContent = sourceValue || "\u2014";
          row.appendChild(sourceCell);
          const stageRaw = metadata.logStage || metadata.logstage || entry.logStage || "";
          const stageCell = document.createElement("td");
          stageCell.textContent = formatLogStage2(stageRaw);
          row.appendChild(stageCell);
          const detailsCell = document.createElement("td");
          detailsCell.className = "align-top";
          const entryForView = { ...entry, source: sourceValue, logStage: stageRaw };
          const detailsNode = createHistoryEntryNode(entryForView, metadata);
          detailsCell.appendChild(detailsNode);
          row.appendChild(detailsCell);
          const actionsCell = document.createElement("td");
          actionsCell.className = "text-end text-nowrap";
          const actionGroup = document.createElement("div");
          actionGroup.className = "btn-group btn-group-sm";
          const projectId = entry.project || "";
          const sessionId = entry.session || "default";
          const dayValue = createdDay || extractDay(createdAt);
          const projectLabel = display || projectId;
          if (projectId && dayValue) {
            const dayBtn = document.createElement("button");
            dayBtn.type = "button";
            dayBtn.className = "btn btn-outline-danger";
            dayBtn.innerHTML = '<i class="bi bi-calendar-x"></i>';
            dayBtn.title = `Delete ${dayValue} for ${projectLabel}`;
            dayBtn.addEventListener("click", () => {
              if (isDeleting || isLoading) return;
              const confirmMessage = `Delete all history entries for ${projectLabel} on ${dayValue}? This cannot be undone.`;
              if (!window.confirm(confirmMessage)) return;
              deleteHistory({ project: projectId, day: dayValue });
            });
            actionGroup.appendChild(dayBtn);
          }
          if (projectId && sessionId) {
            const sessionBtn = document.createElement("button");
            sessionBtn.type = "button";
            sessionBtn.className = "btn btn-outline-warning";
            sessionBtn.innerHTML = '<i class="bi bi-chat-dots"></i>';
            sessionBtn.title = `Delete session ${sessionId} for ${projectLabel}`;
            sessionBtn.addEventListener("click", () => {
              if (isDeleting || isLoading) return;
              const confirmMessage = `Delete history entries for session "${sessionId}" in ${projectLabel}?`;
              if (!window.confirm(confirmMessage)) return;
              deleteHistory({ project: projectId, session: sessionId });
            });
            actionGroup.appendChild(sessionBtn);
          }
          if (projectId) {
            const projectBtn = document.createElement("button");
            projectBtn.type = "button";
            projectBtn.className = "btn btn-outline-danger";
            projectBtn.innerHTML = '<i class="bi bi-trash"></i>';
            projectBtn.title = `Delete all history for ${projectLabel}`;
            projectBtn.addEventListener("click", () => {
              if (isDeleting || isLoading) return;
              const confirmMessage = `Delete all history entries for ${projectLabel}? This cannot be undone.`;
              if (!window.confirm(confirmMessage)) return;
              deleteHistory({ project: projectId });
            });
            actionGroup.appendChild(projectBtn);
          }
          if (actionGroup.children.length > 0) {
            actionsCell.appendChild(actionGroup);
          } else {
            actionsCell.textContent = "\u2014";
          }
          row.appendChild(actionsCell);
          tableBody.appendChild(row);
        });
      }
      function applyProjects(projects) {
        if (!projectFilter) return;
        const selected = lastProjectFilter;
        projectFilter.innerHTML = "";
        const defaultOpt = document.createElement("option");
        defaultOpt.value = "";
        defaultOpt.textContent = "All projects";
        projectFilter.appendChild(defaultOpt);
        let hasSelected = false;
        (projects || []).forEach((item) => {
          if (!item) return;
          const id = typeof item === "string" ? item : item.id;
          const label = typeof item === "object" && item.label ? item.label : id;
          if (!id) return;
          const opt = document.createElement("option");
          opt.value = id;
          opt.textContent = label || id;
          projectFilter.appendChild(opt);
          if (selected && selected === id) {
            hasSelected = true;
          }
        });
        if (selected && hasSelected) {
          projectFilter.value = selected;
        } else {
          projectFilter.value = "";
          if (selected && !hasSelected) {
            lastProjectFilter = "";
          }
        }
        lastProjectFilter = projectFilter.value || "";
        updateDeleteProjectButton();
      }
      function updateEnabled(enabled) {
        enabledState = !!enabled;
        if (disabledAlert) {
          disabledAlert.classList.toggle("d-none", enabledState);
        }
        if (tableWrapper) {
          tableWrapper.classList.toggle("d-none", !enabledState);
        }
        if (projectFilter) {
          projectFilter.disabled = !enabledState;
        }
        if (dayStartInput) {
          dayStartInput.disabled = !enabledState;
        }
        if (dayEndInput) {
          dayEndInput.disabled = !enabledState;
        }
        if (clearDatesBtn) {
          clearDatesBtn.disabled = !enabledState;
        }
        if (refreshBtn) {
          refreshBtn.disabled = !enabledState;
        }
        if (downloadBtn) {
          downloadBtn.disabled = !enabledState;
        }
        if (downloadCsvBtn) {
          downloadCsvBtn.disabled = !enabledState;
        }
        if (downloadJsonBtn) {
          downloadJsonBtn.disabled = !enabledState;
        }
        if (snapshotsToggle) {
          snapshotsToggle.disabled = !enabledState;
        }
        if (!enabledState) {
          if (countBadge) {
            countBadge.textContent = "0";
            countBadge.dataset.currentCount = "0";
          }
          clearTable();
          if (emptyEl) {
            emptyEl.classList.add("d-none");
          }
        }
        updateDeleteProjectButton();
      }
      async function deleteHistory(filters) {
        if (isDeleting) return;
        if (!filters || !filters.project) return;
        isDeleting = true;
        setError("");
        setStatus("Deleting history\u2026");
        const payload = { project: filters.project };
        if (filters.session) {
          payload.session = filters.session;
        }
        if (filters.day) {
          payload.day = filters.day;
        }
        try {
          const res = await fetch("/llm/history", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            const message = data && data.error ? data.error : "Failed to delete history";
            throw new Error(message);
          }
          await loadHistory(true);
        } catch (err) {
          setError(err && err.message ? err.message : String(err));
        } finally {
          isDeleting = false;
          if (!isLoading) {
            setStatus("");
          }
        }
      }
      function currentProjectParam() {
        return lastProjectFilter ? lastProjectFilter.trim() : "";
      }
      function buildHistoryParams(includeLimit = true) {
        const params = new URLSearchParams();
        const projectParam = currentProjectParam();
        if (projectParam) {
          params.set("project", projectParam);
        }
        const startValue = dayStartInput && dayStartInput.value ? dayStartInput.value : "";
        const endValue = dayEndInput && dayEndInput.value ? dayEndInput.value : "";
        if (startValue && endValue && startValue === endValue) {
          params.set("day", startValue);
        } else {
          if (startValue) {
            params.set("dayStart", startValue);
          }
          if (endValue) {
            params.set("dayEnd", endValue);
          }
        }
        if (includeLimit) {
          params.set("limit", "200");
        }
        return params;
      }
      async function loadHistory(force) {
        if (isLoading && !force) return;
        isLoading = true;
        setError("");
        setStatus("Loading history\u2026");
        if (emptyEl) {
          emptyEl.classList.add("d-none");
        }
        try {
          const params = buildHistoryParams(true);
          const url = params.toString() ? `/llm/history?${params.toString()}` : "/llm/history";
          const res = await fetch(url);
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data && data.error ? data.error : "Failed to load history");
          }
          const enabled = data && data.enabled !== false;
          updateEnabled(enabled);
          if (!enabled) {
            setStatus("");
            return;
          }
          const entries = Array.isArray(data.entries) ? data.entries : [];
          applyProjects(Array.isArray(data.projects) ? data.projects : []);
          includeSnapshots = snapshotsToggle ? !!snapshotsToggle.checked : includeSnapshots;
          const filteredEntries = includeSnapshots ? entries : entries.filter((entry) => !isSnapshotEntry(entry));
          const filteredGroups = computeGroupSummaries(filteredEntries);
          renderEntries(filteredEntries, filteredGroups);
          const countValue = filteredEntries.length;
          if (countBadge) {
            countBadge.textContent = String(countValue);
            countBadge.dataset.currentCount = String(countValue);
          }
          if (filteredEntries.length === 0) {
            if (emptyEl) {
              emptyEl.classList.remove("d-none");
            }
          } else if (emptyEl) {
            emptyEl.classList.add("d-none");
          }
          setStatus("");
        } catch (err) {
          setStatus("");
          setError(err && err.message ? err.message : String(err));
        } finally {
          isLoading = false;
          updateDeleteProjectButton();
        }
      }
      function isModalShown() {
        return modalEl.classList.contains("show");
      }
      function updateDeleteProjectButton() {
        if (!deleteProjectBtn) return;
        const projectParam = currentProjectParam();
        deleteProjectBtn.disabled = !enabledState || !projectParam;
      }
      modalEl.addEventListener("show.bs.modal", () => {
        if (projectFilter) {
          lastProjectFilter = projectFilter.value || "";
        }
        loadHistory(true);
        updateDeleteProjectButton();
      });
      if (refreshBtn) {
        refreshBtn.addEventListener("click", () => loadHistory(true));
      }
      const triggerDownload = async (format = "text") => {
        if (!enabledState) return;
        setError("");
        setStatus("Preparing download");
        try {
          const params = buildHistoryParams(true);
          if (format && format !== "text") {
            params.set("format", format);
          }
          const url = params.toString() ? `/llm/history/download?${params.toString()}` : "/llm/history/download";
          const res = await fetch(url);
          if (!res.ok) {
            let message = "Failed to download history";
            const contentType = res.headers ? res.headers.get("Content-Type") || res.headers.get("content-type") : "";
            if (contentType && contentType.includes("application/json")) {
              const data = await res.json().catch(() => ({}));
              if (data && data.error) {
                message = data.error;
              }
            } else {
              const textResponse = await res.text().catch(() => "");
              if (textResponse) {
                message = textResponse;
              }
            }
            throw new Error(message);
          }
          const blob = await res.blob();
          let filename = "llm-history.txt";
          const disposition = res.headers ? res.headers.get("Content-Disposition") || res.headers.get("content-disposition") : null;
          if (disposition) {
            const match = disposition.match(/filename="?([^";]+)"?/i);
            if (match && match[1]) {
              filename = match[1];
            }
          }
          const downloadUrl = window.URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = downloadUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(downloadUrl);
          setStatus("");
        } catch (err) {
          setStatus("");
          setError(err && err.message ? err.message : String(err));
        }
      };
      if (downloadBtn) {
        downloadBtn.addEventListener("click", () => triggerDownload("text"));
      }
      if (downloadCsvBtn) {
        downloadCsvBtn.addEventListener("click", () => triggerDownload("csv"));
      }
      if (downloadJsonBtn) {
        downloadJsonBtn.addEventListener("click", () => triggerDownload("json"));
      }
      if (snapshotsToggle) {
        snapshotsToggle.addEventListener("change", () => {
          includeSnapshots = !!snapshotsToggle.checked;
          loadHistory(true);
        });
      }
      if (projectFilter) {
        projectFilter.addEventListener("change", () => {
          lastProjectFilter = projectFilter.value || "";
          loadHistory(true);
          updateDeleteProjectButton();
        });
      }
      if (dayStartInput) {
        dayStartInput.addEventListener("change", () => {
          loadHistory(true);
        });
      }
      if (dayEndInput) {
        dayEndInput.addEventListener("change", () => {
          loadHistory(true);
        });
      }
      if (clearDatesBtn) {
        clearDatesBtn.addEventListener("click", () => {
          if (dayStartInput) {
            dayStartInput.value = "";
          }
          if (dayEndInput) {
            dayEndInput.value = "";
          }
          loadHistory(true);
        });
      }
      if (deleteProjectBtn) {
        deleteProjectBtn.addEventListener("click", () => {
          if (!enabledState) return;
          const projectParam = currentProjectParam();
          if (!projectParam) {
            setError("Select a project to delete its history.");
            return;
          }
          let label = projectParam;
          if (projectFilter) {
            const selectedOption = projectFilter.options[projectFilter.selectedIndex];
            if (selectedOption && selectedOption.textContent) {
              label = selectedOption.textContent;
            }
          }
          const confirmMessage = `Delete all history entries for ${label}? This cannot be undone.`;
          if (!window.confirm(confirmMessage)) return;
          deleteHistory({ project: projectParam });
        });
      }
      document.addEventListener("llm-settings-updated", (event) => {
        const logging = event && event.detail && event.detail.logging;
        if (logging && Object.prototype.hasOwnProperty.call(logging, "llmHistory")) {
          const enabled = !!logging.llmHistory;
          updateEnabled(enabled);
          if (enabled && isModalShown()) {
            loadHistory(true);
          }
          updateDeleteProjectButton();
        }
      });
    })();
  });
})();
