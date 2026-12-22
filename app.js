/* ==========================================================================
   e2-Dressler — Clean Path Routing (No # hashes), View Transitions & Tools
   ========================================================================== */

const PAGE_META = {
  start: {
    path: "/",
    title: "e2-Dressler — Elektro- & Eventtechnik | Kaufbeuren"
  },
  elektrotechnik: {
    path: "/elektrotechnik",
    title: "Elektrotechnik — Reparatur, Installation & Prüfung | e2-Dressler"
  },
  eventtechnik: {
    path: "/eventtechnik",
    title: "Eventtechnik — Ton & Licht für Feiern | e2-Dressler"
  },
  kontakt: {
    path: "/kontakt",
    title: "Kontakt — Jonathan Dressler | e2-Dressler Kaufbeuren"
  }
};

const ROUTE_ALIASES = {
  "": "start",
  "start": "start",
  "index.html": "start",
  "elektrotechnik": "elektrotechnik",
  "elektro": "elektrotechnik",
  "eventtechnik": "eventtechnik",
  "event": "eventtechnik",
  "kontakt": "kontakt"
};

let currentPage = "start";
let revealObserver = null;

function detectRoute() {
  // 1. Check clean pathname first (/elektrotechnik, /eventtechnik, /kontakt)
  const cleanPath = (window.location.pathname || "/")
    .replace(/^\/+|\/+$/g, "")
    .replace(/(?:\/index)?\.html$/i, "")
    .toLowerCase();

  if (ROUTE_ALIASES[cleanPath] && ROUTE_ALIASES[cleanPath] !== "start") {
    return ROUTE_ALIASES[cleanPath];
  }

  // 2. Legacy hash fallback (#eventtechnik -> clean /eventtechnik)
  if (window.location.hash) {
    const cleanHash = window.location.hash.replace(/^#+/, "").toLowerCase();
    if (ROUTE_ALIASES[cleanHash]) {
      const mapped = ROUTE_ALIASES[cleanHash];
      try {
        history.replaceState({ page: mapped }, "", PAGE_META[mapped].path);
      } catch (_) {}
      return mapped;
    }
  }

  return ROUTE_ALIASES[cleanPath] || "start";
}

function setPageDOM(target) {
  const key = PAGE_META[target] ? target : "start";
  currentPage = key;
  document.title = PAGE_META[key].title;

  document.querySelectorAll(".page-view").forEach((el) => {
    el.classList.toggle("active", el.id === `page-${key}`);
  });

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    const isActive = btn.dataset.nav === key;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-current", isActive ? "page" : "false");
  });

  window.scrollTo({ top: 0, behavior: "instant" });
  initReveals();
  handleScroll();
}

function navigate(target, ev) {
  if (ev) ev.preventDefault();
  const next = PAGE_META[target] ? target : "start";

  if (next === currentPage) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  const commit = () => {
    setPageDOM(next);
    try {
      const desiredPath = PAGE_META[next].path;
      if (window.location.pathname !== desiredPath || window.location.hash) {
        history.pushState({ page: next }, "", desiredPath);
      }
    } catch (_) {}
  };

  if (
    typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const vt = document.startViewTransition(commit);
    vt.finished
      .then(() => {
        initReveals();
        handleScroll();
      })
      .catch(() => {});
  } else {
    commit();
  }
}

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

window.addEventListener("popstate", () => {
  setPageDOM(detectRoute());
});

/* ==========================================================================
   SCROLL REVEALS & PROCESS PROGRESS
   ========================================================================== */
function revealVisibleNow() {
  const active = document.querySelector(".page-view.active");
  if (!active) return;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  active.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < vh + 60 && r.bottom > -20) {
      el.classList.add("is-visible");
    }
  });
}

function initReveals() {
  if (revealObserver) revealObserver.disconnect();
  const active = document.querySelector(".page-view.active");
  if (!active) return;

  const items = active.querySelectorAll("[data-reveal]");

  if ("IntersectionObserver" in window) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px 60px 0px" }
    );
    items.forEach((el) => {
      if (!el.classList.contains("is-visible")) {
        revealObserver.observe(el);
      }
    });
  } else {
    items.forEach((el) => el.classList.add("is-visible"));
  }

  requestAnimationFrame(revealVisibleNow);
  setTimeout(revealVisibleNow, 120);
}

let scrollTick = false;
function handleScroll() {
  revealVisibleNow();

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0;
  const bar = document.getElementById("scroll-bar");
  if (bar) bar.style.width = `${pct.toFixed(1)}%`;

  const active = document.querySelector(".page-view.active");
  if (!active) return;

  active.querySelectorAll("[data-process]").forEach((sec) => {
    const rect = sec.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const p = Math.max(0, Math.min(1, (vh * 0.78 - rect.top) / (vh * 0.5)));
    const fill = sec.querySelector(".process-line-fill");
    if (fill) fill.style.width = `${(p * 100).toFixed(1)}%`;
    sec.querySelectorAll(".step-box").forEach((step, idx) => {
      step.classList.toggle("active", p >= idx * 0.28 + 0.06);
    });
  });
}

window.addEventListener(
  "scroll",
  () => {
    if (!scrollTick) {
      requestAnimationFrame(() => {
        handleScroll();
        scrollTick = false;
      });
      scrollTick = true;
    }
  },
  { passive: true }
);

/* ==========================================================================
   CHIP HELPERS
   ========================================================================== */
function selectChip(btn, groupId) {
  document.querySelectorAll(`#${groupId} .chip-btn`).forEach((c) => c.classList.remove("selected"));
  btn.classList.add("selected");
}

function getChipValue(groupId) {
  const sel = document.querySelector(`#${groupId} .chip-btn.selected`);
  return sel ? sel.dataset.val : "";
}

/* ==========================================================================
   ELEKTROTECHNIK CONFIGURATOR (Reparatur | Installation | Prüfung)
   ========================================================================== */
let elektroMode = "reparatur";

function setElektroMode(mode, scrollToTool = false) {
  elektroMode = mode;
  document.querySelectorAll("#el-mode-tabs .seg-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
  });
  document.querySelectorAll("#page-elektrotechnik .mode-pane").forEach((p) => {
    p.classList.toggle("active", p.id === `pane-${mode}`);
  });
  updateElektroConfig();

  if (scrollToTool) {
    scrollToId("elektro-anfrage");
  }
}

function updateElektroConfig() {
  const rowsWrap = document.getElementById("el-summary-rows");
  const waBtn = document.getElementById("el-wa-btn");
  const mailBtn = document.getElementById("el-mail-btn");
  if (!rowsWrap || !waBtn || !mailBtn) return;

  let rows = [];
  let subject = "";
  let message = "";

  if (elektroMode === "reparatur") {
    const cat = getChipValue("rep-cat-chips") || "Audio & PA";
    const sym = getChipValue("rep-sym-chips") || "Ohne Funktion";
    rows = [
      ["Anliegen", "Gerätereparatur"],
      ["Gerät", cat],
      ["Problem", sym]
    ];
    subject = `Reparaturanfrage: ${cat}`;
    message = `Hallo Jonathan, ich hätte ein Gerät zur Reparatur (${cat} – ${sym}). Kannst du dir das anschauen?`;
  } else if (elektroMode === "installation") {
    const work = getChipValue("inst-work-chips") || "Steckdosen & Schalter";
    const loc = getChipValue("inst-loc-chips") || "Privat";
    rows = [
      ["Anliegen", "Elektroinstallation"],
      ["Aufgabe", work],
      ["Bereich", loc]
    ];
    subject = `Anfrage Elektroinstallation: ${work}`;
    message = `Hallo Jonathan, ich bräuchte Unterstützung bei einer Elektroinstallation (${work}, ${loc}). Hast du zeitnah Kapazität?`;
  } else {
    const qty = Number(document.getElementById("dguv-slider")?.value || 25);
    const slot = getChipValue("dguv-slot-chips") || "Tagsüber";
    const countLbl = document.getElementById("dguv-slider-val");
    if (countLbl) countLbl.textContent = `${qty} Geräte`;

    const mins = qty * 4;
    let duration = "ca. 45 – 60 Min.";
    if (mins > 60 && mins <= 150) duration = "ca. 1,5 – 2,5 Std.";
    else if (mins > 150 && mins <= 300) duration = "ca. 3 – 5 Std.";
    else if (mins > 300) duration = "ca. 1 Tag";

    rows = [
      ["Anliegen", "Geräteprüfung"],
      ["Anzahl", `ca. ${qty} Geräte`],
      ["Dauer vor Ort", duration],
      ["Zeitfenster", slot]
    ];
    subject = `Anfrage Geräteprüfung (ca. ${qty} Geräte)`;
    message = `Hallo Jonathan, wir möchten ca. ${qty} Geräte prüfen lassen (${slot}). Kannst du mir kurz ein Angebot schicken?`;
  }

  rowsWrap.innerHTML = rows
    .map(([k, v]) => `<div class="sum-item"><span>${k}</span><strong>${v}</strong></div>`)
    .join("");

  waBtn.href = `https://wa.me/4915225764767?text=${encodeURIComponent(message)}`;
  mailBtn.href = `mailto:info@e2-dressler.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

/* ==========================================================================
   EVENTTECHNIK CONFIGURATOR
   ========================================================================== */
function updateEventConfig() {
  const occasion = getChipValue("ev-occ-chips") || "Party / Geburtstag";
  const setup = getChipValue("ev-set-chips") || "Ton + Licht";
  const service = getChipValue("ev-srv-chips") || "Mit Aufbau";

  const elOcc = document.getElementById("sum-ev-occ");
  const elSet = document.getElementById("sum-ev-set");
  const elSrv = document.getElementById("sum-ev-srv");
  if (elOcc) elOcc.textContent = occasion;
  if (elSet) elSet.textContent = setup;
  if (elSrv) elSrv.textContent = service;

  const subject = `Anfrage Eventtechnik: ${occasion}`;
  const msg = `Hallo Jonathan, ich plane eine Feier (${occasion}) und interessiere mich für "${setup}" (${service}). Hast du an meinem Termin noch frei?`;

  const wa = document.getElementById("ev-wa-btn");
  const mail = document.getElementById("ev-mail-btn");
  if (wa) wa.href = `https://wa.me/4915225764767?text=${encodeURIComponent(msg)}`;
  if (mail) mail.href = `mailto:info@e2-dressler.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
}

/* ==========================================================================
   IMPRESSUM MODAL
   ========================================================================== */
function openImpressum() {
  document.getElementById("impressum-modal")?.classList.add("open");
}

function closeImpressum() {
  document.getElementById("impressum-modal")?.classList.remove("open");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeImpressum();
});

/* ==========================================================================
   INIT
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  updateElektroConfig();
  updateEventConfig();
  setPageDOM(detectRoute());
});
