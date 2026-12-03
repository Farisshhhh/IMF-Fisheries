(() => {
  "use strict";

  const ID = "G-DX384W95VL";
  const KEY = "imf_analytics_consent_v1";
  const production = location.hostname === "imffisheries.com";
  const preview = location.hostname.endsWith(".vercel.app");
  const disableKey = "ga-disable-" + ID;

  let consent = null;
  let initialized = false;

  try {
    consent = localStorage.getItem(KEY);
  } catch {}

  window[disableKey] = true;

  function saveConsent(value) {
    consent = value;

    try {
      localStorage.setItem(KEY, value);
      return true;
    } catch {
      if (value === "declined") {
        try {
          localStorage.removeItem(KEY);
          return true;
        } catch {}
      }

      return false;
    }
  }

  function stopAnalytics() {
    window[disableKey] = true;

    if (window.gtag) {
      window.gtag("consent", "update", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied"
      });
    }

    clearAnalyticsCookies();
  }

  function initializeAnalytics() {
    if (!production || consent !== "accepted" || initialized) return;

    initialized = true;
    window[disableKey] = false;
    window.dataLayer = window.dataLayer || [];

    window.gtag = function () {
      window.dataLayer.push(arguments);
    };

    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    });

    window.gtag("js", new Date());

    window.gtag("config", ID, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: ""
    });

    window.gtag("event", "page_view", {
      page_location: location.origin + location.pathname,
      page_title: document.title,
      page_referrer: ""
    });

    const script = document.createElement("script");
    script.async = true;
    script.src =
      "https://www.googletagmanager.com/gtag/js?id=" + ID;

    document.head.appendChild(script);
  }

  function track(eventName) {
    if (consent !== "accepted") return;

    const allowed = [
      "generate_lead",
      "whatsapp_click",
      "phone_click"
    ];

    if (!allowed.includes(eventName)) return;

    if (preview) {
      console.info("[Analytics preview]", eventName);
      return;
    }

    if (!production || !initialized || !window.gtag) return;

    window.gtag("event", eventName, {
      page_location: location.origin + location.pathname,
      page_referrer: ""
    });
  }

  window.IMFAnalytics = Object.freeze({ track });

  function clearAnalyticsCookies() {
    document.cookie.split(";").forEach(cookie => {
      const name = cookie.split("=")[0].trim();

      if (name === "_ga" || name.startsWith("_ga_")) {
        document.cookie =
          name + "=; Max-Age=0; Path=/";

        document.cookie =
          name + "=; Max-Age=0; Path=/; Domain=imffisheries.com";
      }
    });
  }

  function mountConsentControls() {
    const panel = document.createElement("section");

    panel.id = "imf-consent";
    panel.setAttribute("aria-label", "Analytics privacy settings");

    panel.innerHTML = `
      <div class="imf-consent-copy">
        <strong>Your privacy choices</strong>
        <p>We use optional analytics cookies to understand
        website visits and improve our services. You can
        accept or decline analytics without affecting
        your access to the website.</p>
      </div>
      <div class="imf-consent-actions">
        <button type="button" data-consent="declined">
          Decline
        </button>
        <button type="button" data-consent="accepted">
          Accept analytics
        </button>
      </div>
    `;

    const settings = document.createElement("button");
    settings.id = "imf-privacy-settings";
    settings.type = "button";
    settings.textContent = "Privacy settings";

    document.body.append(panel, settings);

    panel.hidden = consent === "accepted" ||
                   consent === "declined";

    settings.addEventListener("click", () => {
      panel.hidden = !panel.hidden;

      if (!panel.hidden) {
        panel.querySelector("button").focus();
      }
    });

    panel.addEventListener("click", event => {
      const button = event.target.closest("[data-consent]");
      if (!button) return;

      const persisted = saveConsent(button.dataset.consent);
      panel.hidden = true;

      if (consent === "accepted") {
        if (initialized && persisted) {
          location.reload();
        } else if (!initialized) {
          initializeAnalytics();
        }
      } else {
        stopAnalytics();

        if (initialized && persisted) {
          location.reload();
        }

        if (!persisted) {
          alert("Analytics is disabled for this page, but your browser could not save your preference. Please clear this site's stored data to make the change permanent.");
        }
      }
    });
  }

  document.addEventListener("click", event => {
    const link = event.target.closest?.("a[href]");
    if (!link) return;

    const href = link.getAttribute("href") || "";

    if (href.startsWith("tel:")) {
      track("phone_click");
    } else {
      try {
        const url = new URL(href, location.origin);

        if (
          url.hostname === "wa.me" ||
          url.hostname === "api.whatsapp.com"
        ) {
          track("whatsapp_click");
        }
      } catch {}
    }
  });

  window.addEventListener("storage", event => {
    if (event.key !== KEY && event.key !== null) return;

    consent = event.key === null ? null : event.newValue;

    const panel = document.getElementById("imf-consent");

    if (panel) {
      panel.hidden = consent === "accepted" ||
                     consent === "declined";
    }

    if (consent !== "accepted") {
      stopAnalytics();

      if (initialized) location.reload();
    } else if (initialized) {
      location.reload();
    } else {
      initializeAnalytics();
    }
  });

  function start() {
    if (!production && !preview) return;

    mountConsentControls();

    if (consent === "accepted") {
      initializeAnalytics();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
