// analytics.js — Google Analytics 4 (G-FW103YN1DX, the same property as
// nbdfinder.com). This file is identical on every 3D site: change one, copy it
// to the others.
//
// Opt-in, to match NBD Finder's privacy posture: Consent Mode v2 defaults
// everything to denied and the gtag.js script is NOT loaded until the visitor
// clicks Accept. Declining (or ignoring) means zero analytics cookies/requests.
//
// The choice lives in a cookie on .nbdfinder.com, so one answer covers every 3D
// site. NBD Finder's consent-manager.js writes the same cookie, so an answer
// there counts here too. It doesn't work the other way round: NBD Finder also
// asks about ads and error reports, which this bar doesn't.
"use strict";
(function () {
  var GA_ID = "G-FW103YN1DX";
  var COOKIE = "nbd_analytics"; // "granted" | "denied"
  var OLD_KEYS = ["hubba_consent_v1", "carlsbad_consent_v1"]; // per-site choices from before the cookie

  function readChoice() {
    var m = document.cookie.match(/(?:^|; )nbd_analytics=(granted|denied)/);
    return m ? m[1] : null;
  }
  function saveChoice(v) {
    var shared = /(^|\.)nbdfinder\.com$/.test(location.hostname);
    document.cookie = COOKIE + "=" + v + "; path=/; max-age=31536000; SameSite=Lax" +
      (shared ? "; domain=.nbdfinder.com; Secure" : "");
  }

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  gtag("js", new Date());
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
  gtag("config", GA_ID, { anonymize_ip: true });

  var loaded = false;
  function loadGA() {
    if (loaded) return;
    loaded = true;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
  }
  function grant() {
    gtag("consent", "update", { analytics_storage: "granted" });
    loadGA();
  }

  var choice = readChoice();
  if (!choice) {
    try {
      OLD_KEYS.forEach(function (k) { choice = choice || localStorage.getItem(k); });
    } catch (e) {}
    if (choice === "granted" || choice === "denied") saveChoice(choice);
  }
  if (choice === "granted") { grant(); return; }
  if (choice === "denied") { return; }

  // first visit — show a small opt-in bar (deferred script, so body exists)
  var bar = document.createElement("div");
  bar.id = "consent-bar";
  bar.setAttribute("role", "dialog");
  bar.setAttribute("aria-label", "Analytics consent");
  bar.innerHTML =
    '<span class="consent-text">Analytics cookies help us see how many skaters visit — ' +
    'no ads, no selling data. ' +
    '<a href="https://nbdfinder.com/privacy" target="_blank" rel="noopener">Privacy</a></span>' +
    '<span class="consent-actions">' +
    '<button type="button" id="consent-decline">Decline</button>' +
    '<button type="button" id="consent-accept">Accept</button></span>';
  document.body.appendChild(bar);
  document.getElementById("consent-accept").addEventListener("click", function () {
    saveChoice("granted");
    grant();
    bar.remove();
  });
  document.getElementById("consent-decline").addEventListener("click", function () {
    saveChoice("denied");
    bar.remove();
  });
})();
