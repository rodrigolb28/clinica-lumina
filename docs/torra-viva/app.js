(() => {
  const params = new URLSearchParams(window.location.search);
  const isScreenshot = params.get('screenshot') === '1';
  const forcedP = params.has('p') ? Math.max(0, Math.min(1, parseFloat(params.get('p')))) : null;
  const reducedMotion =
    params.get('reducedMotion') === '1' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches && !reducedMotion;

  const loader = document.getElementById('stage-loader');
  const header = document.getElementById('corner-header');
  const progressRail = document.querySelector('.progress-rail');
  const progressFill = document.getElementById('progress-fill');
  const scrollTrack = document.getElementById('scroll-track');

  const els = {
    s1: document.getElementById('scene-1'),
    s2: document.getElementById('scene-2'),
    s3: document.getElementById('scene-3'),
    s4: document.getElementById('scene-4'),
    s5: document.getElementById('scene-5'),
    s1Scene: document.getElementById('s1-scene'),
    s1Title: document.getElementById('s1-title'),
    s1Mid: document.getElementById('s1-mid'),
    s1Near: document.getElementById('s1-near'),
    s2Scene: document.getElementById('s2-scene'),
    s2Mid: document.getElementById('s2-mid'),
    s2Copy: document.getElementById('s2-copy'),
    s3Scene: document.getElementById('s3-scene'),
    s3Mid: document.getElementById('s3-mid'),
    s3Copy: document.getElementById('s3-copy'),
    s4Scene: document.getElementById('s4-scene'),
    s4Near: document.getElementById('s4-near'),
    s4Copy: document.getElementById('s4-copy'),
    s5Scene: document.getElementById('s5-scene'),
    s5Near: document.getElementById('s5-near'),
    s5Copy: document.getElementById('s5-copy'),
    w1: document.getElementById('w1-col'),
    w2: document.getElementById('w2-beam'),
    w3L: document.getElementById('w3-left'),
    w3R: document.getElementById('w3-right'),
  };

  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const seg = (p, a, b) => clamp01((p - a) / (b - a));
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  let targetP = forcedP !== null ? forcedP : 0;
  let currentP = targetP;
  let pointerX = 0;
  let pointerY = 0;
  let curPx = 0;
  let curPy = 0;

  function setVisible(el, vis) {
    if (!el) return;
    if (el.classList.contains('scene')) {
      el.classList.toggle('is-active', vis);
    } else {
      el.style.visibility = vis ? 'visible' : 'hidden';
    }
    if (!vis) {
      el.style.willChange = 'auto';
      el.style.filter = 'none';
    }
  }

  function render(p) {
    const m = reducedMotion ? 0 : 1;
    const px = hasFinePointer ? curPx : 0;
    const py = hasFinePointer ? curPy : 0;

    // Header hidden & inert on Beat 0 cover, revealed once scrolling starts
    const showHeader = p > 0.045;
    header.classList.toggle('is-visible', showHeader);
    progressRail?.classList.toggle('is-visible', showHeader);
    if (showHeader) header.removeAttribute('inert');
    else header.setAttribute('inert', '');

    // Adapt header ink contrast to bright scenes (s1 cream, s3 limestone, s4 plaster)
    const onLightScene = p < 0.20 || (p >= 0.43 && p < 0.84);
    header.classList.toggle('is-light-bg', onLightScene);

    if (progressFill) {
      progressFill.style.transform = `scaleY(${p.toFixed(4)})`;
    }

    // Active scene windows + strict transition boundaries (zero pre-activation flash!)
    const t12 = seg(p, 0.16, 0.24);
    const t23 = seg(p, 0.38, 0.46);
    const t34 = seg(p, 0.60, 0.68);
    const t45 = seg(p, 0.82, 0.88);

    const s1On = p < 0.24;
    const s2On = p >= 0.16 && p < 0.46;
    const s3On = p >= 0.38 && p < 0.64;
    const s4On = p >= 0.64 && p < 0.88;
    const s5On = p >= 0.82;

    setVisible(els.s1, s1On);
    setVisible(els.s2, s2On);
    setVisible(els.s3, s3On);
    setVisible(els.s4, s4On);
    setVisible(els.s5, s5On);

    // Scene 1: Cover (monumental Z-sandwiched title + carafe + coffee leaves)
    if (s1On) {
      const lp = seg(p, 0.0, 0.24);
      els.s1.style.clipPath = 'none';
      els.s1Scene.style.transform = `scale(${(1.06 + lp * 0.05 * m).toFixed(4)}) translate3d(${(px * -10).toFixed(1)}px, ${(lp * -16 * m + py * -6).toFixed(1)}px, 0)`;
      const titleFade = 1 - easeInOut(seg(p, 0.06, 0.165));
      els.s1Title.style.opacity = titleFade.toFixed(3);
      els.s1Title.style.transform = `translate3d(${(px * -18).toFixed(1)}px, ${(lp * -90 * m + py * -10).toFixed(1)}px, 0)`;
      // Midground carafe/counter rises faster and shifts subtly across the title bottom
      els.s1Mid.style.transform = `scale(1.04) translate3d(${(px * 18).toFixed(1)}px, ${(lp * 42 * m + py * 10).toFixed(1)}px, 0)`;
      // Near-lens tropical coffee leaves drift fastest outward right
      els.s1Near.style.transform = `scale(1.06) translate3d(${(lp * 110 * m + px * 32).toFixed(1)}px, ${(lp * -45 * m + py * 16).toFixed(1)}px, 0)`;
    }

    // Transition 1 -> 2: w1-col sweeps right-to-left; s2 clips cleanly inside opaque spine
    if (p >= 0.16 && p <= 0.24) {
      const e = easeInOut(t12);
      const colX = 72 - e * 144; // sweeps from +72% off-right to -72% off-left
      const revealLeft = Math.max(0, Math.min(100, 50 + colX));
      els.s2.style.clipPath = `inset(0 0 0 ${revealLeft.toFixed(2)}%)`;
      setVisible(els.w1, true);
      els.w1.style.transform = `scale(1.06) translate3d(${colX.toFixed(2)}%, 0, 0)`;
    } else if (p > 0.24 && s2On) {
      els.s2.style.clipPath = 'none';
    }

    // Scene 2: Roasting
    if (s2On) {
      const lp = seg(p, 0.16, 0.46);
      els.s2Scene.style.transform = `scale(${(1.08 + lp * 0.04 * m).toFixed(4)}) translate3d(${(px * -10).toFixed(1)}px, ${(lp * -18 * m + py * -6).toFixed(1)}px, 0)`;
      els.s2Mid.style.transform = `scale(1.06) translate3d(${(lp * -45 * m + px * 20).toFixed(1)}px, ${(lp * 32 * m + py * 10).toFixed(1)}px, 0)`;
      const copyOp = Math.min(seg(p, 0.21, 0.26), 1 - seg(p, 0.36, 0.40));
      els.s2Copy.style.opacity = (p >= 0.24 && p <= 0.36 ? 1 : copyOp).toFixed(3);
      els.s2Copy.style.transform = `translate3d(0, ${((0.5 - lp) * 28 * m).toFixed(1)}px, 0)`;
    }

    // Transition 2 -> 3: w2-beam horizontal wood slab sweeps bottom-to-top
    if (p >= 0.38 && p <= 0.46) {
      const e = easeInOut(t23);
      const beamY = 74 - e * 148; // +74% below to -74% above
      const revealTop = Math.max(0, Math.min(100, 50 + beamY));
      els.s3.style.clipPath = `inset(${revealTop.toFixed(2)}% 0 0 0)`;
      setVisible(els.w2, true);
      els.w2.style.transform = `scale(1.06) translate3d(0, ${beamY.toFixed(2)}%, 0)`;
    } else {
      setVisible(els.w2, false);
      if (p > 0.46 && s3On) els.s3.style.clipPath = 'none';
    }

    // Scene 3: Pour-Over
    if (s3On) {
      const lp = seg(p, 0.38, 0.64);
      els.s3Scene.style.transform = `scale(${(1.08 + lp * 0.04 * m).toFixed(4)}) translate3d(${(px * -10).toFixed(1)}px, ${(lp * -16 * m + py * -6).toFixed(1)}px, 0)`;
      els.s3Mid.style.transform = `scale(1.06) translate3d(${(lp * 50 * m + px * 22).toFixed(1)}px, ${(lp * 28 * m + py * 10).toFixed(1)}px, 0)`;
      const copyOp = Math.min(seg(p, 0.44, 0.49), 1 - seg(p, 0.58, 0.61));
      els.s3Copy.style.opacity = (p >= 0.49 && p <= 0.58 ? 1 : copyOp).toFixed(3);
      els.s3Copy.style.transform = `translate3d(0, ${((0.5 - lp) * 28 * m).toFixed(1)}px, 0)`;
    }

    // Transition 3 -> 4: Symmetrical terracotta cafe shutters close, swap at p=0.64, then part open
    if (p >= 0.60 && p <= 0.68) {
      setVisible(els.w3L, true);
      setVisible(els.w3R, true);
      let openPct = 100;
      if (p < 0.635) {
        openPct = (1 - easeInOut(seg(p, 0.60, 0.635))) * 102;
      } else if (p <= 0.645) {
        openPct = 0; // 100% closed seam during swap
      } else {
        openPct = easeInOut(seg(p, 0.645, 0.68)) * 102;
      }
      els.w3L.style.transform = `translate3d(-${openPct.toFixed(2)}%, 0, 0)`;
      els.w3R.style.transform = `translate3d(${openPct.toFixed(2)}%, 0, 0)`;
      els.s4.style.clipPath = 'none';
    } else {
      setVisible(els.w3L, false);
      setVisible(els.w3R, false);
    }

    // Scene 4: Courtyard
    if (s4On) {
      const lp = seg(p, 0.64, 0.88);
      els.s4Scene.style.transform = `scale(${(1.08 + lp * 0.04 * m).toFixed(4)}) translate3d(${(px * -10).toFixed(1)}px, ${(lp * -16 * m + py * -6).toFixed(1)}px, 0)`;
      els.s4Near.style.transform = `scale(1.06) translate3d(${(lp * 95 * m + px * 28).toFixed(1)}px, ${(lp * -38 * m + py * 14).toFixed(1)}px, 0)`;
      const copyOp = Math.min(seg(p, 0.66, 0.70), 1 - seg(p, 0.80, 0.83));
      els.s4Copy.style.opacity = (p >= 0.70 && p <= 0.80 ? 1 : copyOp).toFixed(3);
      els.s4Copy.style.transform = `translate3d(0, ${((0.5 - lp) * 26 * m).toFixed(1)}px, 0)`;
    }

    // Transition 4 -> 5: w1-col sweeps left-to-right revealing Twilight Finale
    if (p >= 0.82 && p <= 0.88) {
      const e = easeInOut(t45);
      const colX = -72 + e * 144;
      const revealRight = Math.max(0, Math.min(100, 50 - colX));
      els.s5.style.clipPath = `inset(0 ${revealRight.toFixed(2)}% 0 0)`;
      setVisible(els.w1, true);
      els.w1.style.transform = `scaleX(-1.06) scaleY(1.06) translate3d(${(-colX).toFixed(2)}%, 0, 0)`;
    } else if (p < 0.16 || p > 0.24) {
      setVisible(els.w1, false);
      if (p > 0.88 && s5On) els.s5.style.clipPath = 'none';
    }

    // Scene 5: Twilight Finale
    if (s5On) {
      const lp = seg(p, 0.82, 1.0);
      els.s5Scene.style.transform = `scale(${(1.06 + lp * 0.03 * m).toFixed(4)}) translate3d(${(px * -8).toFixed(1)}px, ${(py * -5).toFixed(1)}px, 0)`;
      els.s5Near.style.transform = `scale(1.06) translate3d(${(px * 22).toFixed(1)}px, ${(py * 10).toFixed(1)}px, 0)`;
      const copyOp = seg(p, 0.86, 0.91);
      els.s5Copy.style.opacity = (p >= 0.91 ? 1 : copyOp).toFixed(3);
      els.s5Copy.style.transform = `translate3d(0, ${((1 - copyOp) * 20 * m).toFixed(1)}px, 0)`;
    }
  }

  function updateScrollTarget() {
    if (forcedP !== null) return;
    const maxScroll = Math.max(1, scrollTrack.offsetHeight - window.innerHeight);
    targetP = clamp01(window.scrollY / maxScroll);
  }

  window.addEventListener('scroll', updateScrollTarget, { passive: true });
  window.addEventListener('resize', () => {
    updateScrollTarget();
    render(currentP);
  });

  if (hasFinePointer) {
    window.addEventListener('pointermove', (e) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  function tick() {
    if (forcedP !== null || isScreenshot || reducedMotion) {
      currentP = targetP;
      curPx = 0;
      curPy = 0;
    } else {
      currentP += (targetP - currentP) * 0.14;
      curPx += (pointerX - curPx) * 0.08;
      curPy += (pointerY - curPy) * 0.08;
    }
    render(currentP);
    requestAnimationFrame(tick);
  }

  // Native <dialog> wiring
  const dlgMenu = document.getElementById('dialog-menu');
  const dlgWa = document.getElementById('dialog-whatsapp');
  const backTop = document.getElementById('btn-back-top');

  function openDialog(dlg) {
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
  }

  [document.getElementById('btn-open-menu'), document.getElementById('btn-finale-menu')]
    .filter(Boolean)
    .forEach((b) => b.addEventListener('click', () => openDialog(dlgMenu)));

  [document.getElementById('btn-open-wa'), document.getElementById('btn-finale-wa')]
    .filter(Boolean)
    .forEach((b) => b.addEventListener('click', () => openDialog(dlgWa)));

  document.getElementById('btn-menu-to-wa')?.addEventListener('click', () => {
    dlgMenu?.close();
    openDialog(dlgWa);
  });

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => btn.closest('dialog')?.close());
  });

  [dlgMenu, dlgWa].filter(Boolean).forEach((dlg) => {
    dlg.addEventListener('click', (e) => {
      const rect = dlg.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (!inside) dlg.close();
    });
  });

  backTop?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  // Zero-CRUD WhatsApp Slip inside dialog
  const waState = {
    item: 'Pacote de grãos 250g',
    period: 'Manhã (8h às 12h)',
    name: '',
  };
  const waPreview = document.getElementById('wa-preview-msg');
  const waLink = document.getElementById('wa-send-link');
  const waName = document.getElementById('wa-name');

  function updateWaSlip() {
    const clean = waState.name.trim();
    const intro = clean ? `Olá, Torra Viva! Sou ${clean}.` : 'Olá, Torra Viva!';
    const msg = `${intro} Quero: ${waState.item}. Melhor horário: ${waState.period}. Podem confirmar?`;
    if (waPreview) waPreview.textContent = msg;
    if (waLink) waLink.href = `https://wa.me/5521999990000?text=${encodeURIComponent(msg)}`;
  }

  document.querySelectorAll('.slip-chip[data-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = btn.dataset.group;
      waState[g] = btn.dataset.value || '';
      document.querySelectorAll(`.slip-chip[data-group="${g}"]`).forEach((o) => {
        const active = o === btn;
        o.classList.toggle('is-selected', active);
        o.setAttribute('aria-pressed', String(active));
      });
      updateWaSlip();
    });
  });
  waName?.addEventListener('input', () => {
    waState.name = waName.value;
    updateWaSlip();
  });
  updateWaSlip();

  // QA text-box collector (used by scripts/qa_audit.py)
  window.__collectQaBoxes = () => {
    const candidates = document.querySelectorAll(
      '.cover-title, .cover-sub, .beat-copy h2, .beat-copy p, .beat-copy button, .corner-header.is-visible a, .corner-header.is-visible button'
    );
    const out = [];
    for (const el of candidates) {
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.8) continue;
      let parent = el.parentElement;
      let hidden = false;
      while (parent && parent !== document.body) {
        const pcs = getComputedStyle(parent);
        if (pcs.visibility === 'hidden' || parseFloat(pcs.opacity) < 0.8) {
          hidden = true;
          break;
        }
        parent = parent.parentElement;
      }
      if (hidden) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) continue;
      const bgMatch = (cs.backgroundColor || '').match(/rgba?\([^)]*,\s*([0-9.]+)\s*\)/);
      const hasOpaqueBg = bgMatch
        ? parseFloat(bgMatch[1]) >= 0.65
        : (cs.backgroundColor || '').startsWith('rgb(');
      out.push({
        label: (el.textContent || '').trim().slice(0, 40),
        color: cs.color,
        hasOpaqueBg,
        fontSize: parseFloat(cs.fontSize),
        fontWeight: parseInt(cs.fontWeight, 10) || 400,
        isCover: el.classList.contains('cover-title'),
        x0: Math.round(r.left),
        y0: Math.round(r.top),
        x1: Math.round(r.right),
        y1: Math.round(r.bottom),
      });
    }
    return out;
  };

  // Boot gating strictly on Beat-0 imgs + fonts (never stalls on offscreen decode)
  const beat0Imgs = [els.s1Scene, els.s1Mid, els.s1Near].filter(Boolean);
  function waitImg(img) {
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise((res) => {
      const done = () => res();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 4500);
    });
  }

  function warmOffscreen() {
    const others = document.querySelectorAll('.scene:not(.scene--1) img, .wipe');
    others.forEach((img) => {
      if (typeof img.decode === 'function') img.decode().catch(() => {});
    });
  }

  updateScrollTarget();
  render(currentP);
  tick();

  if (isScreenshot) {
    if (loader) loader.style.display = 'none';
    Promise.all([...beat0Imgs.map(waitImg), document.fonts.ready]).then(() => {
      render(currentP);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.__QA_TEXT_BOXES__ = window.__collectQaBoxes();
          document.body.id = 'screenshot-ready';
        });
      });
    });
  } else {
    Promise.all([...beat0Imgs.map(waitImg), document.fonts.ready]).then(() => {
      loader?.classList.add('is-hidden');
      setTimeout(warmOffscreen, 250);
    });
  }
})();
