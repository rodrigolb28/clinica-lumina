import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TEMPLATES_DIR = path.join(ROOT, 'templates');
const CLIENTS_DIR = path.join(ROOT, 'clients');
const DIST_DIR = path.join(ROOT, 'dist');

function esc(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function waUrl(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function renderTitleWithEmphasis(title = '', emphasis = '') {
  const safeTitle = esc(title);
  if (!emphasis) return safeTitle;
  const safeEmp = esc(emphasis);
  const idx = safeTitle.indexOf(safeEmp);
  if (idx === -1) return safeTitle;
  return `${safeTitle.slice(0, idx)}<em>${safeEmp}</em>${safeTitle.slice(idx + safeEmp.length)}`;
}

function buildVisualBlock(imgConfig, fallbackLabel, className, loading = 'eager', fetchPriority = '') {
  if (imgConfig && imgConfig.src) {
    const attrs = [
      `src="${esc(imgConfig.src)}"`,
      `alt="${esc(imgConfig.alt || fallbackLabel)}"`,
      imgConfig.width ? `width="${esc(imgConfig.width)}"` : '',
      imgConfig.height ? `height="${esc(imgConfig.height)}"` : '',
      `loading="${loading}"`,
      `decoding="async"`,
      fetchPriority ? `fetchpriority="${fetchPriority}"` : '',
    ].filter(Boolean).join(' ');
    return `<img class="${esc(className)}" ${attrs} />`;
  }
  return `
    <div class="photo-placeholder ${esc(className)}" role="img" aria-label="${esc(fallbackLabel)}">
      <span class="photo-placeholder__label">${esc(fallbackLabel)}</span>
    </div>
  `.trim();
}

function buildHoursTable(hours) {
  return (hours.display || []).map((row) => `
    <div class="hours-row" data-days="${esc((row.days || []).join(','))}">
      <dt>${esc(row.label)}</dt>
      <dd>${esc(row.time)}</dd>
    </div>
  `).join('\n');
}

function buildSchema(cfg) {
  const sameAs = [];
  if (cfg.contact?.instagramUrl) sameAs.push(cfg.contact.instagramUrl);
  const openingHoursSpecification = [];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const schedule = cfg.hours?.schedule || {};
  for (const [dayIdx, slot] of Object.entries(schedule)) {
    if (!slot) continue;
    openingHoursSpecification.push({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: dayNames[Number(dayIdx)],
      opens: slot[0],
      closes: slot[1],
    });
  }
  const obj = {
    '@context': 'https://schema.org',
    '@type': cfg.schemaType || 'LocalBusiness',
    name: cfg.brand.name,
    description: cfg.seo.description,
    telephone: cfg.contact.phoneDisplay,
    address: {
      '@type': 'PostalAddress',
      streetAddress: cfg.contact.street,
      addressLocality: cfg.contact.city,
      addressRegion: cfg.contact.state,
      postalCode: cfg.contact.postalCode || '',
      addressCountry: 'BR',
    },
    openingHoursSpecification,
  };
  if (cfg.contact.priceRange) obj.priceRange = cfg.contact.priceRange;
  if (cfg.images?.hero?.src && cfg.seo.siteUrl) {
    obj.image = `${cfg.seo.siteUrl.replace(/\/$/, '')}/${cfg.images.hero.src.replace(/^\//, '')}`;
  }
  if (sameAs.length) obj.sameAs = sameAs;
  if (cfg.contact.ratingValue && cfg.contact.reviewCount) {
    obj.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: String(cfg.contact.ratingValue),
      reviewCount: String(cfg.contact.reviewCount),
    };
  }
  return JSON.stringify(obj, null, 2);
}

function buildThemeCss(theme = {}) {
  const vars = [
    ['--bg', theme.bg],
    ['--bg-alt', theme.bgAlt],
    ['--surface', theme.surface],
    ['--ink', theme.ink],
    ['--ink-soft', theme.inkSoft],
    ['--muted', theme.muted],
    ['--line', theme.line],
    ['--accent', theme.accent],
    ['--accent-contrast', theme.accentContrast],
    ['--wa', theme.wa || '#1B6B40'],
    ['--wa-hover', theme.waHover || '#145532'],
    ['--wa-ink', theme.waInk || '#FFFFFF'],
    ['--font-display', theme.fontDisplay],
    ['--font-body', theme.fontBody],
    ['--font-mono', theme.fontMono || "'IBM Plex Mono', ui-monospace, monospace"],
    ['--radius', theme.radius || '3px'],
  ].filter(([, v]) => Boolean(v));
  return `:root {\n${vars.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;
}

function buildClient(slug) {
  const clientDir = path.join(CLIENTS_DIR, slug);
  const configPath = path.join(clientDir, 'config.json');
  if (!fs.existsSync(configPath)) {
    throw new Error(`Configuração não encontrada: ${configPath}`);
  }
  const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  const outDir = path.join(DIST_DIR, slug);

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  fs.copyFileSync(path.join(TEMPLATES_DIR, 'styles.css'), path.join(outDir, 'styles.css'));
  fs.copyFileSync(path.join(TEMPLATES_DIR, 'app.js'), path.join(outDir, 'app.js'));

  const assetsSrc = path.join(clientDir, 'assets');
  if (fs.existsSync(assetsSrc)) {
    fs.cpSync(assetsSrc, path.join(outDir, 'assets'), { recursive: true });
  }

  const headersContent = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN

/*.css
  Cache-Control: public, max-age=3600

/*.js
  Cache-Control: public, max-age=3600

/assets/*
  Cache-Control: public, max-age=2592000, immutable
`;
  fs.writeFileSync(path.join(outDir, '_headers'), headersContent);

  const heroWaHref = waUrl(cfg.contact.whatsapp, cfg.hero.waMessage);
  const headerWaHref = waUrl(cfg.contact.whatsapp, cfg.header?.waMessage || cfg.hero.waMessage);

  const servicesHtml = (cfg.services.items || []).map((s, idx) => {
    const href = waUrl(cfg.contact.whatsapp, s.waMessage || `Olá! Quero informações sobre ${s.name}.`);
    return `
      <li class="service-row">
        <a class="service-row__link" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-wa-track="${esc(s.name)}">
          <span class="service-row__num">${String(idx + 1).padStart(2, '0')}</span>
          <span class="service-row__main">
            <span class="service-row__title">${esc(s.name)}</span>
            <span class="service-row__desc">${esc(s.description)}</span>
          </span>
          <span class="service-row__meta">${esc(s.meta || '')}</span>
          <span class="service-row__action">${esc(s.ctaLabel || 'Consultar')} <span aria-hidden="true">&#8599;</span></span>
        </a>
      </li>
    `;
  }).join('\n');

  const serviceChipsHtml = (cfg.builder.services || []).map((label, idx) => `
    <button type="button" class="option-btn${idx === 0 ? ' is-selected' : ''}" data-group="service" data-value="${esc(label)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${esc(label)}</button>
  `).join('\n');

  const periodChipsHtml = (cfg.builder.periods || []).map((label, idx) => `
    <button type="button" class="option-btn${idx === 0 ? ' is-selected' : ''}" data-group="period" data-value="${esc(label)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${esc(label)}</button>
  `).join('\n');

  const credentialsHtml = (cfg.about.credentials || []).map((item) => `
    <li>${esc(item)}</li>
  `).join('\n');

  const testimonialsHtml = (cfg.testimonials.items || []).map((t) => `
    <figure class="quote-item">
      <blockquote>“${esc(t.quote)}”</blockquote>
      <figcaption>
        <strong>${esc(t.author)}</strong>
        <span>${esc(t.detail)}</span>
      </figcaption>
    </figure>
  `).join('\n');

  const faqHtml = (cfg.faq.items || []).map((item, idx) => `
    <details class="faq-row"${idx === 0 ? ' open' : ''}>
      <summary>${esc(item.question)}</summary>
      <div class="faq-row__answer">
        <p>${esc(item.answer)}</p>
      </div>
    </details>
  `).join('\n');

  const manifestoMetaHtml = (cfg.manifesto?.meta || []).map((m) => `
    <div class="meta-line">
      <dt>${esc(m.label)}</dt>
      <dd>${esc(m.value)}</dd>
    </div>
  `).join('\n');

  const runtimeData = {
    brandName: cfg.brand.name,
    whatsapp: String(cfg.contact.whatsapp || '').replace(/\D/g, ''),
    greetingPrefix: cfg.builder.greetingPrefix || 'Olá!',
    defaultService: cfg.builder.services?.[0] || '',
    defaultPeriod: cfg.builder.periods?.[0] || '',
    schedule: cfg.hours?.schedule || {},
    timezone: cfg.hours?.timezone || 'America/Sao_Paulo',
    openLabel: cfg.hours?.openLabel || 'Aberto agora',
    closedLabel: cfg.hours?.closedLabel || 'Fechado agora',
  };

  const safeRuntimeJson = JSON.stringify(runtimeData).replace(/</g, '\\u003c');
  const ogImageTag = cfg.images?.hero?.src
    ? `<meta property="og:image" content="${esc(cfg.seo.siteUrl ? `${cfg.seo.siteUrl.replace(/\/$/, '')}/${cfg.images.hero.src}` : cfg.images.hero.src)}" />`
    : '';

  const template = fs.readFileSync(path.join(TEMPLATES_DIR, 'index.html'), 'utf8');
  const replacements = {
    '{{LANG}}': esc(cfg.seo.lang || 'pt-BR'),
    '{{COLOR_SCHEME}}': esc(cfg.theme?.mode || 'light'),
    '{{TITLE}}': esc(cfg.seo.title),
    '{{DESCRIPTION}}': esc(cfg.seo.description),
    '{{THEME_COLOR}}': esc(cfg.theme?.bg || '#F4F2EC'),
    '{{GOOGLE_FONTS_URL}}': esc(cfg.theme?.googleFontsUrl || ''),
    '{{OG_IMAGE_TAG}}': ogImageTag,
    '{{THEME_CSS}}': buildThemeCss(cfg.theme),
    '{{JSON_LD}}': buildSchema(cfg),
    '{{RUNTIME_JSON}}': safeRuntimeJson,
    '{{DEMO_BANNER}}': cfg.demoNote
      ? `<div class="demo-bar" role="note">${esc(cfg.demoNote)}</div>`
      : '',
    '{{BRAND_WORDMARK}}': esc(cfg.brand.wordmark || cfg.brand.name),
    '{{BRAND_NAME}}': esc(cfg.brand.name),
    '{{BRAND_LOCATION}}': esc(`${cfg.contact.neighborhood}, ${cfg.contact.state}`),
    '{{HEADER_WA_HREF}}': esc(headerWaHref),
    '{{HEADER_CTA}}': esc(cfg.header?.ctaLabel || 'WhatsApp'),
    '{{HERO_META}}': esc(cfg.hero.metaLine || ''),
    '{{HERO_TITLE_HTML}}': renderTitleWithEmphasis(cfg.hero.title, cfg.hero.titleEmphasis),
    '{{HERO_SUBTITLE}}': esc(cfg.hero.subtitle),
    '{{HERO_PRIMARY_CTA}}': esc(cfg.hero.primaryCta),
    '{{HERO_SECONDARY_CTA}}': esc(cfg.hero.secondaryCta),
    '{{HERO_WA_HREF}}': esc(heroWaHref),
    '{{HERO_VISUAL}}': buildVisualBlock(cfg.images?.hero, cfg.hero.imageCaption || cfg.brand.name, 'hero-photo', 'eager', 'high'),
    '{{HERO_CAPTION}}': esc(cfg.hero.imageCaption || ''),
    '{{MANIFESTO_META_HTML}}': manifestoMetaHtml,
    '{{MANIFESTO_TEXT}}': esc(cfg.manifesto?.text || ''),
    '{{SERVICES_LABEL}}': esc(cfg.services.label || 'Serviços'),
    '{{SERVICES_TITLE}}': esc(cfg.services.title),
    '{{SERVICES_HTML}}': servicesHtml,
    '{{BUILDER_LABEL}}': esc(cfg.builder.label || 'Pré-agendamento'),
    '{{BUILDER_TITLE}}': esc(cfg.builder.title),
    '{{BUILDER_SUBTITLE}}': esc(cfg.builder.subtitle),
    '{{SERVICE_CHIPS}}': serviceChipsHtml,
    '{{PERIOD_CHIPS}}': periodChipsHtml,
    '{{BUILDER_NAME_LABEL}}': esc(cfg.builder.nameLabel || 'Seu nome (opcional)'),
    '{{BUILDER_NAME_PLACEHOLDER}}': esc(cfg.builder.namePlaceholder || 'Ex.: Mariana'),
    '{{BUILDER_SLIP_TITLE}}': esc(cfg.builder.slipTitle || 'Mensagem pronta'),
    '{{BUILDER_CTA}}': esc(cfg.builder.ctaLabel || 'Abrir no WhatsApp'),
    '{{BUILDER_FOOTNOTE}}': esc(cfg.builder.footnote || ''),
    '{{ABOUT_VISUAL_PRIMARY}}': buildVisualBlock(cfg.images?.specialist, cfg.about.name, 'about-img-primary', 'lazy'),
    '{{ABOUT_PRIMARY_CAPTION}}': esc(cfg.about.primaryCaption || `${cfg.about.name} — ${cfg.about.role}`),
    '{{ABOUT_VISUAL_SECONDARY}}': buildVisualBlock(cfg.images?.care, cfg.about.roomCaption || cfg.brand.name, 'about-img-secondary', 'lazy'),
    '{{ABOUT_ROOM_CAPTION}}': esc(cfg.about.roomCaption || ''),
    '{{ABOUT_LABEL}}': esc(cfg.about.label || 'Sobre'),
    '{{ABOUT_TITLE}}': esc(cfg.about.title),
    '{{ABOUT_BIO}}': esc(cfg.about.bio),
    '{{ABOUT_CREDENTIALS}}': credentialsHtml,
    '{{ABOUT_CTA}}': esc(cfg.about.ctaLabel || 'Conversar pelo WhatsApp'),
    '{{ABOUT_WA_HREF}}': esc(waUrl(cfg.contact.whatsapp, cfg.about.waMessage || cfg.hero.waMessage)),
    '{{TESTIMONIALS_TITLE}}': esc(cfg.testimonials.title),
    '{{TESTIMONIALS_SCORE}}': esc(cfg.contact.ratingValue ? `${cfg.contact.ratingValue.replace('.', ',')} / 5 no Google` : ''),
    '{{TESTIMONIALS_COUNT}}': esc(cfg.contact.reviewCount ? `· ${cfg.contact.reviewCount} avaliações` : ''),
    '{{TESTIMONIALS_HTML}}': testimonialsHtml,
    '{{FAQ_TITLE}}': esc(cfg.faq.title),
    '{{FAQ_NOTE}}': esc(cfg.faq.note || ''),
    '{{FAQ_HTML}}': faqHtml,
    '{{LOCATION_TITLE}}': esc(cfg.location.title),
    '{{ADDRESS_LINE}}': esc(`${cfg.contact.street}, ${cfg.contact.neighborhood}`),
    '{{ADDRESS_CITY}}': esc(`${cfg.contact.city} — ${cfg.contact.state}`),
    '{{ADDRESS_NOTE}}': esc(cfg.contact.addressNote || ''),
    '{{PHONE_DISPLAY}}': esc(cfg.contact.phoneDisplay),
    '{{INSTAGRAM_HANDLE}}': esc(cfg.contact.instagramHandle || ''),
    '{{INSTAGRAM_URL}}': esc(cfg.contact.instagramUrl || '#'),
    '{{MAPS_URL}}': esc(cfg.contact.mapsUrl),
    '{{HOURS_HTML}}': buildHoursTable(cfg.hours || {}),
    '{{HOURS_NOTE}}': esc(cfg.hours?.note || ''),
    '{{FOOTER_NOTE}}': esc(cfg.footer?.note || `© 2026 ${cfg.brand.name}.`),
  };

  let html = template;
  for (const [key, val] of Object.entries(replacements)) {
    html = html.split(key).join(val);
  }

  const leftover = html.match(/\{\{[A-Z0-9_]+\}\}/g);
  if (leftover) {
    throw new Error(`Tokens não substituídos em ${slug}: ${[...new Set(leftover)].join(', ')}`);
  }

  fs.writeFileSync(path.join(outDir, 'index.html'), html);
  return outDir;
}

const args = process.argv.slice(2);
const slugs = args.includes('--all') || args.length === 0
  ? fs.readdirSync(CLIENTS_DIR).filter((d) => fs.existsSync(path.join(CLIENTS_DIR, d, 'config.json')))
  : args;

for (const slug of slugs) {
  const out = buildClient(slug);
  console.log(`Built ${slug} -> ${out}`);
}
