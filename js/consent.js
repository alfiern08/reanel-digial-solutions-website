/* Cookie consent banner for reanel.co.uk.
   Works with Google Consent Mode v2: the inline script in each page's <head>
   sets every storage type to "denied" before Google Tag Manager loads, and
   re-applies a saved "granted" choice. This file shows the banner, saves the
   visitor's choice (in localStorage, for 12 months) and updates consent. */
(function () {
  "use strict";

  var KEY = "reanel-consent";
  var MAX_AGE = 365 * 24 * 60 * 60 * 1000;
  var script = document.currentScript;
  var root = script && script.src ? new URL("../", script.src) : new URL("/", location.href);
  var policyUrl = new URL("privacy-policy.html#cookies", root).href;
  var banner = null;
  var lastFocus = null;

  function readChoice() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && (saved.v === "granted" || saved.v === "denied") && Date.now() - saved.t < MAX_AGE) {
        return saved.v;
      }
    } catch (e) {}
    return null;
  }

  function saveChoice(value) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: value, t: Date.now() })); } catch (e) {}
  }

  function gtag() {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(arguments);
  }

  // Remove analytics and advertising cookies already set, if consent is withdrawn.
  function clearTrackingCookies() {
    var parts = location.hostname.split(".");
    var domains = [""];
    for (var i = 0; i < parts.length - 1; i++) domains.push("; domain=." + parts.slice(i).join("."));
    document.cookie.split(";").forEach(function (cookie) {
      var name = cookie.split("=")[0].trim();
      if (/^(_ga|_gid|_gat|_gcl|_fbp|_fbc)/.test(name)) {
        domains.forEach(function (domain) {
          document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + domain;
        });
      }
    });
  }

  function applyChoice(value) {
    var state = value === "granted" ? "granted" : "denied";
    gtag("consent", "update", {
      ad_storage: state,
      ad_user_data: state,
      ad_personalization: state,
      analytics_storage: state
    });
    window.dataLayer.push({ event: state === "granted" ? "consent_granted" : "consent_denied" });
    if (state === "denied") clearTrackingCookies();
  }

  function addStyles() {
    var css =
      ".cc-banner{position:fixed;left:16px;bottom:16px;z-index:1000;width:calc(100% - 32px);max-width:420px;box-sizing:border-box;" +
      "background:#181818;color:#fff;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:20px;" +
      "box-shadow:0 12px 40px rgba(0,0,0,.45);font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.55;text-align:left}" +
      ".cc-banner[hidden]{display:none}" +
      ".cc-banner h2{font-family:inherit;font-size:16px;font-weight:600;line-height:1.3;letter-spacing:-.01em;margin:0 0 6px;color:#fff}" +
      ".cc-banner p{margin:0 0 16px;color:#c9c9c9;font-size:14px}" +
      ".cc-banner a{color:#fff;text-decoration:underline;text-underline-offset:2px}" +
      ".cc-actions{display:flex;flex-wrap:wrap;gap:8px}" +
      ".cc-btn{flex:1 1 0;min-width:120px;font:inherit;font-weight:600;padding:10px 16px;border-radius:8px;border:1px solid #fff;cursor:pointer;transition:background-color .2s,color .2s}" +
      ".cc-btn--accept{background:#fff;color:#181818}" +
      ".cc-btn--accept:hover{background:#181818;color:#fff}" +
      ".cc-btn--reject{background:transparent;color:#fff}" +
      ".cc-btn--reject:hover{background:#fff;color:#181818}" +
      ".cc-btn:focus-visible,.cc-banner a:focus-visible{outline:2px solid #fff;outline-offset:2px}" +
      "body.nav-open .cc-banner{display:none}" +
      "@media (max-width:639px){.cc-banner{left:8px;bottom:8px;width:calc(100% - 16px);max-width:none;padding:16px}html.cc-open .wa-float{display:none}}" +
      "@media (prefers-reduced-motion:no-preference){.cc-banner{animation:cc-in .3s ease-out}}" +
      "@keyframes cc-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}" +
      "@media print{.cc-banner{display:none}}";
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
  }

  function build() {
    addStyles();
    banner = document.createElement("section");
    banner.className = "cc-banner";
    banner.setAttribute("aria-labelledby", "cc-title");
    banner.hidden = true;
    banner.innerHTML =
      '<h2 id="cc-title">Can we use analytics cookies?</h2>' +
      "<p>We\u2019d like to use cookies to see how visitors use our website, so we can improve it. " +
      "They\u2019re only set if you accept, and you can change your mind at any time. " +
      '<a href="' + policyUrl + '">How we use cookies</a></p>' +
      '<div class="cc-actions">' +
      '<button type="button" class="cc-btn cc-btn--accept" data-cc="granted">Accept</button>' +
      '<button type="button" class="cc-btn cc-btn--reject" data-cc="denied">Reject</button>' +
      "</div>";
    banner.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-cc]");
      if (btn) choose(btn.getAttribute("data-cc"));
    });
    document.body.appendChild(banner);
  }

  function show(moveFocus) {
    if (!banner) build();
    banner.hidden = false;
    document.documentElement.classList.add("cc-open");
    if (moveFocus) banner.querySelector(".cc-btn").focus();
  }

  function hide() {
    if (!banner) return;
    banner.hidden = true;
    document.documentElement.classList.remove("cc-open");
  }

  function choose(value) {
    saveChoice(value);
    applyChoice(value);
    hide();
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
  }

  function init() {
    if (readChoice() === null) show(false);
    document.addEventListener("click", function (e) {
      var link = e.target.closest("[data-cookie-settings]");
      if (!link) return;
      e.preventDefault();
      lastFocus = link;
      show(true);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
