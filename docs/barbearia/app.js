(() => {
  const cfgEl = document.getElementById('site-config');
  if (!cfgEl) return;

  let cfg = {};
  try {
    cfg = JSON.parse(cfgEl.textContent || '{}');
  } catch {
    return;
  }

  // 1. Mobile navigation toggle
  const menuBtn = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  if (menuBtn && nav) {
    const closeNav = () => {
      nav.classList.remove('is-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    };
    menuBtn.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeNav);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNav();
    });
  }

  // 2. Interactive Zero-CRUD WhatsApp pre-scheduling slip
  const state = {
    service: cfg.defaultService || '',
    period: cfg.defaultPeriod || '',
    name: '',
  };

  const previewEl = document.getElementById('wa-preview-text');
  const previewTimeEl = document.getElementById('wa-preview-time');
  const builderCta = document.getElementById('wa-builder-cta');
  const nameInput = document.getElementById('builder-name');

  function formatCurrentTime(tz) {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    } catch {
      return 'agora';
    }
  }

  function buildMessage() {
    const cleanName = state.name.trim();
    const intro = cleanName
      ? `${cfg.greetingPrefix || 'Olá!'} Meu nome é ${cleanName}.`
      : `${cfg.greetingPrefix || 'Olá!'}`;
    const serviceLine = state.service
      ? `Tenho interesse em: ${state.service}.`
      : 'Quero consultar horários disponíveis.';
    const periodLine = state.period
      ? `Prefiro no período: ${state.period}.`
      : '';
    return [intro, serviceLine, periodLine, 'Podem me passar a disponibilidade?']
      .filter(Boolean)
      .join(' ');
  }

  function updateBuilder() {
    const msg = buildMessage();
    if (previewEl) previewEl.textContent = msg;
    if (previewTimeEl) previewTimeEl.textContent = formatCurrentTime(cfg.timezone || 'America/Sao_Paulo');
    if (builderCta && cfg.whatsapp) {
      builderCta.href = `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(msg)}`;
    }
  }

  document.querySelectorAll('.option-btn[data-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const group = btn.dataset.group;
      state[group] = btn.dataset.value || '';
      document.querySelectorAll(`.option-btn[data-group="${group}"]`).forEach((other) => {
        const active = other === btn;
        other.classList.toggle('is-selected', active);
        other.setAttribute('aria-pressed', String(active));
      });
      updateBuilder();
    });
  });

  if (nameInput) {
    nameInput.addEventListener('input', () => {
      state.name = nameInput.value;
      updateBuilder();
    });
  }

  updateBuilder();

  // 3. Quiet live open/closed status text (no pulsing dots)
  function toMinutes(hhmm) {
    const [h, m] = String(hhmm).split(':').map(Number);
    return h * 60 + (m || 0);
  }

  function getNowInTz(tz) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const hour = map.hour === '24' ? 0 : Number(map.hour);
    return {
      day: dayMap[map.weekday] ?? 0,
      minutes: hour * 60 + Number(map.minute),
    };
  }

  function computeStatus() {
    const schedule = cfg.schedule || {};
    const tz = cfg.timezone || 'America/Sao_Paulo';
    let now;
    try {
      now = getNowInTz(tz);
    } catch {
      return null;
    }

    document.querySelectorAll('.hours-row[data-days]').forEach((row) => {
      const days = (row.dataset.days || '').split(',').map((d) => Number(d.trim()));
      row.classList.toggle('is-today', days.includes(now.day));
    });

    const todaySlot = schedule[String(now.day)];
    if (todaySlot) {
      const openMin = toMinutes(todaySlot[0]);
      const closeMin = toMinutes(todaySlot[1]);
      if (now.minutes >= openMin && now.minutes < closeMin) {
        return `${cfg.openLabel || 'Aberto agora'} · até ${todaySlot[1]}`;
      }
      if (now.minutes < openMin) {
        return `${cfg.closedLabel || 'Fechado agora'} · abre às ${todaySlot[0]}`;
      }
    }

    const dayLabels = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    for (let offset = 1; offset <= 7; offset++) {
      const d = (now.day + offset) % 7;
      const slot = schedule[String(d)];
      if (slot) {
        const when = offset === 1 ? 'amanhã' : dayLabels[d];
        return `${cfg.closedLabel || 'Fechado agora'} · abre ${when} às ${slot[0]}`;
      }
    }
    return null;
  }

  const statusText = computeStatus();
  if (statusText) {
    document.querySelectorAll('[data-live-status]').forEach((el) => {
      el.textContent = statusText;
    });
  }
})();
