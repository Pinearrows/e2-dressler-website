/* ==========================================================================
   e2-Dressler — Navigation, View Transitions & Interactive Configurators
   ========================================================================== */

const PAGE_META = {
  start: {
    title: "e2-Dressler — Elektro- & Eventtechnik | Kaufbeuren"
  },
  elektrotechnik: {
    title: "Elektrotechnik: Reparatur, Installation & Prüfservice | e2-Dressler"
  },
  eventtechnik: {
    title: "Eventtechnik: Ton & Licht für Feiern im Ostallgäu | e2-Dressler"
  },
  kontakt: {
    title: "Kontakt & Über mich — Jonathan Dressler | e2-Dressler Kaufbeuren"
  }
};

let currentPage = "start";
let revealObserver = null;

function setPageDOM(target) {
  const key = PAGE_META[target] ? target : "start";
  currentPage = key;
  document.title = PAGE_META[key].title;

  document.querySelectorAll(".page-view").forEach((el) => {
    el.classList.toggle("active", el.id === `page-${key}`);
  });

  document.querySelectorAll(".nav-tab").forEach((btn) => {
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
      if (window.location.hash !== `#${next}`) {
        history.pushState({ page: next }, "", `#${next}`);
      }
    } catch (_) {
      // Ignore in restricted iframe contexts
    }
  };

  if (typeof document.startViewTransition === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.startViewTransition(commit);
  } else {
    commit();
  }
}

window.addEventListener("popstate", () => {
  const hash = (window.location.hash || "#start").replace("#", "");
  setPageDOM(hash);
});

/* ==========================================================================
   SCROLL REVEALS & TIMELINE PROGRESS
   ========================================================================== */
function revealVisibleNow() {
  const active = document.querySelector(".page-view.active");
  if (!active) return;
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;
  active.querySelectorAll("[data-reveal]:not(.is-visible)").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < vh * 0.94 && r.bottom > 0) {
      el.classList.add("is-visible");
    }
  });
}

function initReveals() {
  if (revealObserver) revealObserver.disconnect();
  const active = document.querySelector(".page-view.active");
  if (!active) return;

  const items = active.querySelectorAll("[data-reveal]");
  items.forEach((el) => el.classList.remove("is-visible"));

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
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    items.forEach((el) => revealObserver.observe(el));
  }

  requestAnimationFrame(revealVisibleNow);
  setTimeout(revealVisibleNow, 100);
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
    const p = Math.max(0, Math.min(1, (vh * 0.76 - rect.top) / (vh * 0.52)));
    const fill = sec.querySelector(".process-track-fill");
    if (fill) fill.style.width = `${(p * 100).toFixed(1)}%`;
    sec.querySelectorAll(".process-step").forEach((step, idx) => {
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
   ELEKTROTECHNIK MULTI-MODE CONFIGURATOR (Reparatur | Installation | DGUV V3)
   ========================================================================== */
let elektroMode = "reparatur";

function setElektroMode(mode, scrollToTool = false) {
  elektroMode = mode;
  document.querySelectorAll("#el-mode-tabs .mode-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.mode === mode);
  });
  document.querySelectorAll("#page-elektrotechnik .mode-pane").forEach((p) => {
    p.classList.toggle("active", p.id === `pane-${mode}`);
  });
  updateElektroConfig();

  if (scrollToTool) {
    const el = document.getElementById("elektro-anfrage");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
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
    const cat = getChipValue("rep-cat-chips") || "Audio- / PA-Technik";
    const sym = getChipValue("rep-sym-chips") || "Komplett ohne Funktion";
    rows = [
      ["Bereich", "Elektronik- & Gerätereparatur"],
      ["Geräteart", cat],
      ["Fehlerbild", sym],
      ["Abschluss", "Inkl. VDE-Sicherheitsprüfung"]
    ];
    subject = `Reparaturanfrage: ${cat}`;
    message = `Hallo Jonathan, ich habe eine Anfrage zur Gerätereparatur (${cat} – Fehlerbild: ${sym}). Lohnt sich ein Blick darauf?`;
  } else if (elektroMode === "installation") {
    const work = getChipValue("inst-work-chips") || "Steckdosen & Schalter";
    const loc = getChipValue("inst-loc-chips") || "Privat (Haus / Wohnung)";
    rows = [
      ["Bereich", "Elektroinstallation & Service"],
      ["Vorhaben", work],
      ["Objekt", loc],
      ["Region", "Kaufbeuren & Ostallgäu"]
    ];
    subject = `Anfrage Elektroinstallation: ${work}`;
    message = `Hallo Jonathan, ich suche Unterstützung im Bereich Elektroinstallation (${work}, ${loc}). Können wir kurz dazu sprechen?`;
  } else {
    const qty = Number(document.getElementById("dguv-slider")?.value || 25);
    const slot = getChipValue("dguv-slot-chips") || "Werktags tagsüber";
    const countLbl = document.getElementById("dguv-slider-val");
    if (countLbl) countLbl.textContent = `${qty} Geräte`;

    const mins = qty * 4;
    let duration = "ca. 45 – 60 Min.";
    if (mins > 60 && mins <= 150) duration = "ca. 1,5 – 2,5 Std.";
    else if (mins > 150 && mins <= 300) duration = "ca. 3 – 5 Std.";
    else if (mins > 300) duration = "ca. 1 Arbeitstag";

    rows = [
      ["Bereich", "DGUV V3 Geräteprüfung"],
      ["Umfang", `ca. ${qty} Geräte`],
      ["Zeitbedarf vor Ort", duration],
      ["Wunschzeit", slot]
    ];
    subject = `Anfrage DGUV V3 Prüfung (ca. ${qty} Geräte)`;
    message = `Hallo Jonathan, ich interessiere mich für eine DGUV V3 Geräteprüfung für ca. ${qty} Geräte (${slot}). Kannst du mir ein unverbindliches Angebot senden?`;
  }

  rowsWrap.innerHTML = rows
    .map(([k, v]) => `<div class="summary-row"><span>${k}</span><strong>${v}</strong></div>`)
    .join("");

  waBtn.href = `https://wa.me/4915225764767?text=${encodeURIComponent(message)}`;
  mailBtn.href = `mailto:info@e2-dressler.de?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

/* ==========================================================================
   EVENTTECHNIK CONFIGURATOR
   ========================================================================== */
function updateEventConfig() {
  const occasion = getChipValue("ev-occ-chips") || "Geburtstag / Party";
  const setup = getChipValue("ev-set-chips") || "Komplett-Setup (Ton & Licht)";
  const service = getChipValue("ev-srv-chips") || "Inkl. Lieferung & Aufbau";

  const elOcc = document.getElementById("sum-ev-occ");
  const elSet = document.getElementById("sum-ev-set");
  const elSrv = document.getElementById("sum-ev-srv");
  if (elOcc) elOcc.textContent = occasion;
  if (elSet) elSet.textContent = setup;
  if (elSrv) elSrv.textContent = service;

  const subject = `Anfrage Eventtechnik: ${occasion}`;
  const msg = `Hallo Jonathan, ich plane ein Event (${occasion}) und interessiere mich für "${setup}" (${service}). Hast du an meinem Wunschtermin noch Kapazität?`;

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
  const initial = (window.location.hash || "#start").replace("#", "");
  setPageDOM(initial);
});
