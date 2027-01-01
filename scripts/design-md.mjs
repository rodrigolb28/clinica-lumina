import fs from 'node:fs';

function unquote(raw) {
  const s = raw.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  if (s === 'true') return true;
  if (s === 'false') return false;
  return s;
}

/**
 * Zero-dependency YAML subset parser tailored for DESIGN.md token blocks:
 * nested mappings + scalar strings/numbers/booleans + inline comments.
 */
function parseSimpleYaml(yamlText) {
  const root = {};
  const stack = [{ indent: -1, obj: root }];

  for (const rawLine of yamlText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('- ')) continue; // lists not needed for token maps

    const indent = rawLine.match(/^ */)[0].length;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx === -1) continue;

    const key = trimmed.slice(0, colonIdx).trim();
    let valPart = trimmed.slice(colonIdx + 1).trim();

    // Strip unquoted trailing comments
    if (valPart && !valPart.startsWith('"') && !valPart.startsWith("'")) {
      const hashIdx = valPart.indexOf(' #');
      if (hashIdx !== -1) valPart = valPart.slice(0, hashIdx).trim();
    }

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
      stack.pop();
    }
    const parent = stack[stack.length - 1].obj;

    if (valPart === '') {
      const child = {};
      parent[key] = child;
      stack.push({ indent, obj: child });
    } else {
      parent[key] = unquote(valPart);
    }
  }
  return root;
}

function getByPath(tree, dottedPath) {
  return dottedPath.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), tree);
}

function resolveRefs(node, root, depth = 0) {
  if (depth > 10) return node;
  if (typeof node === 'string') {
    const m = node.match(/^\{([a-zA-Z0-9_.-]+)\}$/);
    if (m) {
      const target = getByPath(root, m[1]);
      if (target === undefined) {
        throw new Error(`Token reference not found in DESIGN.md: ${node}`);
      }
      return resolveRefs(target, root, depth + 1);
    }
    return node;
  }
  if (node && typeof node === 'object' && !Array.isArray(node)) {
    const out = {};
    for (const [k, v] of Object.entries(node)) {
      out[k] = resolveRefs(v, root, depth + 1);
    }
    return out;
  }
  return node;
}

function parseHex(hex) {
  const clean = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex) {
  const rgb = parseHex(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fgHex, bgHex) {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  if (l1 === null || l2 === null) return null;
  const [bright, dark] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

function buildGoogleFontsUrl(typography = {}) {
  const families = new Set();
  for (const spec of Object.values(typography)) {
    if (spec && typeof spec === 'object' && spec.fontFamily) {
      families.add(String(spec.fontFamily).trim());
    }
  }
  const params = [];
  for (const fam of families) {
    const encoded = encodeURIComponent(fam).replace(/%20/g, '+');
    if (fam === 'Instrument Serif') {
      params.push(`family=${encoded}:ital@0;1`);
    } else if (fam === 'IBM Plex Mono') {
      params.push(`family=${encoded}:wght@400;500`);
    } else {
      params.push(`family=${encoded}:wght@400;500;600`);
    }
  }
  return params.length ? `https://fonts.googleapis.com/css2?${params.join('&')}&display=swap` : '';
}

function formatFontStack(family, kind) {
  const f = family ? `'${family}', ` : '';
  if (kind === 'serif') return `${f}Georgia, serif`;
  if (kind === 'mono') return `${f}ui-monospace, monospace`;
  return `${f}-apple-system, BlinkMacSystemFont, sans-serif`;
}

export function loadDesignMd(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  let merged = {};

  // 1. YAML Front Matter
  const fmMatch = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (fmMatch) {
    merged = { ...merged, ...parseSimpleYaml(fmMatch[1]) };
  }

  // 2. Interleaved fenced ```yaml blocks (per DESIGN.md spec)
  const blockRe = /```yaml\r?\n([\s\S]*?)\r?\n```/g;
  let m;
  while ((m = blockRe.exec(text)) !== null) {
    const block = parseSimpleYaml(m[1]);
    for (const [k, v] of Object.entries(block)) {
      if (k in merged) {
        throw new Error(`Duplicate top-level key "${k}" across YAML blocks in ${filePath}`);
      }
      merged[k] = v;
    }
  }

  const tokens = resolveRefs(merged, merged);
  const c = tokens.colors || {};
  const t = tokens.typography || {};
  const r = tokens.rounded || {};
  const mo = tokens.motion || {};

  // Verify WCAG AA (4.5:1) on critical foreground/background pairs
  const pairs = [
    ['on-surface on background', c['on-surface'] || c.primary, c.background],
    ['on-surface-variant on background', c['on-surface-variant'], c.background],
    ['on-whatsapp on whatsapp', c['on-whatsapp'] || '#FFFFFF', c.whatsapp],
    ['on-primary on primary', c['on-primary'], c.primary],
  ];

  const checks = [];
  for (const [label, fg, bg] of pairs) {
    if (!fg || !bg) continue;
    const ratio = contrastRatio(fg, bg);
    if (ratio === null) continue;
    const roundedRatio = Number(ratio.toFixed(2));
    checks.push({ label, ratio: roundedRatio, pass: ratio >= 4.5 });
    if (ratio < 4.5) {
      throw new Error(`WCAG AA contrast failure in ${filePath}: ${label} (${fg} on ${bg}) = ${roundedRatio}:1 (< 4.5:1)`);
    }
  }

  const bgLum = relativeLuminance(c.background);
  const colorScheme = bgLum !== null && bgLum < 0.35 ? 'dark' : 'light';

  const displayFamily = t['display-lg']?.fontFamily || t['headline-lg']?.fontFamily || 'Instrument Serif';
  const bodyFamily = t['body-md']?.fontFamily || 'Hanken Grotesk';
  const monoFamily = t['label-mono']?.fontFamily || 'IBM Plex Mono';

  const cssVars = {
    '--bg': c.background,
    '--bg-alt': c['surface-alt'] || c.background,
    '--surface': c.surface || c.background,
    '--ink': c['on-surface'] || c.primary,
    '--ink-soft': c['on-surface-variant'] || c['on-surface'] || c.primary,
    '--muted': c.muted || c['on-surface-variant'],
    '--line': c.outline || c['surface-alt'],
    '--accent': c.accent || c.primary,
    '--accent-contrast': c['on-accent'] || c['on-primary'] || c.background,
    '--wa': c.whatsapp || '#1B6B40',
    '--wa-hover': c['whatsapp-hover'] || '#145432',
    '--wa-ink': c['on-whatsapp'] || '#FFFFFF',
    '--font-display': formatFontStack(displayFamily, 'serif'),
    '--font-body': formatFontStack(bodyFamily, 'sans'),
    '--font-mono': formatFontStack(monoFamily, 'mono'),
    '--radius': r.control || '3px',
    '--radius-photo': r.photo || '2px',
    '--motion-fast': mo.fast?.duration || '150ms',
    '--motion-standard': mo.standard?.duration || '280ms',
    '--motion-ease': mo.fast?.timingFunction || mo.standard?.timingFunction || 'cubic-bezier(0.22, 1, 0.36, 1)',
  };

  const cssBlock = `:root {\n${Object.entries(cssVars)
    .filter(([, v]) => Boolean(v))
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')}\n}`;

  return {
    name: tokens.name || 'DESIGN.md',
    description: tokens.description || '',
    colorScheme,
    themeColor: c.background || '#F4F2EC',
    googleFontsUrl: buildGoogleFontsUrl(t),
    cssBlock,
    cssVars,
    contrastChecks: checks,
  };
}
