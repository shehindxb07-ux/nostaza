(() => {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Force page to start at the top ---------- */
  // Stop the browser from restoring the previous scroll position
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  // Clear stale hashes (e.g. #menu left from a previous click)
  // but allow #top so an explicit "go home" link still works.
  const hash = window.location.hash;
  if (hash && hash !== "#top") {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  // Snap to the top now, and again after layout settles
  window.scrollTo(0, 0);
  window.addEventListener("load", () => window.scrollTo(0, 0));

  /* ---------- Year ---------- */
  const yr = document.getElementById("year");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Reveal-hero scroll-driven clip-path ---------- */
  const revealHero  = document.querySelector(".reveal-hero");
  const revealStick = revealHero && revealHero.querySelector(".reveal-hero__sticky");
  /* Desktop keeps a longer cinematic runway; phone gets a much shorter
     one so the clip finishes opening within a flick of scroll. */
  const REVEAL_RUNWAY_DESKTOP       = 1500;
  const REVEAL_RUNWAY_MOBILE        = 420;
  const REVEAL_SCALE_RUNWAY_DESKTOP = 2000;
  const REVEAL_SCALE_RUNWAY_MOBILE  = 600;
  const REVEAL_CP_START_DESKTOP = 25;
  const REVEAL_CP_END_DESKTOP   = 75;
  const REVEAL_CP_START_MOBILE  = 12;
  const REVEAL_CP_END_MOBILE    = 88;
  const isMobile = () => window.innerWidth <= 720;

  const updateRevealHero = () => {
    if (!revealStick || prefersReduced) return;
    const mobile = isMobile();
    const runway      = mobile ? REVEAL_RUNWAY_MOBILE       : REVEAL_RUNWAY_DESKTOP;
    const scaleRunway = mobile ? REVEAL_SCALE_RUNWAY_MOBILE : REVEAL_SCALE_RUNWAY_DESKTOP;
    const y = window.scrollY;
    const p = Math.max(0, Math.min(y / runway, 1));
    const sp = Math.max(0, Math.min(y / scaleRunway, 1));
    const startBase = mobile ? REVEAL_CP_START_MOBILE : REVEAL_CP_START_DESKTOP;
    const endBase   = mobile ? REVEAL_CP_END_MOBILE   : REVEAL_CP_END_DESKTOP;
    const cpS = startBase - startBase * p;        // start% → 0%
    const cpE = endBase + (100 - endBase) * p;    // end%   → 100%
    const bgScale = 1.7 - 0.7 * sp;               // 1.7 → 1.0
    revealStick.style.setProperty("--cp-s", cpS + "%");
    revealStick.style.setProperty("--cp-e", cpE + "%");
    revealStick.style.setProperty("--bg-scale", bgScale.toFixed(3));
  };

  /* ---------- Scroll progress + nav state ----------
     The scroll handler is rAF-throttled so the work runs at most once
     per frame. We also cache the reveal-hero's bottom edge so we don't
     trigger a layout read on every scroll event (mobile feels the pain
     of repeated offsetHeight reads more than desktop does). */
  const progress = document.querySelector(".scroll-progress span");
  const nav = document.querySelector(".nav");
  let heroBottomCache = 0;
  const recalcLayoutCaches = () => {
    if (revealHero) {
      heroBottomCache =
        revealHero.offsetTop + revealHero.offsetHeight - window.innerHeight;
    }
  };
  recalcLayoutCaches();

  let scrollScheduled = false;
  const doScrollWork = () => {
    scrollScheduled = false;
    const y = window.scrollY;
    if (nav) {
      nav.classList.toggle("is-scrolled", y > 40);
      if (revealHero) nav.classList.toggle("is-light", y < heroBottomCache);
    }
    if (progress) {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      progress.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    }
    updateRevealHero();
  };
  const onScroll = () => {
    if (scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(doScrollWork);
  };
  doScrollWork();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    recalcLayoutCaches();
    onScroll();
  }, { passive: true });
  // Re-cache after fonts / images settle, since they shift hero height
  window.addEventListener("load", () => { recalcLayoutCaches(); onScroll(); });

  /* ---------- Word-stagger headings ----------
     Wrap each word in a span (.word > .word__inner) so the CSS can
     translate them in from below individually. Preserves inline tags
     like <em> and any whitespace.                                  */
  const splitWords = (root) => {
    if (root.dataset.split === "1") return;
    let i = 0;
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (!text.trim()) return;
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const outer = document.createElement("span");
            outer.className = "word";
            outer.style.setProperty("--i", i++);
            const inner = document.createElement("span");
            inner.className = "word__inner";
            inner.textContent = part;
            outer.appendChild(inner);
            frag.appendChild(outer);
          }
        });
        node.replaceWith(frag);
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains("word")) {
        Array.from(node.childNodes).forEach(walk);
      }
    };
    Array.from(root.childNodes).forEach(walk);
    root.classList.add("has-words");
    root.dataset.split = "1";
  };
  document
    .querySelectorAll(".heading, .story__heading, .reviews__quote")
    .forEach(splitWords);

  /* Gallery tap-to-reveal on touch devices — taps a cell to show its
     caption (with the same word-stagger that desktop hover triggers).
     Tap the same cell again, or tap outside, to hide. Desktop hover
     stays unaffected because this only attaches on coarse pointers. */
  if (matchMedia("(hover: none) and (pointer: coarse)").matches) {
    const cells = Array.from(document.querySelectorAll(".grid__cell"));
    if (cells.length) {
      document.addEventListener("click", (e) => {
        const cell = e.target.closest(".grid__cell");
        cells.forEach((c) => {
          if (c === cell) {
            c.classList.toggle("is-tapped");
          } else {
            c.classList.remove("is-tapped");
          }
        });
      });
    }
  }

  /* Gallery captions — wrap each word in <span class="cap-word" style="--i:N">
     so the CSS can stagger them on cell hover. */
  document.querySelectorAll(".grid__cell figcaption").forEach((cap) => {
    if (cap.dataset.capSplit === "1") return;
    cap.dataset.capSplit = "1";
    const text = cap.textContent;
    let i = 0;
    const frag = document.createDocumentFragment();
    // Split on whitespace but preserve the whitespace between words
    text.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(part));
      } else {
        const span = document.createElement("span");
        span.className = "cap-word";
        span.style.setProperty("--i", i++);
        span.textContent = part;
        frag.appendChild(span);
      }
    });
    cap.textContent = "";
    cap.appendChild(frag);
  });

  /* ---------- Reveal observer ---------- */
  const reveals = document.querySelectorAll(".reveal, .brand, .has-words");
  if (prefersReduced || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const observed = Array.from(reveals).filter((el) => !el.closest(".hero"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
    );
    observed.forEach((el) => io.observe(el));
  }

  /* ---------- Number ticker — eased count-up ---------- */
  const counters = document.querySelectorAll("[data-count]");
  if (counters.length && !prefersReduced && "IntersectionObserver" in window) {
    const countIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          countIO.unobserve(el);
          const target = parseFloat(el.dataset.count);
          const dec = parseInt(el.dataset.decimals || "1", 10);
          const dur = parseInt(el.dataset.duration || "1400", 10);
          const start = performance.now();
          const tick = (now) => {
            const t = Math.min((now - start) / dur, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = (target * eased).toFixed(dec);
            if (t < 1) {
              requestAnimationFrame(tick);
            } else {
              el.textContent = target.toFixed(dec);
              // Tell the surrounding pill to bloom once
              const pill = el.closest(".reviews__row");
              if (pill) {
                pill.classList.add("is-bloomed");
                setTimeout(() => pill.classList.remove("is-bloomed"), 1400);
              }
            }
          };
          requestAnimationFrame(tick);
        });
      },
      { threshold: 0.55 }
    );
    counters.forEach((c) => {
      const target = parseFloat(c.dataset.count);
      const dec = parseInt(c.dataset.decimals || "1", 10);
      c.textContent = (0).toFixed(dec); // start at 0
      countIO.observe(c);
    });
  }

  /* ---------- Gallery embers
     Spawn slow-rising spice-brass particles behind the photo grid.
     Each ember gets randomized position, size, duration, drift, and
     delay so the field never feels patterned.                       */
  /* ---------- Story cursor interactions
     1) A soft warm "lamp" follows the cursor through the section.
     2) The drop cap subtly tilts toward the cursor in 3D.
     Throttled via requestAnimationFrame; only fires on fine pointers. */
  const story = document.querySelector(".story");
  const lamp = story && story.querySelector(".story__lamp");
  const dropCap = story && story.querySelector(".drop");
  if (story && lamp && !prefersReduced && matchMedia("(pointer: fine)").matches) {
    let storyRect = null;
    let dropRect = null;
    let frame = 0;

    const recalc = () => {
      storyRect = story.getBoundingClientRect();
      if (dropCap) dropRect = dropCap.getBoundingClientRect();
    };
    recalc();
    window.addEventListener("resize", recalc, { passive: true });
    window.addEventListener("scroll", recalc, { passive: true });

    story.addEventListener("mouseenter", () => {
      story.classList.add("is-cursor-in");
      recalc();
    });
    story.addEventListener("mouseleave", () => {
      story.classList.remove("is-cursor-in");
      if (dropCap) {
        dropCap.style.setProperty("--drop-rx", "0deg");
        dropCap.style.setProperty("--drop-ry", "0deg");
      }
    });

    story.addEventListener("mousemove", (e) => {
      if (!storyRect) return;
      const lx = e.clientX - storyRect.left;
      const ly = e.clientY - storyRect.top;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        lamp.style.setProperty("--lx", lx + "px");
        lamp.style.setProperty("--ly", ly + "px");
        if (dropCap && dropRect) {
          const cx = dropRect.left + dropRect.width / 2;
          const cy = dropRect.top + dropRect.height / 2;
          const dx = e.clientX - cx;
          const dy = e.clientY - cy;
          // Map distance to a small rotation, clamped to ±6deg
          const ry = Math.max(-6, Math.min(6, dx * 0.012));
          const rx = Math.max(-5, Math.min(5, -dy * 0.010));
          dropCap.style.setProperty("--drop-ry", ry.toFixed(2) + "deg");
          dropCap.style.setProperty("--drop-rx", rx.toFixed(2) + "deg");
        }
      });
    });
  }

  /* ---------- Letterpress ornament observer
     Adds .orn-in to sections so the ✦ stamps in once, when visible. */
  if (!prefersReduced && "IntersectionObserver" in window) {
    const ornIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("orn-in");
            ornIO.unobserve(e.target);
          }
        });
      },
      { threshold: 0, rootMargin: "0px 0px -8% 0px" }
    );
    document
      .querySelectorAll(".menu, .gallery, .reviews, .visit")
      .forEach((s) => ornIO.observe(s));
  } else {
    document
      .querySelectorAll(".menu, .gallery, .reviews, .visit")
      .forEach((s) => s.classList.add("orn-in"));
  }

  /* ---------- Magnetic hover — primary CTAs ---------- */
  if (!prefersReduced && matchMedia("(pointer: fine)").matches) {
    const magnetic = document.querySelectorAll(".pill--solid, .rh-cta--box, .nav__cta");
    const STRENGTH = 0.28; // 0 = none, 1 = follow exactly
    const MAX = 8;         // px ceiling so it never feels jittery
    magnetic.forEach((el) => {
      let frame = 0;
      const move = (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const tx = Math.max(-MAX, Math.min(MAX, dx * STRENGTH));
        const ty = Math.max(-MAX, Math.min(MAX, dy * STRENGTH));
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          el.style.setProperty("--mag-x", tx + "px");
          el.style.setProperty("--mag-y", ty + "px");
        });
      };
      const reset = () => {
        cancelAnimationFrame(frame);
        el.style.setProperty("--mag-x", "0px");
        el.style.setProperty("--mag-y", "0px");
      };
      el.addEventListener("mousemove", move);
      el.addEventListener("mouseleave", reset);
    });
  }

  /* ---------- Smooth scroll ---------- */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (!id || id === "#" || id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
    });
  });

  /* ---------- Menu reader + Lightbox ---------- */
  const reader = document.querySelector(".reader");
  const lightbox = document.getElementById("lightbox");

  if (reader) {
    const pages   = Array.from(reader.querySelectorAll(".reader__page"));
    const thumbs  = Array.from(reader.querySelectorAll(".reader__thumb"));
    const prevBtn = reader.querySelector(".reader__nav--prev");
    const nextBtn = reader.querySelector(".reader__nav--next");
    const curEl   = reader.querySelector(".reader__cur");
    const labelEl = reader.querySelector(".reader__label");
    const zoomBtn = reader.querySelector(".reader__zoom");
    const stage   = reader.querySelector(".reader__stage");

    let idx = 0;

    const goTo = (n) => {
      const newIdx = (n + pages.length) % pages.length;
      const oldIdx = idx;
      const dir = newIdx > oldIdx || (oldIdx === pages.length - 1 && newIdx === 0) ? 1 : -1;
      // Page-turn shadow: brief drop-shadow on the leaving and entering pages
      if (!prefersReduced && oldIdx !== newIdx) {
        const outgoing = pages[oldIdx];
        const incoming = pages[newIdx];
        outgoing.classList.add(dir > 0 ? "is-turning-out" : "is-turning-in");
        incoming.classList.add(dir > 0 ? "is-turning-in" : "is-turning-out");
        setTimeout(() => {
          outgoing.classList.remove("is-turning-out", "is-turning-in");
          incoming.classList.remove("is-turning-out", "is-turning-in");
        }, 700);
      }
      idx = newIdx;
      pages.forEach((p, i) => {
        const active = i === idx;
        p.classList.toggle("is-active", active);
        p.setAttribute("aria-hidden", active ? "false" : "true");
      });
      thumbs.forEach((t, i) => {
        const active = i === idx;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
        if (active && t.scrollIntoView) {
          t.scrollIntoView({
            behavior: prefersReduced ? "auto" : "smooth",
            block: "nearest",
            inline: "center",
          });
        }
      });
      if (curEl)   curEl.textContent = String(idx + 1).padStart(2, "0");
      if (labelEl) labelEl.textContent = pages[idx].dataset.label || "";
    };

    prevBtn && prevBtn.addEventListener("click", () => goTo(idx - 1));
    nextBtn && nextBtn.addEventListener("click", () => goTo(idx + 1));
    thumbs.forEach((t) =>
      t.addEventListener("click", () => goTo(parseInt(t.dataset.idx, 10) || 0))
    );

    reader.tabIndex = 0;
    reader.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft")  { goTo(idx - 1); e.preventDefault(); }
      if (e.key === "ArrowRight") { goTo(idx + 1); e.preventDefault(); }
    });

    let tx = null;
    stage.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) tx = e.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (tx == null) return;
      const dx = (e.changedTouches[0].clientX || 0) - tx;
      tx = null;
      if (Math.abs(dx) < 40) return;
      goTo(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });

    if (lightbox) {
      const lbImg   = lightbox.querySelector(".lightbox__img");
      const lbCap   = lightbox.querySelector(".lightbox__cap");
      const lbClose = lightbox.querySelector(".lightbox__close");
      const lbPrev  = lightbox.querySelector(".lightbox__nav--prev");
      const lbNext  = lightbox.querySelector(".lightbox__nav--next");

      let lbIdx = 0;
      let lastFocus = null;

      const renderLb = () => {
        const fig = pages[lbIdx];
        const img = fig.querySelector("img");
        lbImg.src = img.getAttribute("src");
        lbImg.alt = img.getAttribute("alt") || "";
        const label = fig.dataset.label || "";
        lbCap.textContent = label + "  ·  " + (lbIdx + 1) + " of " + pages.length;
      };
      const openLb = (n) => {
        lbIdx = (n + pages.length) % pages.length;
        lastFocus = document.activeElement;
        renderLb();
        lightbox.classList.add("is-open");
        lightbox.setAttribute("aria-hidden", "false");
        document.body.classList.add("lightbox-open");
        lbClose.focus();
      };
      const closeLb = () => {
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.classList.remove("lightbox-open");
        goTo(lbIdx);
        if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
      };
      const stepLb = (dir) => {
        lbIdx = (lbIdx + dir + pages.length) % pages.length;
        renderLb();
      };

      pages.forEach((p) => p.addEventListener("click", () => openLb(idx)));
      zoomBtn && zoomBtn.addEventListener("click", () => openLb(idx));
      lbClose.addEventListener("click", closeLb);
      lbPrev.addEventListener("click", () => stepLb(-1));
      lbNext.addEventListener("click", () => stepLb(1));

      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLb();
      });

      document.addEventListener("keydown", (e) => {
        if (!lightbox.classList.contains("is-open")) return;
        if (e.key === "Escape")     closeLb();
        if (e.key === "ArrowLeft")  stepLb(-1);
        if (e.key === "ArrowRight") stepLb(1);
      });

      let lbTouchX = null;
      lightbox.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) lbTouchX = e.touches[0].clientX;
      }, { passive: true });
      lightbox.addEventListener("touchend", (e) => {
        if (lbTouchX == null) return;
        const dx = (e.changedTouches[0].clientX || 0) - lbTouchX;
        lbTouchX = null;
        if (Math.abs(dx) < 40) return;
        stepLb(dx < 0 ? 1 : -1);
      }, { passive: true });
    }

    goTo(0);
  }
})();
