/* Hasan Adra portfolio: motion layer. Everything here enhances plain HTML;
   if this file fails, the page still reads in full. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement, body = doc.body;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var DPR = Math.min(devicePixelRatio || 1, 2);
  var $ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var raf = requestAnimationFrame;
  var scrollFns = [];
  function onScroll(fn) { scrollFns.push(fn); }
  var ticking = false;
  addEventListener("scroll", function () { if (!ticking) { ticking = true; raf(function () { ticking = false; scrollFns.forEach(function (f) { f(); }); }); } }, { passive: true });

  /* ---------- clock ---------- */
  var clock = doc.getElementById("clock");
  function tick() { try { clock.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Riyadh" }).format(new Date()); } catch (e) {} }
  if (clock) { tick(); setInterval(tick, 15000); }

  /* ---------- header, progress, current section ---------- */
  var bar = doc.querySelector(".bar"), prog = doc.querySelector(".progress i"), lastY = scrollY;
  function barState() {
    var y = scrollY;
    bar.classList.toggle("scrolled", y > 10);
    bar.classList.toggle("away", y > 400 && y > lastY + 2 && !bar.matches(":hover, :focus-within"));
    if (y < lastY - 2) bar.classList.remove("away");
    lastY = y;
    var max = root.scrollHeight - innerHeight;
    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
  }
  onScroll(barState); barState();
  root.style.setProperty("--bar-h", bar.offsetHeight + "px");

  var navLinks = $(".bar nav a");
  var secs = navLinks.map(function (a) { return doc.querySelector(a.getAttribute("href")); });
  function navState() {
    var mid = innerHeight * 0.35, cur = -1;
    secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top < mid) cur = i; });
    navLinks.forEach(function (a, i) { a.classList.toggle("cur-sec", i === cur); });
  }
  onScroll(navState); navState();

  /* ---------- ground changes with the chapter in view ---------- */
  var themed = $("[data-theme]");
  function themeState() {
    var mid = innerHeight * 0.5, t = "dark";
    themed.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) t = s.getAttribute("data-theme"); });
    /* a short closing section never reaches the middle of the screen: once it is well in view, it sets the theme */
    var last = themed[themed.length - 1], lr = last && last.getBoundingClientRect();
    if (lr && lr.top < innerHeight * 0.7) t = last.getAttribute("data-theme");
    body.classList.toggle("light", t === "light");
    var m = doc.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "light" ? "#EDE9E1" : "#08090B";
  }
  onScroll(themeState); themeState();

  /* ---------- second voice: the last word of each chapter title in serif italic ---------- */
  $(".think h2, .op h2, .band h2, .case-head h2, .sec-title").forEach(function (h) {
    if (h.querySelector("em")) return;
    var last = h.lastChild;
    if (!last || last.nodeType !== 3) return;
    var m = last.textContent.match(/^([\s\S]*?)(\S+)(\s*)$/);
    if (!m) return;
    var em = doc.createElement("em"); em.textContent = m[2];
    last.textContent = m[1];
    h.appendChild(em);
    if (m[3]) h.appendChild(doc.createTextNode(m[3]));
  });

  /* ---------- lightbox (works with or without motion) ---------- */
  var lb = doc.createElement("div");
  lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Image viewer");
  lb.innerHTML = '<img alt=""><p></p><button type="button" aria-label="Close">\u2715</button>';
  body.appendChild(lb);
  var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("p"), lbBtn = lb.querySelector("button"), lbFrom = null;
  function lbOpen(img) {
    lbFrom = img; lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
    var fc = img.closest("figure") && img.closest("figure").querySelector("figcaption");
    lbCap.textContent = fc ? fc.textContent : "";
    lb.classList.add("open"); if (window.__lenis) window.__lenis.stop(); lbBtn.focus();
  }
  function lbClose() { lb.classList.remove("open"); if (window.__lenis) window.__lenis.start(); if (lbFrom) lbFrom.focus(); }
  lb.addEventListener("click", lbClose);
  addEventListener("keydown", function (e) { if (e.key === "Escape" && lb.classList.contains("open")) lbClose(); });
  $(".hgal img, .shots img").forEach(function (img) {
    img.tabIndex = 0; img.setAttribute("role", "button");
    img.addEventListener("click", function () { lbOpen(img); });
    img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); lbOpen(img); } });
  });

  /* ---------- video ---------- */
  var vid = doc.querySelector(".vframe video"), vbtn = doc.querySelector(".vsound"), vbar = doc.querySelector(".vbar i");
  if (vid && vbtn) {
    vbtn.hidden = false;
    var setSound = function (on) { vid.muted = !on; vbtn.setAttribute("aria-pressed", on ? "true" : "false"); vbtn.querySelector("b").textContent = on ? "Sound off" : "Sound on"; };
    vbtn.addEventListener("click", function () { setSound(vid.muted); if (vid.paused) vid.play().catch(function () {}); });
    vid.addEventListener("timeupdate", function () { if (vbar && vid.duration) vbar.style.transform = "scaleX(" + (vid.currentTime / vid.duration).toFixed(4) + ")"; });
    if (!reduce) {
      vid.removeAttribute("controls");
      vid.addEventListener("click", function () { vid.paused ? vid.play().catch(function () {}) : vid.pause(); });
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) vid.play().catch(function () {});
        else { vid.pause(); if (!vid.muted) setSound(false); }
      }, { threshold: 0.35 }).observe(vid);
    }
  }

  /* ---------- audio player with a live waveform ---------- */
  var abox = doc.querySelector(".audio"), au = abox && abox.querySelector("audio");
  if (au) {
    au.removeAttribute("controls");
    var ui = doc.createElement("div"); ui.style.display = "contents";
    ui.innerHTML = '<button class="aplay" type="button" aria-label="Play sample"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l13-7.5z"/></svg></button><div class="awave" role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0"><span class="atime">0:00</span><canvas></canvas></div>';
    abox.insertBefore(ui, au);
    var ap = ui.querySelector(".aplay"), aw = ui.querySelector(".awave"), ac = aw.querySelector("canvas"), at = aw.querySelector(".atime"), actx = ac.getContext("2d");
    var N = 96, base = [], seed = 7;
    for (var i = 0; i < N; i++) { seed = (seed * 9301 + 49297) % 233280; base.push(0.25 + 0.75 * Math.abs(Math.sin(i * 0.37) * 0.6 + (seed / 233280) * 0.5)); }
    var an = null, freq = null, lvl = new Array(N).fill(0);
    var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15l13-7.5z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>';
    var fmt = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); };
    function wave() {
      var w = aw.clientWidth, h = aw.clientHeight;
      if (ac.width !== w * DPR) { ac.width = w * DPR; ac.height = h * DPR; }
      actx.setTransform(DPR, 0, 0, DPR, 0, 0); actx.clearRect(0, 0, w, h);
      if (an && !au.paused) { an.getByteFrequencyData(freq); }
      var p = au.duration ? au.currentTime / au.duration : 0, gap = w / N, cs = getComputedStyle(body);
      for (var i = 0; i < N; i++) {
        var f = an && !au.paused ? freq[Math.floor(i / N * freq.length * 0.7)] / 255 : 0;
        lvl[i] += (f - lvl[i]) * 0.25;
        var bh = Math.max(3, h * (base[i] * 0.55 + lvl[i] * 0.45));
        actx.fillStyle = i / N < p ? "#5CF2B0" : cs.getPropertyValue("--track") || "#2A2E33";
        actx.fillRect(i * gap, (h - bh) / 2, Math.max(1.5, gap * 0.5), bh);
      }
      at.textContent = fmt(au.currentTime) + " / " + fmt(au.duration);
      aw.setAttribute("aria-valuenow", Math.round(p * 100));
      if (!au.paused) raf(wave);
    }
    ap.addEventListener("click", function () {
      if (!an && window.AudioContext) {
        try { var C = new AudioContext(), srcN = C.createMediaElementSource(au); an = C.createAnalyser(); an.fftSize = 256; freq = new Uint8Array(an.frequencyBinCount); srcN.connect(an); an.connect(C.destination); } catch (e) { an = null; }
      }
      if (au.paused) { au.play(); } else { au.pause(); }
    });
    au.addEventListener("play", function () { ap.innerHTML = PAUSE; ap.setAttribute("aria-label", "Pause sample"); raf(wave); });
    au.addEventListener("pause", function () { ap.innerHTML = PLAY; ap.setAttribute("aria-label", "Play sample"); wave(); });
    au.addEventListener("loadedmetadata", wave);
    aw.addEventListener("click", function (e) { var r = aw.getBoundingClientRect(); if (au.duration) { au.currentTime = (e.clientX - r.left) / r.width * au.duration; wave(); } });
    aw.addEventListener("keydown", function (e) { if (!au.duration) return; if (e.key === "ArrowRight") au.currentTime = Math.min(au.duration, au.currentTime + 5); if (e.key === "ArrowLeft") au.currentTime = Math.max(0, au.currentTime - 5); wave(); });
    addEventListener("resize", wave); setTimeout(wave, 50);
  }

  /* ---------- the gallery scrolls sideways while the page scrolls down ---------- */
  var gal = doc.querySelector("[data-gallery]"), gtrack = gal && gal.querySelector(".hgal-track");
  if (gal) {
    var count = doc.createElement("span"); count.className = "hgal-count"; count.setAttribute("aria-hidden", "true");
    var nfig = gtrack.children.length;
    $("img", gtrack).forEach(function (im) { im.loading = "eager"; });
    gal.appendChild(count);
    var pinned = false, dist = 0;
    var layoutGal = function () {
      var want = !reduce && innerWidth >= 980;
      root.classList.toggle("pinned", want); pinned = want;
      if (want) { dist = Math.max(0, gtrack.scrollWidth - innerWidth); gal.style.height = (dist + innerHeight) + "px"; }
      else { gal.style.height = ""; gtrack.style.transform = ""; }
      galScroll();
    };
    var galScroll = function () {
      var p = 0;
      if (pinned) { p = dist ? clamp(-gal.getBoundingClientRect().top / dist, 0, 1) : 0; gtrack.style.transform = "translate3d(" + (-p * dist).toFixed(1) + "px,0,0)"; }
      else { var pin = gal.querySelector(".hgal-pin"); p = pin.scrollWidth > pin.clientWidth ? pin.scrollLeft / (pin.scrollWidth - pin.clientWidth) : 0; }
      var k = Math.min(nfig, Math.floor(p * (nfig - 1) + 1.5));
      count.textContent = ("0" + k).slice(-2) + " / " + ("0" + nfig).slice(-2);
    };
    gal.querySelector(".hgal-pin").addEventListener("scroll", galScroll, { passive: true });
    onScroll(galScroll);
    addEventListener("resize", layoutGal);
    addEventListener("load", layoutGal);
    $("img", gtrack).forEach(function (im) { if (!im.complete) im.addEventListener("load", layoutGal); });
    layoutGal();
  }

  /* ---------- chapter rail (desktop) and chapter pill (narrow screens) ---------- */
  var chapters = $("[data-theme]").filter(function (el) { return !el.matches(".nums, .marquee, .end"); });
  function chapterName(el) {
    if (el.classList.contains("hero")) return "Intro";
    var n = el.querySelector(".n"); if (n && /\//.test(n.textContent)) return n.textContent.split("/").pop().trim();
    var l = el.querySelector(".label, .n"); if (l) return l.textContent.trim().replace(/^How I lead marketing$/i, "Approach").replace(/^The operation$/i, "Operation");
    var h = el.querySelector("h2"); return h ? h.textContent.trim() : "";
  }
  chapters.forEach(function (el, i) { if (!el.id) el.id = "ch-" + (i + 1); });
  var rail = doc.createElement("nav"); rail.className = "rail"; rail.setAttribute("aria-label", "Chapters");
  var pad = function (n) { return ("0" + n).slice(-2); };
  rail.innerHTML = '<span class="rail-count"><b>01</b> / ' + pad(chapters.length) + "</span>" +
    chapters.map(function (el) { return '<a href="#' + el.id + '"><span>' + chapterName(el) + "</span><i></i></a>"; }).join("") +
    '<span class="rail-step"><button type="button" data-step="-1" aria-label="Previous chapter">\u2191</button><button type="button" data-step="1" aria-label="Next chapter">\u2193</button></span>';
  body.appendChild(rail);
  var pill = doc.createElement("div"); pill.className = "pill";
  pill.innerHTML = '<em></em><span></span><button type="button" data-step="-1" aria-label="Previous chapter">\u2191</button><button type="button" data-step="1" aria-label="Next chapter">\u2193</button>';
  body.appendChild(pill);
  var railLinks = $("a", rail), cIdx = 0;
  function goChapter(i) {
    i = clamp(i, 0, chapters.length - 1);
    var t = chapters[i], y = t.getBoundingClientRect().top + scrollY - (i ? bar.offsetHeight + 8 : 0);
    if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  }
  $("button[data-step]").forEach(function (b) { b.addEventListener("click", function () { goChapter(cIdx + +b.getAttribute("data-step")); }); });
  railLinks.forEach(function (a, i) { a.addEventListener("click", function (e) { e.preventDefault(); goChapter(i); }); });
  function chapterState() {
    var line = innerHeight * 0.4, cur = 0;
    chapters.forEach(function (c, i) { if (c.getBoundingClientRect().top <= line) cur = i; });
    cIdx = cur;
    railLinks.forEach(function (a, i) { a.classList.toggle("on", i === cur); if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    rail.querySelector(".rail-count b").textContent = pad(cur + 1);
    pill.querySelector("em").textContent = pad(cur + 1) + " / " + pad(chapters.length);
    pill.querySelector("span").textContent = chapterName(chapters[cur]);
    $("button[data-step='-1']").forEach(function (b) { b.disabled = cur === 0; });
    $("button[data-step='1']").forEach(function (b) { b.disabled = cur === chapters.length - 1; });
    var atTop = scrollY < innerHeight * 0.5, overGal = root.classList.contains("pinned") && (function () { var g = doc.querySelector("[data-gallery]"); if (!g) return false; var r = g.getBoundingClientRect(); return r.top < 0 && r.bottom > innerHeight; })();
    rail.classList.toggle("hide", atTop || overGal);
    pill.classList.toggle("hide", atTop);
  }
  onScroll(chapterState); chapterState();
  addEventListener("keydown", function (e) {
    if (e.target.closest("input, textarea, [contenteditable], audio, video, .awave") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "PageDown" && e.shiftKey) { e.preventDefault(); goChapter(cIdx + 1); }
    if (e.key === "PageUp" && e.shiftKey) { e.preventDefault(); goChapter(cIdx - 1); }
  });

  if (reduce) { drawDots(true); drawNet(true); return; }

  /* ---------- In 3D: each render wipes up over the last as you scroll; the image drifts and follows the pointer ---------- */
  (function c3d() {
    var stage = doc.querySelector("[data-c3d]"); if (!stage || matchMedia("print").matches) return;
    var figs = $("figure", stage), imgs = figs.map(function (f) { return f.querySelector("img"); }), n = figs.length;
    imgs.forEach(function (i) { i.loading = "eager"; });
    root.classList.add("c3d-on"); stage.style.setProperty("--n", n + 1);
    var bar = stage.querySelector(".c3d-bar i"), count = stage.querySelector(".c3d-count"), mx = 0, my = 0, tx = 0, ty = 0, last = -1;
    var cap = doc.createElement("div"); cap.className = "c3d-cap"; cap.setAttribute("aria-hidden", "true"); cap.innerHTML = "<b></b><span></span>";
    stage.querySelector(".c3d-sticky").appendChild(cap);
    function setCap(i) {
      var fc = figs[i].querySelector("figcaption");
      cap.classList.add("swap"); cap.firstChild.textContent = fc.querySelector("b").textContent; cap.lastChild.textContent = fc.querySelector("span").textContent;
      void cap.offsetWidth; cap.classList.remove("swap");
    }
    stage.addEventListener("pointermove", function (e) { var r = stage.querySelector(".c3d-sticky").getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
    stage.addEventListener("pointerleave", function () { mx = my = 0; });
    function frame() {
      var r = stage.getBoundingClientRect(), span = r.height - innerHeight;
      if (r.bottom < 0 || r.top > innerHeight) return;
      var p = span > 0 ? clamp(-r.top / span, 0, 1) : 0, pos = p * (n - 1);
      tx += (mx - tx) * .08; ty += (my - ty) * .08;
      /* each render holds, then the next wipes in over the middle of its step */
      var wipe = function (i) { return clamp((pos - (i - 1)) * 1.8 - .45, 0, 1); };
      var cur = 0; for (var k = 1; k < n; k++) if (wipe(k) >= .5) cur = k;
      figs.forEach(function (f, i) {
        var local = wipe(i), e = local < .5 ? 4 * local * local * local : 1 - Math.pow(-2 * local + 2, 3) / 2;
        if (i) f.style.clipPath = "inset(" + (100 * (1 - e)).toFixed(2) + "% 0 0 0)";
        var own = pos - i, s = 1.06 - .05 * clamp(own + 1, 0, 2) / 2;
        imgs[i].style.transform = "translate3d(" + (-tx * 22).toFixed(1) + "px," + (own * -36 - ty * 16).toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
      });
      if (cur !== last) { setCap(cur); count.textContent = ("0" + (cur + 1)).slice(-2) + " / " + ("0" + n).slice(-2); last = cur; }
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    }
    onScroll(frame); frame();
    (function tick() { if (Math.abs(mx - tx) + Math.abs(my - ty) > .001) frame(); requestAnimationFrame(tick); })();
  })();

  /* ---------- the CISO Brief:the booklet turns, opens the Arabic way, and the camera finds the credit ---------- */
  (function brief() {
    var book = doc.querySelector(".book"), fig = book && book.querySelector(":scope > figure");
    if (!fig) return;
    var st = doc.createElement("div"); st.className = "brief"; st.setAttribute("aria-hidden", "true");
    st.innerHTML = '<div class="brief-sticky"><i class="bk-glow"></i><div class="bk-steps"><span>Cover</span><span>Open</span><span>Credit</span></div>' +
      '<i class="bk-shadow"></i><div class="bk-cam"><div class="bk">' +
      '<div class="bk-back"></div><div class="bk-page"><div class="bk-hl"><svg preserveAspectRatio="none" viewBox="0 0 100 100"><rect x="1" y="1" width="98" height="98" rx="4" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" vector-effect="non-scaling-stroke"></rect></svg></div></div>' +
      '<div class="bk-fore"></div><div class="bk-top"></div><div class="bk-bot"></div><div class="bk-spine"></div>' +
      '<div class="bk-cover"><b></b><i></i></div></div></div>' +
      '<span class="bk-tag"><i></i>Management and supervision · Hasan Adra</span></div>';
    fig.after(st); book.classList.add("brief-on");
    var cam = st.querySelector(".bk-cam"), bk = st.querySelector(".bk"), cover = st.querySelector(".bk-cover"), sh = st.querySelector(".bk-shadow"),
        rect = st.querySelector(".bk-hl rect"), hl = st.querySelector(".bk-hl"), tag = st.querySelector(".bk-tag"), steps = $(".bk-steps span", st), sheenEl = st.querySelector(".bk-cover b");
    var W = 320, H = 454;
    var seg = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    function size() {
      var colW = st.clientWidth, vh = innerHeight;
      W = Math.round(Math.min(colW / 2.35, (vh - 220) * 704 / 999, 420)); H = W * 999 / 704;
      st.style.setProperty("--bw", W + "px"); st.style.setProperty("--t", Math.max(8, Math.round(W * 0.035)) + "px");
      frame();
    }
    function frame() {
      var r = st.getBoundingClientRect(), span = r.height - innerHeight;
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      var p = span > 0 ? clamp(-r.top / span, 0, 1) : 0;
      var a = ease(seg(p, 0, .3)), b = ease(seg(p, .24, .6)), c = ease(seg(p, .6, .9)), d = seg(p, .66, .92);
      /* 1: from a tilted object to face-on */
      var rx = 16 * (1 - a), ry = -30 * (1 - a), rz = 5 * (1 - a);
      /* 2: the cover swings open around the spine (right edge, as an Arabic book) */
      cover.style.transform = "rotateY(" + (174 * b).toFixed(2) + "deg)";
      var shift = -0.5 * W * b;
      bk.style.transform = "translateX(" + shift.toFixed(1) + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) rotateZ(" + rz.toFixed(2) + "deg)";
      sheenEl.style.setProperty("--sheen", (100 - 100 * a) + "%");
      /* 3: the camera moves to the credit */
      var z = 1 + 1.25 * c, px = -W / 2 + shift + 0.27 * W, py = -H / 2 + 0.465 * H;
      cam.style.transform = "translate(" + (-px * z * c).toFixed(1) + "px," + (-py * z * c).toFixed(1) + "px) scale(" + z.toFixed(3) + ")";
      sh.style.transform = "translateX(" + (shift * .6).toFixed(1) + "px) scale(" + (0.55 + 0.45 * b).toFixed(3) + "," + (1 - c * .6).toFixed(3) + ")";
      sh.style.opacity = (1 - c).toFixed(3);
      rect.style.strokeDashoffset = (1 - d).toFixed(3);
      hl.style.boxShadow = "0 0 0 3000px rgba(4,6,6," + (0.62 * d).toFixed(3) + ")";
      tag.style.opacity = seg(p, .82, .92).toFixed(3);
      var s = p < .3 ? 0 : p < .62 ? 1 : 2; steps.forEach(function (e, i) { e.classList.toggle("on", i === s); });
    }
    onScroll(frame); addEventListener("resize", size); size();
  })();

  /* ================= motion from here on ================= */

  /* smooth scrolling, when the library is there (it loads async, so it never holds this file back) */
  var lenisTag = doc.getElementById("lenis-lib");
  if (window.Lenis) initLenis();
  else if (lenisTag) lenisTag.addEventListener("load", initLenis);
  function initLenis() {
    if (!window.Lenis || window.__lenis) return;
    try {
      var lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1 });
      window.__lenis = lenis;
      lenis.on("scroll", function () { scrollFns.forEach(function (f) { f(); }); });
      (function lr(t) { lenis.raf(t); raf(lr); })(performance.now());
      $('a[href^="#"]').forEach(function (a) {
        a.addEventListener("click", function (e) {
          var id = a.getAttribute("href"), t = id === "#top" ? 0 : doc.querySelector(id);
          if (t === null) return;
          e.preventDefault();
          lenis.scrollTo(t, { offset: t ? -(bar.offsetHeight + 16) : 0, duration: 1.6 });
          history.replaceState(null, "", id);
        });
      });
    } catch (e) {}
  }

  /* preloader: a short count, then the curtain lifts */
  var pre = doc.createElement("div");
  pre.className = "pre"; pre.setAttribute("aria-hidden", "true");
  pre.innerHTML = "<i></i><span>Hasan Adra</span><b>0</b>";
  body.appendChild(pre);
  var pb = pre.querySelector("b"), pl = pre.querySelector("i"), t0 = performance.now();
  (function pc(now) {
    var p = clamp((now - t0) / 1100, 0, 1), e = 1 - Math.pow(1 - p, 3);
    pb.textContent = Math.round(e * 100); pl.style.width = (e * 100) + "%";
    if (p < 1) raf(pc);
    else { pre.classList.add("done"); setTimeout(function () { body.classList.add("loaded"); }, 250); setTimeout(function () { pre.remove(); }, 1300); }
  })(t0);

  /* headline assembles word by word */
  var h1 = doc.querySelector(".hero h1"), wn = 0;
  if (h1) (function split(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = doc.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(" ")); return; }
          var w = doc.createElement("span"); w.className = "w";
          var s = doc.createElement("span"); s.textContent = part; s.style.transitionDelay = (wn++ * 80) + "ms";
          w.appendChild(s); frag.appendChild(w);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1) split(node);
    });
  })(h1);

  /* reveals, counters and charts */
  var targets = $(".who, .nums .wrap > div, .think-head, .think li, .band .wrap > *, .srcs > *, .op .wrap > *, .case-head > div, .hero4 > div, .chart, .src, .posts figure, .vframe, .vlist .en a, .en a, .sub, .feat, .book > div:not(.brief), .book > figure, .cols > div, .audio, .notice, .writing li, .path li, .sec-title, .totop, .g-one figure, .c3d-link");
  var seen = new Set();
  targets.forEach(function (el) {
    if (seen.has(el)) return; seen.add(el);
    el.classList.add("rv");
    var i = Array.prototype.indexOf.call(el.parentNode.children, el);
    el.style.transitionDelay = ((i % 4) * 90) + "ms";
  });
  $(".chart").forEach(function (c) { c.classList.add("grow"); });
  $(".g-one figure").forEach(function (f) { f.classList.add("clip"); });
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      el.classList.add("in"); io.unobserve(el);
      setTimeout(function () { el.classList.remove("rv"); el.style.transitionDelay = ""; }, 1700 + (parseFloat(el.style.transitionDelay) || 0));
      $(".nums b, .hero4 b, .srcs b", e.target).forEach(countUp);
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
  $(".rv, .clip").forEach(function (el) { io.observe(el); });

  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    var m = el.textContent.trim().match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
    if (!m) return;
    var raw = m[2], end = parseFloat(raw.replace(/,/g, "")), dec = (raw.split(".")[1] || "").length, comma = raw.indexOf(",") > -1, s0 = performance.now();
    (function step(now) {
      var p = clamp((now - s0) / 1900, 0, 1), k = p === 1 ? 1 : 1 - Math.pow(2, -10 * p), v = (end * k).toFixed(dec);
      if (comma) { var parts = v.split("."); parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); v = parts.join("."); }
      el.textContent = m[1] + v + m[3];
      if (p < 1) raf(step);
    })(s0);
  }

  /* marquee: drifts, speeds up and turns with the scroll */
  var track = doc.querySelector(".mq-track");
  if (track) {
    track.innerHTML = track.innerHTML + track.innerHTML + track.innerHTML;
    var mx = 0, dir = -1, vel = 0, ly = scrollY, on = true;
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; }).observe(track.parentNode);
    (function loop() {
      var y = scrollY, dy = y - ly; ly = y;
      if (dy) dir = dy > 0 ? -1 : 1;
      vel += (Math.min(Math.abs(dy), 80) * 0.3 - vel) * 0.08;
      if (on && !doc.hidden) {
        mx += dir * (0.7 + vel); var w = track.scrollWidth / 3;
        if (mx <= -w) mx += w; if (mx > 0) mx -= w;
        track.style.transform = "translate3d(" + mx.toFixed(1) + "px,0,0) skewX(" + (-dir * Math.min(vel, 12) * 0.6).toFixed(2) + "deg)";
      }
      raf(loop);
    })();
  }

  /* the book cover settles as it comes into view */
  var cover = doc.querySelector(".g-one figure img");
  if (cover) onScroll(function () {
    var r = cover.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    var p = clamp(1 - (r.top + r.height / 2) / (innerHeight + r.height / 2), 0, 1);
    cover.style.transform = "scale(" + (1.12 - p * 0.12).toFixed(4) + ") translateY(" + ((0.5 - p) * 30).toFixed(1) + "px)";
  });

  /* posts lean toward the pointer */
  if (fine) $(".posts figure").forEach(function (f) {
    f.addEventListener("mousemove", function (e) { var r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; f.style.transform = "rotateY(" + (x * 12).toFixed(2) + "deg) rotateX(" + (-y * 12).toFixed(2) + "deg) translateZ(20px)"; });
    f.addEventListener("mouseleave", function () { f.style.transform = ""; });
  });

  /* magnetic buttons */
  if (fine) $(".totop, .vsound, .aplay").forEach(function (b) {
    b.addEventListener("mousemove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .25).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * .3).toFixed(1) + "px)"; });
    b.addEventListener("mouseleave", function () { b.style.transform = ""; });
  });

  /* cursor with a label over things you can open */
  if (fine) {
    var cur = doc.createElement("div"); cur.className = "cur"; cur.setAttribute("aria-hidden", "true");
    cur.innerHTML = "<i></i><b></b>"; body.appendChild(cur);
    var cl = cur.querySelector("b"), px = 0, py = 0, qx = 0, qy = 0;
    addEventListener("mousemove", function (e) { if (!cur.classList.contains("live")) { qx = e.clientX; qy = e.clientY; cur.classList.add("live"); } px = e.clientX; py = e.clientY; }, { passive: true });
    root.addEventListener("mouseleave", function () { cur.classList.remove("live"); });
    doc.addEventListener("mouseover", function (e) {
      var t = e.target, lbl = "";
      if (t.closest(".hgal img, .shots img")) lbl = "View";
      else if (t.closest(".vframe video")) lbl = vid && vid.paused ? "Play" : "Pause";
      else if (t.closest(".awave")) lbl = "Seek";
      cl.textContent = lbl;
      cur.classList.toggle("lbl", !!lbl);
      cur.classList.toggle("link", !lbl && !!t.closest("a, button"));
    });
    (function cf() { qx += (px - qx) * 0.2; qy += (py - qy) * 0.2; cur.style.transform = "translate3d(" + qx.toFixed(1) + "px," + qy.toFixed(1) + "px,0)"; raf(cf); })();
  }

  drawDots(false); drawNet(false);

  /* ---------- hero: noise gathers into the monogram, answers the pointer, scatters on scroll ---------- */
  function drawDots(still) {
    var cv = doc.getElementById("dots"); if (!cv) return;
    var ctx = cv.getContext("2d"), host = cv.parentNode, hero = host.parentNode, glow = host.querySelector(".glow");
    var W, H, P = [], mouse = { x: -9999, y: -9999 }, run = true, gx = 0, gy = 0;
    function build() {
      W = host.clientWidth; H = host.clientHeight;
      cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var off = doc.createElement("canvas"); off.width = W; off.height = H;
      var o = off.getContext("2d"), fam = "px 'Bricolage Grotesque', 'IBM Plex Sans', sans-serif";
      o.font = "800 100" + fam; o.textAlign = "center"; o.textBaseline = "middle";
      var w100 = o.measureText("HA").width, hr = host.getBoundingClientRect(), h1r = hero.querySelector("h1").getBoundingClientRect();
      var mobile = W < 860, bx0, bx1, by0, by1;
      if (mobile) { bx0 = W * 0.08; bx1 = W * 0.92; by0 = bar.offsetHeight + 20; by1 = h1r.top - hr.top - 30; }
      else { var wr = hero.querySelector(".who").getBoundingClientRect(); bx0 = wr.left - hr.left - 40; bx1 = W - 40; by0 = bar.offsetHeight + 30; by1 = wr.top - hr.top - 40; }
      var size = Math.max(60, Math.min((bx1 - bx0) * 100 / w100, (by1 - by0) / 0.78));
      o.font = "800 " + size + fam; o.fillStyle = "#000";
      o.fillText("HA", (bx0 + bx1) / 2, (by0 + by1) / 2);
      var data = o.getImageData(0, 0, W, H).data, gap = mobile ? 4 : 5; P = [];
      for (var y = 0; y < H; y += gap) for (var x = 0; x < W; x += gap) {
        if (data[(y * W + x) * 4 + 3] > 128) {
          var a = Math.random() * 6.283, r = 140 + Math.random() * Math.max(W, H) * 0.7;
          P.push({ hx: x, hy: y, x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, dx: Math.cos(a) * r, dy: Math.sin(a) * r, s: 1 + Math.random() * 1.4, c: Math.random() < .12 ? "#5CF2B0" : "#EDE9E1", f: false });
        }
      }
      for (var i = 0, n = mobile ? 90 : 240; i < n; i++) P.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, s: 1 + Math.random() * 1.4, c: i % 4 ? "#6B6F75" : "#5CF2B0", f: true });
      if (still) P.forEach(function (p) { if (!p.f) { p.x = p.hx; p.y = p.hy; } });
    }
    function frame() {
      var hb = hero.getBoundingClientRect(), pr = clamp(-hb.top / (hb.height * 0.75), 0, 1), e = pr * pr * (3 - 2 * pr);
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i];
        if (p.f) { p.x += p.vx; p.y += p.vy; if (p.x < 0) p.x = W; if (p.x > W) p.x = 0; if (p.y < 0) p.y = H; if (p.y > H) p.y = 0; }
        else {
          var tx = p.hx + p.dx * e, ty = p.hy + p.dy * e, mdx = p.x - mouse.x, mdy = p.y - mouse.y, d2 = mdx * mdx + mdy * mdy;
          if (d2 < 12000) { var d = Math.sqrt(d2) || 1, fz = (110 - d) / 110 * 7; p.vx += mdx / d * fz; p.vy += mdy / d * fz; }
          p.vx += (tx - p.x) * 0.035; p.vy += (ty - p.y) * 0.035; p.vx *= 0.84; p.vy *= 0.84; p.x += p.vx; p.y += p.vy;
        }
        ctx.globalAlpha = p.f ? .5 : 1 - e * .7; ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      ctx.globalAlpha = 1;
      if (glow && mouse.x > -999) { gx += (mouse.x - gx) * 0.06; gy += (mouse.y - gy) * 0.06; glow.style.transform = "translate3d(" + gx.toFixed(1) + "px," + gy.toFixed(1) + "px,0)"; }
    }
    function go() {
      build();
      if (still) { frame(); return; }
      gx = W * 0.75; gy = H * 0.3;
      new IntersectionObserver(function (en) { run = en[0].isIntersecting; }).observe(hero);
      hero.addEventListener("mousemove", function (ev) { var r = cv.getBoundingClientRect(); mouse.x = ev.clientX - r.left; mouse.y = ev.clientY - r.top; });
      hero.addEventListener("mouseleave", function () { mouse.x = mouse.y = -9999; });
      var rw = W; addEventListener("resize", function () { if (Math.abs(host.clientWidth - rw) > 40) { rw = host.clientWidth; build(); } });
      (function loop() { if (run && !doc.hidden) frame(); raf(loop); })();
    }
    var start = function () { setTimeout(go, 60); };
    (doc.fonts && doc.fonts.load) ? doc.fonts.load("800 100px 'Bricolage Grotesque'").then(start, start) : start();
  }

  /* ---------- the market band: a slow network of points ---------- */
  function drawNet(still) {
    var cv = doc.getElementById("net"); if (!cv) {
      var band = doc.querySelector(".band"); if (!band) return;
      cv = doc.createElement("canvas"); cv.id = "net"; cv.setAttribute("aria-hidden", "true"); band.insertBefore(cv, band.firstChild);
    }
    var ctx = cv.getContext("2d"), host = cv.parentNode, W, H, N = [], run = false, m = { x: -9999, y: -9999 };
    function build() {
      W = host.clientWidth; H = host.clientHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var c = Math.round(clamp(W * H / 10000, 40, 150)); N = [];
      for (var i = 0; i < c; i++) N.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() < .12 ? 2.4 : 1.2 });
    }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < N.length; i++) {
        var a = N[i]; a.x += a.vx; a.y += a.vy; if (a.x < 0 || a.x > W) a.vx *= -1; if (a.y < 0 || a.y > H) a.vy *= -1;
        for (var j = i + 1; j < N.length; j++) { var b = N[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy; if (d2 < 18000) { ctx.strokeStyle = "rgba(92,242,176," + (0.16 * (1 - d2 / 18000)).toFixed(3) + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
        var mx = a.x - m.x, my = a.y - m.y, md = mx * mx + my * my;
        if (md < 36000) { ctx.strokeStyle = "rgba(237,233,225," + (0.3 * (1 - md / 36000)).toFixed(3) + ")"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(m.x, m.y); ctx.stroke(); }
        ctx.fillStyle = a.r > 2 ? "#5CF2B0" : "rgba(237,233,225,.45)"; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
      }
    }
    build();
    if (still) { frame(); return; }
    new IntersectionObserver(function (en) { run = en[0].isIntersecting; }).observe(host);
    host.addEventListener("mousemove", function (ev) { var r = cv.getBoundingClientRect(); m.x = ev.clientX - r.left; m.y = ev.clientY - r.top; });
    host.addEventListener("mouseleave", function () { m.x = m.y = -9999; });
    var rw = W; addEventListener("resize", function () { if (Math.abs(host.clientWidth - rw) > 40) { rw = host.clientWidth; build(); } });
    (function loop() { if (run && !doc.hidden) frame(); raf(loop); })();
  }
})();
