(() => {
  const PHONE = '5521999990000';
  const SCHEDULE = {
    1: [7 * 60, 20 * 60],
    2: [7 * 60, 20 * 60],
    3: [7 * 60, 20 * 60],
    4: [7 * 60, 20 * 60],
    5: [7 * 60, 20 * 60],
    6: [8 * 60, 14 * 60],
  };

  function getSaoPauloNow() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Sao_Paulo',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(new Date());
      const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
      const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return {
        day: dayMap[map.weekday] ?? new Date().getDay(),
        minutes: Number(map.hour) * 60 + Number(map.minute),
      };
    } catch {
      const now = new Date();
      return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() };
    }
  }

  function updateHoursStatus() {
    const { day, minutes } = getSaoPauloNow();
    const slot = SCHEDULE[day];
    const isOpen = Boolean(slot && minutes >= slot[0] && minutes < slot[1]);
    const label = isOpen
      ? `Aberto agora · até ${String(Math.floor(slot[1] / 60)).padStart(2, '0')}h`
      : 'Fechado agora · Seg a Sex 07h–20h';

    document.querySelectorAll('[data-live-status]').forEach((el) => {
      el.textContent = label;
    });
    document.querySelectorAll('[data-status-dot]').forEach((dot) => {
      dot.classList.toggle('is-closed', !isOpen);
    });
    document.querySelectorAll('.hours-row[data-days]').forEach((row) => {
      const days = row.dataset.days.split(',').map(Number);
      row.classList.toggle('is-today', days.includes(day));
    });
  }

  // Zero-CRUD WhatsApp message builder
  const state = {
    service: 'Pilates Clínico em Aparelhos',
    period: 'Manhã (07h às 12h)',
    name: '',
  };
  const previewEl = document.getElementById('wa-preview-text');
  const ctaEl = document.getElementById('wa-builder-cta');
  const nameEl = document.getElementById('wa-name');

  function updateWaSlip() {
    const clean = state.name.trim();
    const intro = clean ? `Olá, Aura Studio! Sou ${clean}.` : 'Olá, Aura Studio!';
    const msg = `${intro} Gostaria de agendar: ${state.service}. Melhor período: ${state.period}. Têm horário disponível?`;
    if (previewEl) previewEl.textContent = msg;
    if (ctaEl) ctaEl.href = `https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}`;
  }

  document.querySelectorAll('.chip[data-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.dataset.group;
      state[group] = btn.dataset.value || '';
      document.querySelectorAll(`.chip[data-group="${group}"]`).forEach((other) => {
        const active = other === btn;
        other.classList.toggle('is-selected', active);
        other.setAttribute('aria-pressed', String(active));
      });
      updateWaSlip();
    });
  });

  nameEl?.addEventListener('input', () => {
    state.name = nameEl.value;
    updateWaSlip();
  });

  // Native <dialog> wiring with Safari closedBy fallback & returnValue reset
  const dlg = document.getElementById('dialog-plans');
  const openBtn = document.getElementById('btn-open-plans');

  openBtn?.addEventListener('click', () => {
    if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
  });

  dlg?.addEventListener('close', () => {
    dlg.returnValue = '';
  });

  if (dlg && !('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dlg.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e);
    });
    dlg.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e)) dlg.close();
    });
  }

  // QA contrast collector (used by scripts/qa_glass.py)
  window.__collectGlassQaBoxes = () => {
    const selector = [
      'h1',
      'h2',
      '.hero-lead',
      '.metric-value',
      '.metric-label',
      '.session-title',
      '.session-desc',
      '.session-meta',
      '.preview-message',
      '.quote-card blockquote',
      '.faq-item summary',
      '.btn--primary',
      '.btn--ghost',
      '.chip',
      '.brand__name',
      '.status-pill',
    ].join(', ');

    const headerRect = document.querySelector('.glass-header')?.getBoundingClientRect();
    const dockEl = document.querySelector('.mobile-dock');
    const dockRect = dockEl && getComputedStyle(dockEl).display !== 'none' ? dockEl.getBoundingClientRect() : null;

    const out = [];
    for (const el of document.querySelectorAll(selector)) {
      if (el.closest('dialog:not([open])')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.8) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 12 || r.height < 12) continue;
      const topLimit = headerRect && !el.closest('.glass-header') ? headerRect.bottom : 0;
      const botLimit = dockRect && !el.closest('.mobile-dock') ? dockRect.top : window.innerHeight;
      if (r.bottom <= topLimit || r.top >= botLimit) continue;
      if (!el.closest('.glass-header') && !el.closest('.mobile-dock')) {
        if (r.top < topLimit || r.bottom > botLimit) continue;
      }
      const isOpaqueSolid =
        el.classList.contains('btn--primary') ||
        (el.classList.contains('chip') && el.classList.contains('is-selected'));
      out.push({
        label: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
        color: cs.color,
        isOpaqueSolid,
        fontSize: parseFloat(cs.fontSize),
        fontWeight: parseInt(cs.fontWeight, 10) || 400,
        x0: Math.round(r.left),
        y0: Math.round(r.top),
        x1: Math.round(r.right),
        y1: Math.round(r.bottom),
      });
    }
    return out;
  };

  updateHoursStatus();
  updateWaSlip();
})();
