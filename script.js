// AIlex landing page — minimal interactivity
(function () {
  // ----- Segment tabs -----
  // Copy for "Tim Legal Perusahaan" comes from the Figma design.
  // The other two tabs use draft copy until Marketing provides the final text.
  var SEGMENTS = {
    corporate: {
      title: "Hadapi perubahan regulasi dengan lebih siap",
      steps: ["Pantau perubahan yang relevan", "Petakan dampaknya bagi bisnis", "Siapkan arahan pemangku kepentingan"],
      link: "Lihat solusi untuk tim legal perusahaan"
    },
    // DRAFT copy (not in Figma) — perlu konfirmasi Marketing
    lawfirm: {
      title: "Percepat riset dan penyusunan dokumen untuk klien",
      steps: ["Telusuri preseden dan putusan terkait", "Susun memo dan draf berbasis sumber", "Tinjau bersama tim sebelum dikirim"],
      link: "Lihat solusi untuk firma hukum"
    },
    campus: {
      title: "Bekali mahasiswa dengan keterampilan riset hukum",
      steps: ["Ajarkan cara menelusuri peraturan", "Latih analisis kasus dengan sumber tepercaya", "Diskusikan temuan bersama di kelas"],
      link: "Lihat solusi untuk kampus"
    }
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
    if (!data) return;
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

// ----- Logo wall: logos start scattered, then fly into their grid slots on scroll -----
(function () {
  var wall = document.querySelector(".logo-wall");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!wall || reduce || !("IntersectionObserver" in window)) return; // logos stay in place

  var logos = Array.prototype.slice.call(wall.querySelectorAll("img"));

  // Push each logo outward from the wall's centre (plus a little sideways jitter),
  // so the "assemble" reads as everything converging into the grid
  function scatter() {
    var w = wall.getBoundingClientRect();
    var cx = w.left + w.width / 2, cy = w.top + w.height / 2;
    logos.forEach(function (img, i) {
      var r = img.getBoundingClientRect();
      var dx = r.left + r.width / 2 - cx, dy = r.top + r.height / 2 - cy;
      var len = Math.hypot(dx, dy);
      var ang = len < 8 ? Math.random() * Math.PI * 2 : Math.atan2(dy, dx);
      ang += (Math.random() - 0.5) * 0.9;           // ±~25° wobble
      var dist = 110 + Math.random() * 130;          // 110–240px out
      img.style.setProperty("--sx", Math.round(Math.cos(ang) * dist) + "px");
      img.style.setProperty("--sy", Math.round(Math.sin(ang) * dist * 0.75) + "px");
      img.style.setProperty("--sr", Math.round((Math.random() - 0.5) * 70) + "deg");
      img.style.setProperty("--sd", Math.round(Math.random() * 280 + i * 25) + "ms");
    });
  }

  scatter();
  wall.classList.add("is-scattered");

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      wall.classList.add("is-assembled");
      io.disconnect();
    });
  }, { rootMargin: "0px 0px -15% 0px", threshold: 0.35 });
  io.observe(wall);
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

// ----- Drawer navigation (mobile/tablet: the hamburger opens it) -----
// Built from the desktop nav + mega menus so both menus always list the same links.
(function () {
  var dlg = document.getElementById("mobile-nav");
  var toggle = document.querySelector(".sidebar-toggle");
  if (!dlg || !toggle || typeof dlg.showModal !== "function") return;
  var body = dlg.querySelector(".mnav__body");

  document.querySelectorAll(".menus > .menu-item").forEach(function (item) {
    var id = item.getAttribute("aria-controls");
    var label = item.textContent.trim();
    if (!id) { // plain link (Security, Customer Stories)
      var a = document.createElement("a");
      a.className = "mnav__link"; a.href = item.getAttribute("href"); a.textContent = label;
      body.appendChild(a);
      return;
    }
    var panel = document.getElementById(id);
    var group = document.createElement("details");
    group.className = "mnav__group";
    var sum = document.createElement("summary");
    sum.className = "mnav__link";
    sum.textContent = label;
    group.appendChild(sum);
    var list = document.createElement("ul");
    list.className = "mnav__list";
    panel.querySelectorAll(".mega__item").forEach(function (src) {
      var li = document.createElement("li");
      var a = src.cloneNode(true);
      a.className = "mnav__item";
      a.removeAttribute("tabindex");
      var desc = a.querySelector(".mega__desc"); if (desc) desc.remove();
      var icon = a.querySelector(".mega__icon"); if (icon) icon.className = "mnav__icon";
      li.appendChild(a); list.appendChild(li);
    });
    var all = panel.querySelector(".mega__all");
    if (all) {
      var li2 = document.createElement("li");
      var more = document.createElement("a");
      more.className = "mnav__all"; more.href = all.getAttribute("href");
      more.textContent = all.textContent.trim();
      li2.appendChild(more); list.appendChild(li2);
    }
    group.appendChild(list);
    // Only one group open at a time keeps the drawer short
    group.addEventListener("toggle", function () {
      if (!group.open) return;
      body.querySelectorAll(".mnav__group[open]").forEach(function (g) { if (g !== group) g.open = false; });
    });
    body.appendChild(group);
  });

  function open() {
    dlg.showModal();
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("has-dialog");
  }
  function close() { if (dlg.open) dlg.close(); }

  toggle.addEventListener("click", open);
  dlg.querySelector(".mnav__close").addEventListener("click", close);
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg) { close(); return; } // backdrop
    var a = e.target.closest("a");
    if (!a) return;
    var seg = a.getAttribute("data-segment-link");
    if (seg) { var tab = document.getElementById("tab-" + seg); if (tab) tab.click(); }
    var href = a.getAttribute("href") || "";
    var target = href.length > 1 && href.charAt(0) === "#" ? document.getElementById(href.slice(1)) : null;
    if (!target) { close(); return; } // placeholder links: the toast handler explains
    // Close first (unlocks scrolling, skips refocusing the hamburger), then jump to the section
    e.preventDefault();
    pending = { target: target, href: href };
    close();
  });
  // The browser restores focus to the hamburger when a modal dialog closes (which scrolls
  // to the top), so the jump to the chosen section runs after that, in the close handler.
  var pending = null;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  dlg.addEventListener("close", function () {
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("has-dialog");
    body.querySelectorAll(".mnav__group[open]").forEach(function (g) { g.open = false; });
    if (!pending) { toggle.focus({ preventScroll: true }); return; }
    var p = pending; pending = null;
    history.pushState(null, "", p.href);
    p.target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  });

  // Language switch is visual only for now (no EN copy yet)
  dlg.querySelectorAll(".mnav__lang-btn").forEach(function (b, _, all) {
    b.addEventListener("click", function () {
      Array.prototype.forEach.call(dlg.querySelectorAll(".mnav__lang-btn"), function (x) {
        x.classList.toggle("is-active", x === b); x.setAttribute("aria-pressed", String(x === b));
      });
    });
  });
})();

// ----- Placeholder links (href="#"): no jump to the top of the page -----
// Destinations aren't available yet; tell the user instead of silently scrolling to the top.
// When a real URL is set on a link, this handler no longer applies to it.
(function () {
  var toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  document.body.appendChild(toast);
  var timer;

  function show(msg) {
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove("is-visible"); }, 2600);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href="#"]');
    if (!a) return;
    e.preventDefault();
    show("Halaman ini sedang disiapkan. Segera tersedia.");
  });
})();

// ----- Footer: keep the copyright year current -----
document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

// ----- Floating bar: hide while the reader is idle, bring it back on any activity -----
(function () {
  var nav = document.querySelector(".navbar");
  if (!nav) return;
  var IDLE_MS = 2500; // no mouse / scroll / touch / key input for this long = "reading"
  var timer = null;

  function busy() {
    // Never hide while the user is interacting with the navigation itself
    return !nav.classList.contains("is-compact") ||
      nav.matches(":hover") ||
      nav.contains(document.activeElement) ||
      document.body.classList.contains("has-dialog") ||
      !!nav.querySelector('[aria-expanded="true"]');
  }
  function arm() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (busy()) { arm(); return; }
      nav.classList.add("is-idle");
    }, IDLE_MS);
  }
  function wake() {
    if (nav.classList.contains("is-idle")) nav.classList.remove("is-idle");
    arm();
  }

  var last = 0;
  function onActivity() {
    var now = Date.now();
    if (now - last < 100) return; // mousemove fires a lot; 10×/s is plenty
    last = now;
    wake();
  }
  ["mousemove", "scroll", "wheel", "touchstart", "keydown", "pointerdown"].forEach(function (type) {
    window.addEventListener(type, onActivity, { passive: true });
  });
  nav.addEventListener("focusin", wake);
  arm();
})();
