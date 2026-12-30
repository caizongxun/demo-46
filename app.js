(function () {
  "use strict";

  var THEME_KEY = "wt_theme_v1";
  var BRIEF_KEY = "wt_dispatch_v1";
  var VALID = ["vault-graphite", "brass-atelier", "arctic-steel"];

  function applyTheme(t) {
    var safe = VALID.indexOf(t) !== -1 ? t : "vault-graphite";
    document.documentElement.setAttribute("data-theme", safe);
    try { localStorage.setItem(THEME_KEY, safe); } catch (e) {}
    document.querySelectorAll("[data-theme-pick]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-theme-pick") === safe ? "true" : "false");
    });
  }

  function initImages() {
    if (!window.WT_IMAGES) return;
    document.querySelectorAll("img[data-img]").forEach(function (img) {
      var k = img.getAttribute("data-img");
      if (window.WT_IMAGES[k]) img.src = window.WT_IMAGES[k];
    });
  }

  document.querySelectorAll("[data-theme-pick]").forEach(function (btn) {
    btn.addEventListener("click", function () { applyTheme(btn.getAttribute("data-theme-pick")); });
  });

  var savedTheme = "vault-graphite";
  try { savedTheme = localStorage.getItem(THEME_KEY) || "vault-graphite"; } catch (e) {}
  applyTheme(savedTheme);
  initImages();

  /* Mobile Drawer */
  var menuBtn = document.getElementById("menuToggle");
  var drawer = document.getElementById("mobileDrawer");
  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", function () {
      var open = drawer.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    drawer.querySelectorAll("a, button.view-tab").forEach(function (el) {
      el.addEventListener("click", function () {
        drawer.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* Standalone 3-View Switcher */
  var viewBtns = document.querySelectorAll("[data-view-target]");
  var views = document.querySelectorAll(".standalone-view");
  function switchView(target) {
    if (!views.length) return;
    views.forEach(function (v) { v.hidden = v.getAttribute("data-view") !== target; });
    viewBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view-target") === target ? "true" : "false"); });
    if (target === "dispatch") hydrateDispatch();
    window.scrollTo(0, 0);
  }
  viewBtns.forEach(function (btn) {
    btn.addEventListener("click", function () { switchView(btn.getAttribute("data-view-target")); });
  });

  /* Tool 1: ANSI / BHMA Door Security Audit */
  var auditState = { door: "front", hardware: "grade3", keycontrol: "restricted" };
  var quoteState = {
    service: "rekey",
    doors: "2-3",
    timing: "business",
    addons: { restricted: true, strike: true, extrakeys: false }
  };

  var SERVICES = {
    lockout: { label: "Non-Destructive Lockout Entry", base: 125, perDoor: 0, eta: "25 Min Emergency ETA" },
    rekey: { label: "Precision Pin-Tumbler Rekey", base: 95, perDoor: 42, eta: "Same-Day 60–90 Min" },
    grade1: { label: "ANSI Grade 1 Deadbolt Upgrade", base: 180, perDoor: 165, eta: "Same-Day Install" },
    autofob: { label: "Automotive Transponder / Smart Fob", base: 245, perDoor: 0, eta: "Mobile Van · 45 Min" },
    masterkey: { label: "Commercial Master Key System", base: 260, perDoor: 68, eta: "Scheduled Site Build" }
  };
  var DOORS = { "1": 1, "2-3": 3, "4-6": 5, "7-12": 9 };
  var TIMINGS = {
    business: { label: "Business Hours", add: 0 },
    evening: { label: "Evening / Weekend", add: 55 },
    latenight: { label: "Late-Night 24/7", add: 95 }
  };
  var ADDONS = {
    restricted: { label: "Restricted Do-Not-Duplicate Keyway", fee: 75 },
    strike: { label: "3-Inch Reinforced Steel Strike Plate", fee: 45 },
    extrakeys: { label: "4 Extra Factory-Cut Tested Keys", fee: 28 }
  };

  var auditSummary = "";

  function renderAudit() {
    var badge = document.getElementById("auditBadge");
    if (!badge) return;
    var recEl = document.getElementById("auditRec");
    var resistEl = document.getElementById("auditResist");

    var rating = "ANSI GRADE 2 — MODERATE PROTECTION";
    var cls = "grade-mid";
    var resist = "Resists casual bypass, but lacks hardened anti-drill pins and patented keyway control.";
    var rec = "Upgrade to ANSI Grade 1 Deadbolt + 3-in Frame Strike";
    var recSvc = "grade1";

    if (auditState.hardware === "knob" || auditState.hardware === "grade3") {
      rating = "VULNERABLE — GRADE 3 / BASIC LATCH";
      cls = "grade-vuln";
      resist = "Susceptible to bump keys, torque attack, and shallow 1/2-inch strike kick-in.";
      rec = auditState.door === "commercial"
        ? "Install Commercial Mortise Grade 1 + Restricted Master Cylinder"
        : "Install Hardened Grade 1 Deadbolt + 3-in Security Strike Plate";
      recSvc = auditState.door === "commercial" ? "masterkey" : "grade1";
    } else if (auditState.hardware === "grade1") {
      rating = "ANSI GRADE 1 — HIGH SECURITY BASELINE";
      cls = "grade-high";
      resist = "Strong bolt throw and hardened cylinder collar. Maintain control via restricted keyway rekeying.";
      rec = auditState.keycontrol === "master"
        ? "Design Multi-Tier Commercial Master Key Matrix"
        : "Precision Rekey with Restricted Patented Key Blanks";
      recSvc = auditState.keycontrol === "master" ? "masterkey" : "rekey";
    }

    badge.textContent = rating;
    badge.className = "grade-badge " + cls;
    if (recEl) recEl.textContent = rec;
    if (resistEl) resistEl.textContent = resist;
    auditSummary = rating + " -> " + rec;
    var loadBtn = document.getElementById("loadAuditBtn");
    if (loadBtn) loadBtn.setAttribute("data-rec-svc", recSvc);
    saveBrief();
  }

  function calcQuote() {
    var sv = SERVICES[quoteState.service];
    var qty = DOORS[quoteState.doors] || 1;
    var tm = TIMINGS[quoteState.timing];
    var addFee = 0;
    Object.keys(quoteState.addons).forEach(function (k) {
      if (quoteState.addons[k]) addFee += ADDONS[k].fee;
    });
    var low = Math.round((sv.base + (sv.perDoor * qty) + tm.add + addFee) / 5) * 5;
    var high = Math.round((low * 1.18) / 5) * 5;
    return {
      range: "$" + low.toLocaleString("en-US") + " – $" + high.toLocaleString("en-US"),
      sub: sv.label + " · " + quoteState.doors + " Cylinder(s) · " + tm.label,
      eta: sv.eta
    };
  }

  function saveBrief() {
    var q = calcQuote();
    try {
      localStorage.setItem(BRIEF_KEY, JSON.stringify({
        audit: auditSummary,
        quote: q.sub + " (" + q.range + ")",
        eta: q.eta
      }));
    } catch (e) {}
  }

  function renderQuote() {
    var rEl = document.getElementById("quotePrice");
    if (!rEl) return;
    var q = calcQuote();
    rEl.textContent = q.range;
    var subEl = document.getElementById("quoteSub");
    if (subEl) subEl.textContent = q.sub;
    var etaEl = document.getElementById("quoteEta");
    if (etaEl) etaEl.textContent = q.eta;
    saveBrief();
  }

  document.querySelectorAll("[data-door]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      auditState.door = btn.getAttribute("data-door");
      document.querySelectorAll("[data-door]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      renderAudit();
    });
  });
  document.querySelectorAll("[data-hw]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      auditState.hardware = btn.getAttribute("data-hw");
      document.querySelectorAll("[data-hw]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      renderAudit();
    });
  });
  document.querySelectorAll("[data-kc]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      auditState.keycontrol = btn.getAttribute("data-kc");
      document.querySelectorAll("[data-kc]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      renderAudit();
    });
  });

  var loadAuditBtn = document.getElementById("loadAuditBtn");
  if (loadAuditBtn) {
    loadAuditBtn.addEventListener("click", function () {
      var svc = loadAuditBtn.getAttribute("data-rec-svc") || "grade1";
      quoteState.service = svc;
      document.querySelectorAll("[data-svc]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-svc") === svc ? "true" : "false"); });
      renderQuote();
      var qSec = document.getElementById("quoteTool");
      if (qSec) qSec.scrollIntoView({ behavior: "smooth" });
    });
  }

  document.querySelectorAll("[data-svc]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      quoteState.service = btn.getAttribute("data-svc");
      document.querySelectorAll("[data-svc]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      renderQuote();
    });
  });
  document.querySelectorAll("[data-doors]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      quoteState.doors = btn.getAttribute("data-doors");
      document.querySelectorAll("[data-doors]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      renderQuote();
    });
  });
  document.querySelectorAll("[data-timing]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      quoteState.timing = btn.getAttribute("data-timing");
      document.querySelectorAll("[data-timing]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      renderQuote();
    });
  });
  document.querySelectorAll("[data-addon]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var k = btn.getAttribute("data-addon");
      quoteState.addons[k] = !quoteState.addons[k];
      btn.setAttribute("aria-pressed", quoteState.addons[k] ? "true" : "false");
      renderQuote();
    });
  });

  var toDispatchBtn = document.getElementById("proceedDispatchBtn");
  if (toDispatchBtn) {
    toDispatchBtn.addEventListener("click", function () { saveBrief(); });
  }

  /* Page 3: Dispatch Hydration & Intake */
  function hydrateDispatch() {
    var box = document.getElementById("carriedDispatchBox");
    if (!box) return;
    var d = null;
    try { d = JSON.parse(localStorage.getItem(BRIEF_KEY) || "null"); } catch (e) {}
    if (d && d.quote) {
      box.innerHTML =
        "<strong>Attached Locksmith Quote:</strong> " + d.quote +
        "<br><strong>Security Audit:</strong> " + (d.audit || "Standard inspection");
    } else {
      box.innerHTML = "<strong>Direct 24/7 Dispatch:</strong> Describe your lock or entry need below, or run the Security &amp; Pricing estimator first.";
    }
  }

  var urgMode = "Emergency Lockout (25 Min ETA)";
  document.querySelectorAll("[data-urg-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      urgMode = btn.getAttribute("data-urg-mode");
      document.querySelectorAll("[data-urg-mode]").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
    });
  });

  var form = document.getElementById("lockDispatchForm");
  var errBox = document.getElementById("lockErr");
  var okBox = document.getElementById("lockOk");
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = document.getElementById("lName").value.trim();
      var phone = document.getElementById("lPhone").value.trim();
      var addr = document.getElementById("lAddr").value.trim();
      var verified = document.getElementById("lVerify").checked;
      if (errBox) errBox.hidden = true;
      if (okBox) okBox.hidden = true;

      if (!name || !phone || !addr || !verified) {
        if (errBox) {
          errBox.textContent = "Please complete your name, phone number, Chicago address/ZIP, and confirm photo ID proof-of-occupancy on arrival.";
          errBox.hidden = false;
        }
        return;
      }
      var code = "WT-" + String(1000 + Math.floor(Math.random() * 8999));
      if (okBox) {
        okBox.innerHTML =
          "<strong>Mobile Locksmith Dispatched (" + code + ")</strong> — " + name.replace(/</g, "&lt;") +
          ", your " + urgMode + " unit is assigned to " + addr.replace(/</g, "&lt;") +
          ". License #192-004819 credentials will be presented on arrival.";
        okBox.hidden = false;
      }
    });
  }

  renderAudit();
  renderQuote();
  hydrateDispatch();
})();
