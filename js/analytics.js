/*
  Google Analytics, behind a cookie banner.

  To switch Google on, paste the site's Google Analytics 4 Measurement ID below (it looks like
  "G-XXXXXXXXXX": analytics.google.com > Admin > Data streams > the web stream). Until then the
  banner still shows and remembers each visitor's choice, but nothing loads and nothing is
  sent anywhere; visitors who accepted start being counted as soon as the ID is added.

  - A visitor who hasn't chosen yet sees a small banner: Accept or Decline.
  - Nothing goes to Google until they press Accept. Only then does Google's tag load, with
    consent for analytics only (never ads or ad personalisation), and it counts their visits.
  - Decline (or ignoring the banner) means Google's tag never loads at all.
  - The choice is remembered in this browser. "Cookie settings" in the footer brings the
    banner back to change it; changing Accept to Decline also deletes Google's cookies.

  The privacy page (privacy.html) says what's collected. Keep the two in step.
*/
(function () {
  "use strict";

  var GA_MEASUREMENT_ID = "";

  var STORE_KEY = "eande-consent";
  var id = GA_MEASUREMENT_ID.trim();
  // Without a valid ID the banner works the same, but Google's tag never loads.
  var hasId = /^G-[A-Z0-9]{4,}$/.test(id);

  // ---------- Remembering the choice ----------
  // Some browsers (private windows, blocked site data) refuse storage. Then the banner just
  // asks again next visit.
  function readChoice() {
    try {
      return window.localStorage.getItem(STORE_KEY);
    } catch (e) {
      return null;
    }
  }

  function saveChoice(choice) {
    try {
      window.localStorage.setItem(STORE_KEY, choice);
    } catch (e) {
      // Nothing to do: the choice still holds for this page.
    }
  }

  // ---------- Google's tag ----------
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }

  var loaded = false;
  function startAnalytics() {
    if (!hasId) {
      return;
    }
    if (loaded) {
      gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }
    loaded = true;
    // Consent mode: analytics allowed, everything to do with ads refused.
    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied"
    });
    gtag("js", new Date());
    // Google Analytics 4 never stores full IP addresses, so there is no IP setting to add.
    gtag("config", id);
    var tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(tag);
  }

  /** Stops Google counting and deletes its cookies (_ga, _ga_XXXX) from this site. */
  function stopAnalytics() {
    if (loaded) {
      gtag("consent", "update", { analytics_storage: "denied" });
    }
    var host = window.location.hostname;
    var domains = ["", host, "." + host, "." + host.split(".").slice(-2).join(".")];
    document.cookie.split(";").forEach(function (cookie) {
      var name = cookie.split("=")[0].trim();
      if (name === "_ga" || name.indexOf("_ga_") === 0 || name === "_gid") {
        domains.forEach(function (domain) {
          document.cookie = name + "=; Max-Age=0; path=/" + (domain ? "; domain=" + domain : "");
        });
      }
    });
  }

  // ---------- The banner ----------
  var banner = null;

  function hideBanner() {
    if (!banner) {
      return;
    }
    var gone = banner;
    banner = null;
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (window.gsap && !calm) {
      window.gsap.to(gone, {
        y: 24, opacity: 0, duration: 0.2, ease: "power2.in",
        onComplete: function () { gone.remove(); }
      });
    } else {
      gone.remove();
    }
  }

  function choose(choice) {
    saveChoice(choice);
    if (choice === "granted") {
      startAnalytics();
    } else {
      stopAnalytics();
      if (loaded) {
        // Google's tag was already running on this page. Telling it "denied" isn't the same
        // as it never having loaded, so load the page again without it.
        window.location.reload();
        return;
      }
    }
    hideBanner();
  }

  function showBanner() {
    if (banner) {
      return;
    }
    // The card's look: from Uiverse.io by imtausef - https://uiverse.io/imtausef/lovely-chicken-17
    // MIT License, Copyright (c) ioeri - https://uiverse.io/ilkhoeri/thin-bobcat-83, imtausef (Muhammad Tauseef)
    // Its "More Options" button is the Decline button here, so visitors can still say no.
    banner = document.createElement("section");
    banner.className = "consent";
    banner.setAttribute("aria-label", "Cookies");
    banner.innerHTML =
      '<div class="consent-content">' +
      '<span class="consent-icon">' +
      '<svg xmlns="http://www.w3.org/2000/svg" fill="none" height="46" width="65" viewBox="0 0 65 46" aria-hidden="true" focusable="false">' +
      '<path stroke="#000" fill="#EAB789" d="M49.157 15.69L44.58.655l-12.422 1.96L21.044.654l-8.499 2.615-6.538 5.23-4.576 9.153v11.114l4.576 8.5 7.846 5.23 10.46 1.96 7.845-2.614 9.153 2.615 11.768-2.615 7.846-7.846 1.96-5.884.655-7.191-7.846-1.308-6.537-3.922z"></path>' +
      '<path fill="#9C6750" d="M32.286 3.749c-6.94 3.65-11.69 11.053-11.69 19.591 0 8.137 4.313 15.242 10.724 19.052a20.513 20.513 0 01-8.723 1.937c-11.598 0-21-9.626-21-21.5 0-11.875 9.402-21.5 21-21.5 3.495 0 6.79.874 9.689 2.42z" clip-rule="evenodd" fill-rule="evenodd"></path>' +
      '<path fill="#634647" d="M64.472 20.305a.954.954 0 00-1.172-.824 4.508 4.508 0 01-3.958-.934.953.953 0 00-1.076-.11c-.46.252-.977.383-1.502.382a3.154 3.154 0 01-2.97-2.11.954.954 0 00-.833-.634 4.54 4.54 0 01-4.205-4.507c.002-.23.022-.46.06-.687a.952.952 0 00-.213-.767 3.497 3.497 0 01-.614-3.5.953.953 0 00-.382-1.138 3.522 3.522 0 01-1.5-3.992.951.951 0 00-.762-1.227A22.611 22.611 0 0032.3 2.16 22.41 22.41 0 0022.657.001a22.654 22.654 0 109.648 43.15 22.644 22.644 0 0032.167-22.847zM22.657 43.4a20.746 20.746 0 110-41.493c2.566-.004 5.11.473 7.501 1.407a22.64 22.64 0 00.003 38.682 20.6 20.6 0 01-7.504 1.404zm19.286 0a20.746 20.746 0 112.131-41.384 5.417 5.417 0 001.918 4.635 5.346 5.346 0 00-.133 1.182A5.441 5.441 0 0046.879 11a5.804 5.804 0 00-.028.568 6.456 6.456 0 005.38 6.345 5.053 5.053 0 006.378 2.472 6.412 6.412 0 004.05 1.12 20.768 20.768 0 01-20.716 21.897z"></path>' +
      '<path fill="#644647" d="M54.962 34.3a17.719 17.719 0 01-2.602 2.378.954.954 0 001.14 1.53 19.637 19.637 0 002.884-2.634.955.955 0 00-1.422-1.274z"></path>' +
      '<path stroke-width="1.8" stroke="#644647" fill="#845556" d="M44.5 32.829c-.512 0-1.574.215-2 .5-.426.284-.342.263-.537.736a2.59 2.59 0 104.98.99c0-.686-.458-1.241-.943-1.726-.485-.486-.814-.5-1.5-.5zm-30.916-2.5c-.296 0-.912.134-1.159.311-.246.177-.197.164-.31.459a1.725 1.725 0 00-.086.932c.058.312.2.6.41.825.21.226.477.38.768.442.291.062.593.03.867-.092s.508-.329.673-.594a1.7 1.7 0 00.253-.896c0-.428-.266-.774-.547-1.076-.281-.302-.471-.31-.869-.311zm17.805-11.375c-.143-.492-.647-1.451-1.04-1.78-.392-.33-.348-.255-.857-.31a2.588 2.588 0 10.441 5.06c.66-.194 1.064-.788 1.395-1.39.33-.601.252-.92.06-1.58zm-22 2c-.143-.492-.647-1.451-1.04-1.78-.391-.33-.347-.255-.856-.31a2.589 2.589 0 10.44 5.06c.66-.194 1.064-.788 1.395-1.39.33-.601.252-.92.06-1.58zM38.112 7.329c-.395 0-1.216.179-1.545.415-.328.236-.263.218-.415.611-.151.393-.19.826-.114 1.243.078.417.268.8.548 1.1.28.301.636.506 1.024.59.388.082.79.04 1.155-.123.366-.163.678-.438.898-.792.22-.354.337-.77.337-1.195 0-.57-.354-1.031-.73-1.434-.374-.403-.628-.415-1.158-.415zm-19.123.703c.023-.296-.062-.92-.219-1.18-.157-.26-.148-.21-.432-.347a1.726 1.726 0 00-.922-.159 1.654 1.654 0 00-.856.344 1.471 1.471 0 00-.501.73c-.085.285-.077.589.023.872.1.282.287.532.538.718a1.7 1.7 0 00.873.323c.427.033.793-.204 1.116-.46.324-.256.347-.445.38-.841z"></path>' +
      '<path fill="#634647" d="M15.027 15.605a.954.954 0 00-1.553 1.108l1.332 1.863a.955.955 0 001.705-.77.955.955 0 00-.153-.34l-1.331-1.861z"></path>' +
      '<path fill="#644647" d="M43.31 23.21a.954.954 0 101.553-1.11l-1.266-1.772a.954.954 0 10-1.552 1.11l1.266 1.772z"></path>' +
      '<path fill="#634647" d="M19.672 35.374a.954.954 0 00-.954.953v2.363a.954.954 0 001.907 0v-2.362a.954.954 0 00-.953-.954z"></path>' +
      '<path fill="#644647" d="M33.129 29.18l-2.803 1.065a.953.953 0 00-.053 1.764.957.957 0 00.73.022l2.803-1.065a.953.953 0 00-.677-1.783v-.003zm24.373-3.628l-2.167.823a.956.956 0 00-.054 1.764.954.954 0 00.73.021l2.169-.823a.954.954 0 10-.678-1.784v-.001z"></path>' +
      '</svg>' +
      "</span>" +
      '<p class="consent-title">Your privacy is important to us</p>' +
      '<p class="consent-text">We use Google Analytics cookies to see how people find and use this site, ' +
      "so we can make it better. Nothing is collected unless you accept." +
      "<br>For more information see our " +
      '<a href="privacy" class="consent-link">Privacy Policy</a>.</p>' +
      '<button class="consent-decline" type="button" data-choice="denied">Decline</button>' +
      '<button class="consent-accept" type="button" data-choice="granted">Accept</button>' +
      "</div>";
    banner.addEventListener("click", function (event) {
      var button = event.target.closest("[data-choice]");
      if (button) {
        choose(button.getAttribute("data-choice"));
      }
    });
    document.body.appendChild(banner);

    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (window.gsap && !calm) {
      window.gsap.from(banner, { y: 32, opacity: 0, duration: 0.5, ease: "expo.out", delay: 0.6, clearProps: "transform,opacity" });
    }
  }

  // ---------- Start ----------
  var choice = readChoice();
  if (choice === "granted") {
    startAnalytics();
  } else if (choice !== "denied") {
    showBanner();
  }

  // The footer's "Cookie settings" button, hidden on pages until this script runs.
  document.querySelectorAll(".cookie-settings").forEach(function (button) {
    button.hidden = false;
    button.addEventListener("click", showBanner);
  });
})();
