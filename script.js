// AIlex landing page — minimal interactivity
(function () {
  // ----- Segment tabs -----
  // Copy for "Tim Legal Perusahaan" comes from the Figma design.
  // The design only contains content for that tab; the other two reuse it
  // until Marketing provides their copy (TODO).
  var SEGMENTS = {
    corporate: {
      title: "Hadapi perubahan regulasi dengan lebih siap",
      steps: ["Pantau perubahan yang relevan", "Petakan dampaknya bagi bisnis", "Siapkan arahan pemangku kepentingan"],
      link: "Lihat solusi untuk tim legal perusahaan"
    },
    lawfirm: null, // TODO: copy for "Firma Hukum"
    campus: null   // TODO: copy for "Kampus"
  };

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  var panel = document.getElementById("segment-panel");

  function render(key) {
    var data = SEGMENTS[key];
    if (!panel) return;
    // Replay the short slide-in so the user sees the panel respond to the tab change
    panel.classList.remove("is-switching");
    void panel.offsetWidth; // restart the CSS animation
    panel.classList.add("is-switching");
    if (!data) return; // TODO copy not available yet → keep current content
    panel.querySelector('[data-field="title"]').textContent = data.title;
    var items = panel.querySelectorAll('[data-field="steps"] li > span:last-child');
    data.steps.forEach(function (text, i) { if (items[i]) items[i].textContent = text; });
    panel.querySelector('[data-field="link"] span').textContent = data.link;
  }

  function select(tab, focus) {
    tabs.forEach(function (t) {
      var active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
      t.tabIndex = active ? 0 : -1;
    });
    panel.setAttribute("aria-labelledby", tab.id);
    render(tab.dataset.segment);
    if (focus) tab.focus();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () { select(tab, false); });
    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
      if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === "Home") next = tabs[0];
      if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); select(next, true); }
    });
  });

  // Mega menu: see the dedicated block at the end of this file
})();

// ----- Scroll reveal: each section's content animates in as it enters the viewport -----
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!("IntersectionObserver" in window) || reduce) return; // content stays visible

  // [selector, variant, stagger(ms) between siblings matched by the same selector inside one section]
  var GROUPS = [
    [".hero__left, .hero__right", "up", 150],
    [".trusted__text", "up", 0],
    [".logo-col", "up", 90],
    [".section-head", "up", 0],
    [".pcard", "up", 110],
    [".tabs", "up", 0],
    [".segment-panel", "zoom", 0],
    [".security__visual", "zoom", 0],
    [".info-card", "up", 90],
    [".center-link", "fade", 0],
    [".program__text, .program__visual", "up", 120],
    [".rcard", "up", 120],
    [".tcard", "up", 120],
    [".ucard", "up", 120],
    [".cta__card", "zoom", 0]
  ];

  var sections = document.querySelectorAll("main > section");
  GROUPS.forEach(function (g) {
    sections.forEach(function (section) {
      var els = section.querySelectorAll(g[0]);
      var perParent = new Map(); // stagger restarts for each row/grid
      Array.prototype.forEach.call(els, function (el) {
        if (el.hasAttribute("data-reveal")) return;
        var i = perParent.get(el.parentElement) || 0;
        perParent.set(el.parentElement, i + 1);
        el.setAttribute("data-reveal", g[1]);
        // Head of each section appears first; cards follow after a short beat
        var base = g[0] === ".section-head" ? 0 : 120;
        el.style.setProperty("--reveal-delay", Math.min(base + i * g[2], 700) + "ms");
      });
    });
  });

  root.classList.add("js-reveal");

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      // Also reveal anything already scrolled past (fast scroll / jump links / layout shift),
      // so content above the viewport is never left invisible
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      entry.target.classList.add("is-visible");
      io.unobserve(entry.target); // animate once
    });
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });

  document.querySelectorAll("[data-reveal]").forEach(function (el) { io.observe(el); });

  // Once an element has finished revealing, drop the reveal hooks entirely so its own
  // hover/press transitions (card lift, etc.) take over without delay or overrides
  document.addEventListener("transitionend", function (e) {
    var el = e.target;
    if (el.classList && el.classList.contains("is-visible") && e.propertyName === "opacity") {
      el.style.removeProperty("--reveal-delay");
      el.removeAttribute("data-reveal");
      el.classList.remove("is-visible");
    }
  });
})();

// ----- Hero background video -----
(function () {
  var hero = document.querySelector(".hero");
  var video = hero && hero.querySelector(".hero__video");
  var toggle = hero && hero.querySelector(".hero__video-toggle");
  if (!video) return;

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData) {
    // Respect user preferences: keep the static poster image only
    video.removeAttribute("autoplay");
    video.preload = "none";
    hero.classList.add("hero--no-video");
    return;
  }

  function setPaused(paused) {
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.setAttribute("aria-label", paused ? "Putar video latar" : "Jeda video latar");
  }
  var userPaused = false;

  video.addEventListener("playing", function () {
    video.classList.add("is-playing");
    hero.classList.remove("hero--no-video"); // recovered (e.g. a later <source> worked)
  });
  // Keep the toggle icon/label in sync with the real state (autoplay may be interrupted and resumed later)
  video.addEventListener("play", function () { setPaused(false); });
  video.addEventListener("pause", function () { setPaused(true); });
  // Fall back to the poster only when the video itself fails or the LAST <source> fails
  // (an error on an earlier <source> just means the browser moves on to the next one)
  function fail() { hero.classList.add("hero--no-video"); }
  video.addEventListener("error", fail);
  var sources = video.querySelectorAll("source");
  if (sources.length) sources[sources.length - 1].addEventListener("error", fail);

  var p = video.play();
  if (p && p.catch) p.catch(function () { setPaused(true); }); // autoplay blocked → show play button

  toggle.addEventListener("click", function () {
    if (video.paused) { userPaused = false; video.play().catch(function () {}); }
    else { userPaused = true; video.pause(); }
  });

  // Save battery/CPU: pause while the hero is off-screen, resume when back (unless user paused)
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { if (!userPaused) video.play().catch(function () {}); }
        else video.pause();
      });
    }, { threshold: 0.05 }).observe(hero);
  }
})();

// ----- Floating compact navbar: detaches once the page scrolls past the header -----
(function () {
  var nav = document.querySelector(".navbar");
  if (!nav) return;
  var ticking = false, compact = false;
  function update() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    // Hysteresis (enter past the header, leave near the top) avoids flicker at the threshold
    var next = compact ? y > 60 : y > nav.offsetHeight;
    if (next !== compact) { compact = next; nav.classList.toggle("is-compact", compact); }
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();
})();

// ----- Testimonial video: opens a YouTube player in a modal dialog -----
(function () {
  var dialog = document.getElementById("video-dialog");
  if (!dialog || typeof dialog.showModal !== "function") return; // no <dialog> support → buttons stay inert
  var frame = dialog.querySelector(".video-dialog__frame");
  var closeBtn = dialog.querySelector(".video-dialog__close");
  var opener = null;

  function open(btn) {
    var id = btn.getAttribute("data-video-id");
    if (!id) return;
    opener = btn;
    var iframe = document.createElement("iframe");
    // youtube-nocookie.com = YouTube's privacy-enhanced mode (no tracking cookies until playback)
    iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    iframe.title = btn.getAttribute("data-video-title") || btn.getAttribute("aria-label") || "Video YouTube";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    frame.appendChild(iframe);
    dialog.showModal();
    document.body.classList.add("has-dialog");
    closeBtn.focus();
  }

  document.querySelectorAll("[data-video-id]").forEach(function (btn) {
    btn.addEventListener("click", function () { open(btn); });
  });
  closeBtn.addEventListener("click", function () { dialog.close(); });
  // Click on the dimmed backdrop (outside the player) closes the dialog
  dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
  // Esc is handled natively; on every close remove the iframe so audio stops, then restore focus
  dialog.addEventListener("close", function () {
    frame.innerHTML = "";
    document.body.classList.remove("has-dialog");
    if (opener) opener.focus();
  });
})();

// ----- Mega menu (main navigation): click to open, Esc / outside click / link click to close -----
(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll(".menu-item[aria-controls]"));
  var scrim = document.querySelector(".nav-scrim");
  if (!buttons.length) return;
  var current = null;

  function panelOf(btn) { return document.getElementById(btn.getAttribute("aria-controls")); }

  function close(returnFocus) {
    if (!current) return;
    var btn = current;
    btn.setAttribute("aria-expanded", "false");
    panelOf(btn).hidden = true;
    if (scrim) scrim.hidden = true;
    current = null;
    if (returnFocus) btn.focus();
  }

  function open(btn) {
    if (current && current !== btn) {
      // Switching menus: swap panels without replaying the scrim fade
      current.setAttribute("aria-expanded", "false");
      panelOf(current).hidden = true;
    }
    btn.setAttribute("aria-expanded", "true");
    panelOf(btn).hidden = false;
    if (scrim) scrim.hidden = false;
    current = btn;
  }


  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (current === btn) close(false); else open(btn);
    });
    // Arrow down from the trigger moves into the panel
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        if (current !== btn) open(btn);
        var first = panelOf(btn).querySelector(".mega__item");
        if (first) first.focus();
      }
    });
  });

  document.querySelectorAll(".mega").forEach(function (panel) {
    var items = Array.prototype.slice.call(panel.querySelectorAll(".mega__item"));
    panel.addEventListener("keydown", function (e) {
      var i = items.indexOf(document.activeElement);
      if (i < 0) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    panel.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (!a) return;
      // Solutions items also switch the segment tab they point to
      var seg = a.getAttribute("data-segment-link");
      if (seg) { var tab = document.getElementById("tab-" + seg); if (tab) tab.click(); }
      close(false);
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && current) close(true);
  });
  document.addEventListener("click", function (e) {
    if (!current) return;
    if (e.target.closest(".mega") || e.target.closest(".menu-item[aria-controls]")) return;
    close(false);
  });
  // Close when focus leaves the navbar entirely (e.g. Tab past the last item)
  document.querySelector(".navbar").addEventListener("focusout", function (e) {
    if (current && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close(false);
  });
  window.addEventListener("resize", function () { if (window.innerWidth <= 1180) close(false); });
})();
