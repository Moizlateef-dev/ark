/* ARK — premium construction demo. Vanilla JS, transform/opacity only. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var EASE_OUT_EXPO = function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };

  /* ---------- preloader + hero reveal ---------- */
  var pre = document.getElementById("preloader");
  function finishLoad() {
    document.body.classList.add("loaded");
    if (pre) {
      pre.classList.add("done");
      setTimeout(function () { pre.remove(); }, 700);
    }
    var wipe = document.getElementById("wipe");
    if (wipe && sessionStorage.getItem("ark-wipe") === "1") {
      sessionStorage.removeItem("ark-wipe");
      wipe.classList.add("out");
      setTimeout(function () { wipe.classList.remove("out"); }, 900);
    }
  }
  if (reduced) { finishLoad(); }
  else { setTimeout(finishLoad, 1250); setTimeout(finishLoad, 2400); } /* safety: never trap */

  /* ---------- header state ---------- */
  var header = document.querySelector("header");
  function onScrollHeader() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 80);
  }
  window.addEventListener("scroll", onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------- mobile menu ---------- */
  var burger = document.querySelector(".burger");
  if (burger) {
    burger.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
    });
  }

  /* ---------- custom cursor (spring-lag follow) ---------- */
  var cursor = document.getElementById("cursor");
  if (cursor && finePointer && !reduced) {
    document.documentElement.classList.add("has-cursor");
    var mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my, vx = 0, vy = 0;
    document.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; cursor.classList.add("on"); });
    (function loop() {
      vx = (vx + (mx - cx) * 0.18) * 0.72;
      vy = (vy + (my - cy) * 0.18) * 0.72;
      cx += vx; cy += vy;
      cursor.style.transform = "translate(" + (cx) + "px," + (cy) + "px) translate(-50%,-50%)";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", function (e) {
      if (e.target.closest("a,button,input,select,textarea,label,.proj")) cursor.classList.add("big");
    });
    document.addEventListener("mouseout", function (e) {
      if (e.target.closest("a,button,input,select,textarea,label,.proj")) cursor.classList.remove("big");
    });
  }

  /* ---------- magnetic buttons ---------- */
  if (finePointer && !reduced) {
    document.querySelectorAll(".btn").forEach(function (btn) {
      btn.addEventListener("mousemove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        var pull = 0.22, max = 8;
        btn.style.transform = "translate(" + Math.max(-max, Math.min(max, dx * pull)) + "px," +
          Math.max(-max, Math.min(max, dy * pull)) + "px)";
      });
      btn.addEventListener("mouseleave", function () {
        btn.style.transition = "transform .45s cubic-bezier(0.22,1,0.36,1),color .4s cubic-bezier(0.22,1,0.36,1),box-shadow .4s cubic-bezier(0.22,1,0.36,1)";
        btn.style.transform = "";
        setTimeout(function () { btn.style.transition = ""; }, 460);
      });
    });
  }

  /* ---------- scroll reveals (once, staggered) ---------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var el = en.target;
          var parent = el.closest("[data-stagger]");
          var delay = 0;
          if (parent) {
            var sibs = Array.prototype.slice.call(parent.querySelectorAll("[data-reveal]"));
            delay = Math.min(sibs.indexOf(el), 8) * 100;
          }
          el.style.transitionDelay = delay + "ms";
          el.classList.add("in");
          io.unobserve(el);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- stats counters ---------- */
  document.querySelectorAll(".stat .num").forEach(function (numEl) {
    var target = parseInt(numEl.getAttribute("data-count"), 10) || 0;
    var valEl = numEl.querySelector(".val");
    function run() {
      if (reduced) { valEl.textContent = target; numEl.classList.add("done"); return; }
      var start = null, dur = 2000;
      function frame(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        valEl.textContent = Math.round(target * EASE_OUT_EXPO(p));
        if (p < 1) requestAnimationFrame(frame);
        else { valEl.textContent = target; numEl.classList.add("done"); }
      }
      requestAnimationFrame(frame);
    }
    if ("IntersectionObserver" in window) {
      var cio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { run(); cio.disconnect(); } });
      }, { threshold: 0.4 });
      cio.observe(numEl);
    } else run();
  });

  /* ---------- process line draw on scroll ---------- */
  var procLine = document.querySelector(".proc-track line");
  if (procLine) {
    var len = 1000;
    procLine.style.strokeDasharray = len;
    procLine.style.strokeDashoffset = reduced ? 0 : len;
    if (!reduced) {
      var proc = document.querySelector(".process");
      var drawProc = function () {
        var r = proc.getBoundingClientRect();
        var p = Math.min(Math.max((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3), 0), 1);
        procLine.style.strokeDashoffset = len * (1 - p);
      };
      window.addEventListener("scroll", drawProc, { passive: true });
      drawProc();
    }
  }

  /* ---------- testimonials carousel ---------- */
  var track = document.querySelector(".car-track");
  if (track) {
    var slides = track.children.length, idx = 0, timer = null;
    var dotsWrap = document.querySelector(".car-dots");
    for (var i = 0; i < slides; i++) {
      var d = document.createElement("button");
      d.setAttribute("aria-label", "Show testimonial " + (i + 1));
      (function (n) { d.addEventListener("click", function () { go(n); restart(); }); })(i);
      dotsWrap.appendChild(d);
    }
    function go(n) {
      idx = (n + slides) % slides;
      track.style.transform = "translateX(-" + idx * 100 + "%)";
      Array.prototype.forEach.call(dotsWrap.children, function (b, j) {
        b.classList.toggle("active", j === idx);
      });
    }
    var paused = false;
    function restart() {
      clearInterval(timer);
      if (!reduced) timer = setInterval(function () { if (!paused) go(idx + 1); }, 6000);
    }
    go(0); restart();
    var car = document.querySelector(".carousel");
    car.addEventListener("mouseover", function () { paused = true; });
    car.addEventListener("mouseleave", function () { paused = false; restart(); });
    car.addEventListener("focusin", function () { paused = true; });
    car.addEventListener("focusout", function () { paused = false; restart(); });
    var prev = document.querySelector(".car-prev"), next = document.querySelector(".car-next");
    if (prev) prev.addEventListener("click", function () { go(idx - 1); restart(); });
    if (next) next.addEventListener("click", function () { go(idx + 1); restart(); });
  }

  /* ---------- project filters ---------- */
  var filterBtns = document.querySelectorAll(".filters button");
  var projCards = document.querySelectorAll(".all-proj .proj");
  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterBtns.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var f = btn.getAttribute("data-filter");
      var shown = 0;
      projCards.forEach(function (card) {
        var match = f === "all" || card.getAttribute("data-cat") === f;
        if (match) {
          card.classList.remove("hide");
          if (!reduced && card.animate) {
            card.animate(
              [{ opacity: 0, transform: "translateY(26px) scale(.985)" }, { opacity: 1, transform: "none" }],
              { duration: 650, delay: shown * 90, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "backwards" }
            );
          }
          shown++;
        } else {
          card.classList.add("hide");
        }
      });
    });
  });

  /* ---------- lightbox ---------- */
  var lb = document.getElementById("lightbox");
  if (lb) {
    var lbImgWrap = lb.querySelector(".lb-media");
    var imgs = [], cur = 0, lastFocus = null;
    function showImg(n) {
      cur = (n + imgs.length) % imgs.length;
      Array.prototype.forEach.call(lbImgWrap.querySelectorAll("img"), function (im, j) {
        im.classList.toggle("on", j === cur);
      });
      lb.querySelector(".lb-count").textContent = (cur + 1) + " / " + imgs.length;
    }
    function openLb(card) {
      lastFocus = document.activeElement;
      var data = JSON.parse(card.getAttribute("data-project"));
      imgs = data.gallery;
      lbImgWrap.querySelectorAll("img").forEach(function (im) { im.remove(); });
      imgs.forEach(function (src, j) {
        var im = document.createElement("img");
        im.src = src; im.alt = data.name + " — photo " + (j + 1);
        lbImgWrap.insertBefore(im, lbImgWrap.firstChild);
      });
      lb.querySelector(".lb-tag").textContent = data.catLabel;
      lb.querySelector(".lb-title").textContent = data.name;
      lb.querySelector(".lb-desc").textContent = data.desc;
      lb.querySelector(".lb-loc").textContent = data.location;
      lb.querySelector(".lb-area").textContent = data.area;
      lb.querySelector(".lb-year").textContent = data.year;
      lb.querySelector(".lb-status").textContent = data.status;
      lb.querySelector(".lb-client").textContent = data.client;
      var nextBtn = lb.querySelector(".lb-next-proj");
      nextBtn.onclick = function () {
        var cards = Array.prototype.slice.call(document.querySelectorAll(".proj[data-project]"))
          .filter(function (c) { return !c.classList.contains("hide"); });
        var i = cards.indexOf(card);
        openLb(cards[(i + 1) % cards.length]);
      };
      lb.classList.add("open");
      document.body.style.overflow = "hidden";
      showImg(0);
      lb.querySelector(".lb-close").focus();
    }
    function closeLb() {
      lb.classList.remove("open");
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }
    document.querySelectorAll(".proj[data-project]").forEach(function (card) {
      card.addEventListener("click", function () { openLb(card); });
    });
    lb.querySelector(".lb-close").addEventListener("click", closeLb);
    lb.querySelector(".lb-prev").addEventListener("click", function () { showImg(cur - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function () { showImg(cur + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") closeLb();
      if (e.key === "ArrowLeft") showImg(cur - 1);
      if (e.key === "ArrowRight") showImg(cur + 1);
    });
    var tx = null;
    lbImgWrap.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
    lbImgWrap.addEventListener("touchend", function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 40) showImg(cur + (dx < 0 ? 1 : -1));
      tx = null;
    }, { passive: true });
  }

  /* ---------- toast ---------- */
  var toast = document.getElementById("toast"), toastT = null;
  window.arkToast = function (msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toast.classList.remove("show"); }, 3400);
  };

  /* ---------- newsletter (demo) ---------- */
  document.querySelectorAll(".news").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var input = form.querySelector("input");
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
        window.arkToast("Subscribed. In the live site this joins the ARK mailing list.");
        input.value = "";
      } else {
        window.arkToast("Please enter a valid email address.");
        input.focus();
      }
    });
  });

  /* ---------- click-to-copy email ---------- */
  document.querySelectorAll("[data-copy]").forEach(function (el) {
    el.addEventListener("click", function () {
      var text = el.getAttribute("data-copy");
      function done() { window.arkToast("Copied: " + text); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, done);
      } else done();
    });
  });

  /* ---------- contact form ---------- */
  var form = document.getElementById("quoteForm");
  if (form) {
    form.querySelectorAll("select").forEach(function (sel) {
      sel.addEventListener("change", function () {
        sel.closest(".field").classList.toggle("filled", !!sel.value);
      });
    });
    function fieldOf(id) { return document.getElementById(id).closest(".field"); }
    function mark(id, bad) {
      var f = fieldOf(id);
      f.classList.toggle("invalid", bad);
      if (bad && !reduced) {
        f.classList.remove("shake");
        void f.offsetWidth;
        f.classList.add("shake");
      }
      return !bad;
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = function (id) { return document.getElementById(id).value.trim(); };
      var ok = true;
      ok = mark("f-name", v("f-name").length < 2) && ok;
      ok = mark("f-email", !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("f-email"))) && ok;
      ok = mark("f-phone", v("f-phone").replace(/\D/g, "").length < 10) && ok;
      ok = mark("f-type", !v("f-type")) && ok;
      ok = mark("f-budget", !v("f-budget")) && ok;
      ok = mark("f-msg", v("f-msg").length < 10) && ok;
      if (!ok) { window.arkToast("Please complete the highlighted fields."); return; }
      var btn = form.querySelector(".submit-btn");
      btn.classList.add("loading");
      btn.querySelector(".btn-label").textContent = "Preparing";
      var lines = [
        "Hello ARK, I would like a construction quote.",
        "Name: " + v("f-name"),
        "Phone: " + v("f-phone"),
        "Email: " + v("f-email"),
        "Project type: " + v("f-type"),
        "Estimated budget: " + v("f-budget"),
        "Details: " + v("f-msg")
      ];
      var waUrl = "https://wa.me/923001234567?text=" + encodeURIComponent(lines.join("\n"));
      setTimeout(function () {
        form.style.display = "none";
        var success = document.getElementById("formSuccess");
        success.classList.add("show");
        var waBtn = document.getElementById("waSendBtn");
        if (waBtn) waBtn.href = waUrl;
        window.open(waUrl, "_blank");
      }, reduced ? 150 : 1000);
    });
    form.querySelectorAll("input,textarea,select").forEach(function (el) {
      el.addEventListener("input", function () { el.closest(".field").classList.remove("invalid"); });
      el.addEventListener("change", function () { el.closest(".field").classList.remove("invalid"); });
    });
  }

  /* ---------- page transitions (never trap navigation) ---------- */
  var wipe = document.getElementById("wipe");
  if (wipe && !reduced) {
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (!a) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || a.target === "_blank") return;
      if (/^(https?:|mailto:|tel:)/.test(href)) return;
      if (href.split("#")[0] === location.pathname.split("/").pop()) return;
      e.preventDefault();
      document.body.classList.add("leaving");
      document.body.classList.remove("menu-open");
      document.body.style.overflow = "";
      wipe.classList.add("in");
      try { sessionStorage.setItem("ark-wipe", "1"); } catch (err) {}
      setTimeout(function () { location.href = href; }, 620);
      setTimeout(function () { location.href = href; }, 1400); /* hard fallback */
    });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) {
        document.body.classList.remove("leaving", "menu-open");
        wipe.classList.remove("in", "out");
        document.body.style.overflow = "";
        document.body.classList.add("loaded");
        if (pre) pre.remove();
      }
    });
  }

  /* ---------- smooth scroll (desktop wheel lerp; native elsewhere) ---------- */
  if (finePointer && !reduced) {
    var target = window.scrollY, current = window.scrollY, animating = false, rafId = null;
    function maxScroll() { return document.documentElement.scrollHeight - innerHeight; }
    function step() {
      current += (target - current) * 0.1;
      if (Math.abs(target - current) < 0.6) {
        current = target; animating = false;
        window.scrollTo(0, current);
        return;
      }
      window.scrollTo(0, current);
      rafId = requestAnimationFrame(step);
    }
    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || document.body.classList.contains("menu-open")) return;
      if (document.getElementById("lightbox") && document.getElementById("lightbox").classList.contains("open")) return;
      if (e.target.closest("textarea,select,.lb-info")) return;
      e.preventDefault();
      var delta = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
      target = Math.max(0, Math.min(maxScroll(), target + delta));
      if (!animating) { animating = true; current = window.scrollY; rafId = requestAnimationFrame(step); }
    }, { passive: false });
    window.addEventListener("scroll", function () {
      if (!animating) { target = window.scrollY; current = window.scrollY; }
    }, { passive: true });
    window.addEventListener("keydown", function (e) {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].indexOf(e.key) > -1) {
        if (rafId) cancelAnimationFrame(rafId);
        animating = false; target = window.scrollY; current = window.scrollY;
      }
    });
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var el = document.querySelector(a.getAttribute("href"));
        if (!el) return;
        e.preventDefault();
        target = Math.max(0, Math.min(maxScroll(), el.getBoundingClientRect().top + window.scrollY - 80));
        if (!animating) { animating = true; current = window.scrollY; rafId = requestAnimationFrame(step); }
      });
    });
  }
})();
