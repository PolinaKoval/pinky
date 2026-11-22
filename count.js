/* Pinky's site: a visit counter with no cookie and no id, plus campaign tags on the store links.
 * Each page view, and each tap on a store or contact link, adds 1 to a daily counter on Pinky's own relay
 * (POST /v1/visit, relay/pinky-relay.mjs): the page's path, where the visitor came from (utm_source, or the
 * other site's host) and which link. Never the address after # (an invite's code), never an id; the relay keeps
 * no IP. Read the counts with scripts/site-visits.sh. */
(function () {
  var RELAY = "https://35-208-198-87.sslip.io/v1/visit";
  // App Store campaign links: Apple counts an install under ct= only with the team's provider id (pt=), from
  // App Store Connect, Analytics, Campaign generator. Empty: the App Store links stay as they are.
  var APPLE_PT = "";

  var q = new URLSearchParams(location.search);
  var s = q.get("utm_source") || "";
  try {
    var ref = document.referrer ? new URL(document.referrer).hostname : "";
    if (!s && ref && ref !== location.hostname) s = "h:" + ref.replace(/^(www|l|m|lm)\./, "");
  } catch (e) {}
  var p = location.pathname.replace(/index\.html$/, "").replace(/(.)\/$/, "$1") || "/";

  function send(o) {
    try { navigator.sendBeacon(RELAY, new Blob([JSON.stringify(o)], { type: "text/plain" })); } catch (e) {}
  }
  // A page loaded in the background (a prefetch) is counted once it is actually shown.
  var counted = false;
  function view() { if (!counted && document.visibilityState !== "hidden") { counted = true; send({ p: p, s: s }); } }
  document.addEventListener("visibilitychange", view);
  view();

  function label(a) {
    var h = a.getAttribute("href") || "";
    if (a.id === "open") return "open_app";
    if (/^https:\/\/apps\.apple\.com\//.test(h)) return "appstore";
    if (/^https:\/\/play\.google\.com\/apps\/testing\//.test(h)) return "play_test";
    if (/^https:\/\/play\.google\.com\//.test(h)) return "play";
    if (/^https:\/\/testflight\.apple\.com\//.test(h)) return "testflight";
    if (/^https:\/\/groups\.google\.com\//.test(h)) return "testers_group";
    if (/^mailto:/.test(h)) return "email";
    if (/^https?:\/\//.test(h) && h.indexOf(location.origin) !== 0) return "outside";
    return "inside";
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href], #copy");
    if (!a) return;
    send({ p: p, s: s, l: a.id === "copy" ? "copy_invite" : label(a) });
  }, true);

  if (APPLE_PT) {
    var ct = (s || "site").replace(/[^A-Za-z0-9_.:-]/g, "").slice(0, 40);
    var links = document.querySelectorAll('a[href^="https://apps.apple.com/app/"]');
    for (var i = 0; i < links.length; i++) {
      var u = new URL(links[i].href);
      u.searchParams.set("pt", APPLE_PT); u.searchParams.set("ct", ct); u.searchParams.set("mt", "8");
      links[i].href = u.toString();
    }
  }
})();
