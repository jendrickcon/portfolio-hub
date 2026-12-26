// Interactive Kuro Studio Composite SVG Stage (Zero-build browser ESM).
// Faithfully mirrors Kuro's art-style-defs.tsx, studio-panoramic-room.tsx,
// studio-desk-overlay.tsx, kuromate-character-svg.tsx & style-button-swatches.tsx
// with collision-safe per-mount SVG <defs>, custom names, 9:16 / Wide framing,
// and reduced-motion safety.

export const KURO_STUDIO_ART_STYLES = Object.freeze({
  'editorial-vector': {
    title: 'Editorial Vector',
    hint: 'Lineless two-tone silhouettes, soft depth & luminous rim accents',
  },
  risograph: {
    title: 'Risograph',
    hint: '45° halftone dot screens, spot cobalt/coral inks & offset registration',
  },
  'paper-cutout': {
    title: 'Paper Cutout',
    hint: 'Multi-plane stacked cardstock shadows, deckle cuts & fiber grain',
  },
  claymation: {
    title: 'Claymation',
    hint: 'Sculpted plasticine specular bevels, soft inner AO & thumbprint grain',
  },
  'pixel-art': {
    title: 'Pixel Art',
    hint: 'Crisp aliased ink cel-outlines, dithered bands & retro pixel framing',
  },
  sketchbook: {
    title: 'Sketchbook',
    hint: 'Dot-grid notebook paper, margin rule, hand-inked contours & highlighter sweeps',
  },
});

export const KURO_STUDIO_CASTS = Object.freeze({
  classic: { title: 'Classic', note: 'Signature streetwear & studio headsets' },
  scholar: { title: 'Scholar', note: 'Tailored academy blazers & distinct frames' },
  noir: { title: 'Noir', note: 'Monochrome detective cinema with signature pins' },
  pets: { title: 'Pets', note: 'Maya (dog), Leo (cat) & Sam (bunny) knit cast' },
  robot: { title: 'Robot', note: 'Brushed mini-bots with luminous LED visors' },
  astro: { title: 'Astro', note: 'Zero-G glass helmets & mission spacesuits' },
});

export const KURO_STUDIO_BACKDROPS = Object.freeze({
  'classic-studio': { title: 'Classic Studio', tag: 'ON AIR · Warm booth' },
  classroom: { title: 'Classroom', tag: 'Chalkboard & sunlit blinds' },
  forest: { title: 'Forest', tag: 'Twilight pines & fireflies' },
  observatory: { title: 'Observatory', tag: 'Glass star-dome & telescope' },
});

const HOST_LINES = Object.freeze({
  maya: {
    defaultName: 'Maya',
    role: 'Explainer',
    color: '#3B82F6',
    soft: '#68A4FF',
    line: '“Same notes, totally different medium — swap styles live before export.”',
  },
  leo: {
    defaultName: 'Leo',
    role: 'Questioner',
    color: '#F59E0B',
    soft: '#FBBF24',
    line: '“Wait — even the desk props and room lighting shift with the art style?”',
  },
  sam: {
    defaultName: 'Sam',
    role: 'Challenger',
    color: '#10B981',
    soft: '#34D399',
    line: '“Three hosts, four rooms, six styles — all procedural SVG, zero GPU.”',
  },
});

// Exact Kuro repo constants (src/components/kuro/studio/art-style-defs.tsx)
export const RISO_PALETTE = Object.freeze({
  paper: '#ECE2CF',
  paperLight: '#F3EBDC',
  cobaltDeep: '#1B2A6B',
  cobaltMid: '#2B439E',
  cobaltSoft: '#4D66BF',
  tealDeep: '#113B42',
  tealMid: '#1E5F63',
  charcoalDeep: '#181B26',
  coral: '#FF5238',
  red: '#FF3B5C',
  marigold: '#FFBE3B',
  indigo: '#121738',
});

export const SKETCHBOOK_PALETTE = Object.freeze({
  paper: '#FAF6EC',
  paperShade: '#EFE7D6',
  ink: '#231F2B',
  inkCharcoal: '#1E1B24',
  dot: '#BFB5A1',
  marginLine: '#F28B82',
  ruleLine: '#D7CEBC',
  hlYellow: '#F9E28B',
  hlCoral: '#F7B5A3',
  hlCyan: '#A5E8F7',
});

const PIXEL_INK = '#111014';

let uidSeq = 0;

function esc(str) {
  return String(str).replace(/[&<>"']/g, (ch) => (
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
  ));
}

function resolveDisplayName(key, displayNames) {
  const fallback = (HOST_LINES[key] || HOST_LINES.maya).defaultName;
  const raw = displayNames && typeof displayNames[key] === 'string' ? displayNames[key].trim() : '';
  return raw ? raw.slice(0, 20) : fallback;
}

function buildDefs(uid, artStyle, isNoir, reducedMotion) {
  const parts = [];
  const risoDark = isNoir ? '#0E0F14' : RISO_PALETTE.indigo;
  const risoCobalt = isNoir ? '#363842' : RISO_PALETTE.cobaltMid;
  const risoCoral = RISO_PALETTE.coral;
  const risoGold = isNoir ? '#A1A1AA' : RISO_PALETTE.marigold;

  parts.push(`
    <radialGradient id="ks-spot-${uid}" cx="50%" cy="22%" r="72%">
      <stop offset="0%" stop-color="#FFF6E0" stop-opacity="0.22"/>
      <stop offset="65%" stop-color="#FFF6E0" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFF6E0" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ks-speak-${uid}" cx="50%" cy="35%" r="60%">
      <stop offset="0%" stop-color="#60A5FA" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#60A5FA" stop-opacity="0"/>
    </radialGradient>
  `);

  if (artStyle === 'editorial-vector' && !reducedMotion) {
    parts.push(`
      <filter id="ks-ed-shadow-${uid}" x="-18%" y="-18%" width="136%" height="140%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#070510" flood-opacity="0.32"/>
      </filter>
      <filter id="ks-ed-glow-${uid}" x="-28%" y="-28%" width="156%" height="156%">
        <feGaussianBlur stdDeviation="3.2" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    `);
  }

  if (artStyle === 'risograph') {
    parts.push(`
      <pattern id="ks-riso-dots-${uid}" width="5.4" height="5.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="2.7" cy="2.7" r="1.85" fill="${risoDark}" opacity="0.52"/>
      </pattern>
      <pattern id="ks-riso-dots-coral-${uid}" width="5.6" height="5.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="2.8" cy="2.8" r="1.8" fill="${risoCoral}" opacity="0.58"/>
      </pattern>
      <pattern id="ks-riso-dots-blue-${uid}" width="5.6" height="5.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="2.8" cy="2.8" r="1.9" fill="${risoCobalt}" opacity="0.58"/>
      </pattern>
      <pattern id="ks-riso-dots-gold-${uid}" width="5.8" height="5.8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="2.9" cy="2.9" r="1.85" fill="${risoGold}" opacity="0.50"/>
      </pattern>
      <pattern id="ks-riso-paper-${uid}" width="44" height="44" patternUnits="userSpaceOnUse">
        <circle cx="6" cy="8" r="0.9" fill="${RISO_PALETTE.paperLight}" opacity="0.16"/>
        <circle cx="21" cy="5" r="0.75" fill="${risoDark}" opacity="0.16"/>
        <circle cx="35" cy="14" r="0.85" fill="${risoCoral}" opacity="0.14"/>
        <circle cx="12" cy="25" r="0.9" fill="${RISO_PALETTE.paperLight}" opacity="0.14"/>
        <circle cx="29" cy="29" r="0.8" fill="${risoDark}" opacity="0.14"/>
        <path d="M3 16 L8 15 M24 20 L28 21 M14 34 L19 33" stroke="${RISO_PALETTE.paperLight}" stroke-width="0.55" opacity="0.13"/>
      </pattern>
    `);
  }

  if (artStyle === 'paper-cutout') {
    if (!reducedMotion) {
      parts.push(`
        <filter id="ks-paper-sm-${uid}" x="-18%" y="-18%" width="140%" height="140%">
          <feDropShadow dx="1.8" dy="2.6" stdDeviation="0.9" flood-color="#0B0805" flood-opacity="0.44"/>
        </filter>
        <filter id="ks-paper-md-${uid}" x="-20%" y="-20%" width="144%" height="144%">
          <feDropShadow dx="3.4" dy="4.8" stdDeviation="1.4" flood-color="#0B0805" flood-opacity="0.48"/>
        </filter>
        <filter id="ks-paper-lg-${uid}" x="-22%" y="-22%" width="148%" height="148%">
          <feDropShadow dx="5.2" dy="7.2" stdDeviation="2.2" flood-color="#070503" flood-opacity="0.52"/>
        </filter>
      `);
    }
    parts.push(`
      <pattern id="ks-paper-grain-${uid}" width="127" height="139" patternUnits="userSpaceOnUse">
        <path d="M9 17 L16 15 M72 12 L81 14 M38 49 L45 47 M102 61 L111 59 M18 98 L26 96 M84 117 L93 115" stroke="#FFFFFF" stroke-width="0.65" opacity="0.12"/>
        <path d="M24 31 L31 33 M91 27 L97 29 M14 68 L22 70 M64 81 L72 79 M107 102 L115 100" stroke="#1A140E" stroke-width="0.6" opacity="0.1"/>
        <path d="M11 23 Q34 19 48 27 M27 89 Q58 84 82 95" fill="none" stroke="#FFFFFF" stroke-width="0.55" opacity="0.09"/>
      </pattern>
    `);
  }

  if (artStyle === 'claymation') {
    parts.push(`
      <radialGradient id="ks-clay-hi-${uid}" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stop-color="#FFF7EA" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#FFF7EA" stop-opacity="0"/>
      </radialGradient>
      <pattern id="ks-clay-grain-${uid}" width="52" height="52" patternUnits="userSpaceOnUse">
        <path d="M12 18 Q18 12 24 18 M10 21 Q18 13 26 21 M32 36 Q38 30 44 36" fill="none" stroke="#FFFFFF" stroke-width="0.65" opacity="0.09"/>
        <path d="M13 19 Q19 13 25 19 M33 37 Q39 31 45 37" fill="none" stroke="#1C120B" stroke-width="0.6" opacity="0.085"/>
        <circle cx="8" cy="10" r="0.8" fill="#1C120B" opacity="0.075"/>
        <circle cx="29" cy="14" r="0.7" fill="#FFFFFF" opacity="0.09"/>
      </pattern>
    `);
    if (!reducedMotion) {
      parts.push(`
        <filter id="ks-clay-sculpt-${uid}" x="-18%" y="-18%" width="140%" height="140%" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3.0" result="ab"/>
          <feSpecularLighting in="ab" surfaceScale="4.6" specularConstant="0.24" specularExponent="6.5" lighting-color="#FFF6E8" result="ml">
            <feDistantLight azimuth="225" elevation="52"/>
          </feSpecularLighting>
          <feComposite in="ml" in2="SourceAlpha" operator="in" result="mlc"/>
          <feOffset in="SourceAlpha" dx="-3.2" dy="-3.8" result="aoShift"/>
          <feGaussianBlur in="aoShift" stdDeviation="3.4" result="aoBlur"/>
          <feComposite in="SourceAlpha" in2="aoBlur" operator="out" result="aoRim"/>
          <feFlood flood-color="#1B100A" flood-opacity="0.30" result="aoTint"/>
          <feComposite in="aoTint" in2="aoRim" operator="in" result="aoShadow"/>
          <feMerge result="lit">
            <feMergeNode in="SourceGraphic"/>
            <feMergeNode in="aoShadow"/>
            <feMergeNode in="mlc"/>
          </feMerge>
          <feDropShadow in="lit" dx="2.6" dy="4.8" stdDeviation="2.9" flood-color="#0E0806" flood-opacity="0.34"/>
        </filter>
        <filter id="ks-clay-sm-${uid}" x="-20%" y="-20%" width="144%" height="144%">
          <feDropShadow dx="1.5" dy="2.4" stdDeviation="1.4" flood-color="#0E0806" flood-opacity="0.32"/>
        </filter>
      `);
    }
  }

  if (artStyle === 'pixel-art') {
    parts.push(`
      <pattern id="ks-px-dither-${uid}" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="4" height="4" fill="${isNoir ? '#E2E8F0' : '#FAF7F2'}" opacity="0.16"/>
        <rect x="4" y="4" width="4" height="4" fill="${isNoir ? '#E2E8F0' : '#FAF7F2'}" opacity="0.16"/>
      </pattern>
      <pattern id="ks-px-grid-${uid}" width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M5 0 H0 V5" fill="none" stroke="${PIXEL_INK}" stroke-width="0.6" opacity="0.18"/>
      </pattern>
    `);
    if (!reducedMotion) {
      parts.push(`
        <filter id="ks-px-ink-${uid}" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="2.6" result="dil"/>
          <feComponentTransfer in="dil" result="hard"><feFuncA type="discrete" tableValues="0 1"/></feComponentTransfer>
          <feFlood flood-color="${PIXEL_INK}" result="ink"/>
          <feComposite in="ink" in2="hard" operator="in" result="out"/>
          <feMerge><feMergeNode in="out"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      `);
    }
  }

  if (artStyle === 'sketchbook') {
    parts.push(`
      <pattern id="ks-sk-dots-${uid}" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="9" cy="9" r="1.1" fill="${isNoir ? '#9CA3AF' : SKETCHBOOK_PALETTE.dot}" opacity="0.62"/>
      </pattern>
      <pattern id="ks-sk-hatch-${uid}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
        <line x1="0" y1="0" x2="0" y2="7" stroke="${isNoir ? '#18181B' : SKETCHBOOK_PALETTE.ink}" stroke-width="1.2" opacity="0.34"/>
      </pattern>
      <pattern id="ks-sk-rule-${uid}" width="64" height="24" patternUnits="userSpaceOnUse">
        <line x1="0" y1="23.5" x2="64" y2="23.5" stroke="${isNoir ? '#CBD5E1' : SKETCHBOOK_PALETTE.ruleLine}" stroke-width="0.7" opacity="0.46"/>
      </pattern>
    `);
    if (!reducedMotion) {
      parts.push(`
        <filter id="ks-sk-ink-${uid}" x="-14%" y="-14%" width="128%" height="128%">
          <feTurbulence type="fractalNoise" baseFrequency="0.042" numOctaves="2" seed="13" result="pn"/>
          <feDisplacementMap in="SourceGraphic" in2="pn" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="wob"/>
          <feMorphology in="wob" operator="dilate" radius="1.55" result="exp"/>
          <feFlood flood-color="${isNoir ? '#18181B' : SKETCHBOOK_PALETTE.ink}" flood-opacity="0.94" result="ink"/>
          <feComposite in="ink" in2="exp" operator="in" result="cnt"/>
          <feOffset in="cnt" dx="1.0" dy="-0.75" result="ghost"/>
          <feComponentTransfer in="ghost" result="gf"><feFuncA type="linear" slope="0.28"/></feComponentTransfer>
          <feMerge><feMergeNode in="gf"/><feMergeNode in="cnt"/><feMergeNode in="wob"/></feMerge>
        </filter>
      `);
    }
  }

  return `<defs>${parts.join('')}</defs>`;
}

function renderBackdrop(uid, backdrop, artStyle, castStyle, reducedMotion, W, H, isPortrait) {
  const isNoir = castStyle === 'noir';
  const isRiso = artStyle === 'risograph';
  const isPaper = artStyle === 'paper-cutout';
  const isClay = artStyle === 'claymation';
  const isPixel = artStyle === 'pixel-art';
  const isSketch = artStyle === 'sketchbook';
  const bgY = isPortrait ? -60 : 0;
  const bgH = isPortrait ? 560 : H;

  const m = (col, noirCol) => (isNoir ? noirCol : col);
  const fMd = !reducedMotion && isPaper ? ` filter="url(#ks-paper-md-${uid})"` : (!reducedMotion && isClay ? ` filter="url(#ks-clay-sculpt-${uid})"` : '');
  const fSm = !reducedMotion && isPaper ? ` filter="url(#ks-paper-sm-${uid})"` : (!reducedMotion && isClay ? ` filter="url(#ks-clay-sm-${uid})"` : '');
  const stroke = isSketch
    ? ` stroke="${SKETCHBOOK_PALETTE.ink}" stroke-width="2.1"`
    : isPixel
      ? ` stroke="${PIXEL_INK}" stroke-width="2.5"`
      : isPaper
        ? ' stroke="rgba(255,250,240,0.48)" stroke-width="1.1"'
        : '';

  const sketchPaperBase = isSketch
    ? `<rect x="0" y="${bgY}" width="${W}" height="${bgH}" fill="${m(SKETCHBOOK_PALETTE.paper, '#ECECE8')}"/>
       <rect x="0" y="${bgY}" width="${W}" height="${bgH}" fill="url(#ks-sk-dots-${uid})"/>
       <rect x="0" y="${bgY}" width="${W}" height="${bgH}" fill="url(#ks-sk-rule-${uid})"/>
       <line x1="56" y1="${bgY}" x2="56" y2="${bgY + bgH}" stroke="${m(SKETCHBOOK_PALETTE.marginLine, '#A1A1AA')}" stroke-width="1.6" opacity="0.58"/>`
    : '';

  if (backdrop === 'classroom') {
    const wall = isSketch ? m(SKETCHBOOK_PALETTE.paper, '#ECECE8') : isRiso ? m(RISO_PALETTE.paper, '#DCDCD7') : m(isPixel ? '#253142' : '#2C3445', '#17181D');
    const board = isSketch ? m('#E9F0E6', '#DCDCD7') : isRiso ? m(RISO_PALETTE.tealDeep, '#181A22') : m('#1E4B3B', '#1F2026');
    const frame = isSketch ? m(SKETCHBOOK_PALETTE.paperShade, '#CCCCCC') : isRiso ? m(RISO_PALETTE.coral, '#52525B') : m('#C58B53', '#34363E');
    const windowCol = isSketch ? m(SKETCHBOOK_PALETTE.hlCyan, '#DFDFE4') : isRiso ? m(RISO_PALETTE.cobaltMid, '#3F3F46') : m('#60A5FA', '#52525B');
    const chalk = isSketch ? SKETCHBOOK_PALETTE.ink : isRiso ? RISO_PALETTE.paperLight : m('#FAF7F2', '#E4E4E7');

    return `
      <g class="ks-backdrop-layer">
        <rect x="0" y="${bgY}" width="${W}" height="${bgH}" fill="${wall}"/>
        ${sketchPaperBase}
        ${isPixel ? `<rect x="0" y="138" width="${W}" height="16" fill="url(#ks-px-dither-${uid})"/>` : ''}
        ${isSketch ? `<path d="M148 52 L310 48 L308 72 L146 76 Z" fill="${m(SKETCHBOOK_PALETTE.hlYellow, '#D4D4D8')}" opacity="0.46"/>` : ''}
        <g${fMd}>
          <rect x="128" y="34" width="356" height="164" rx="${isPixel ? 0 : 6}" fill="${frame}"${stroke}/>
          <rect x="138" y="44" width="336" height="144" rx="${isPixel ? 0 : 3}" fill="${board}"/>
          ${isRiso ? `<rect x="138" y="44" width="336" height="144" fill="url(#ks-riso-dots-${uid})" opacity="0.42"/>` : ''}
          <text x="156" y="68" fill="${chalk}" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="700" opacity="0.9">STUDY FLOW · 4 ACTS</text>
          <path d="M162 126 L206 94 L250 112 L306 78" fill="none" stroke="${isRiso ? RISO_PALETTE.marigold : isSketch ? SKETCHBOOK_PALETTE.ink : m('#7CE3B0', '#D4D4D8')}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="162" cy="126" r="4" fill="${chalk}"/><circle cx="206" cy="94" r="4" fill="${chalk}"/><circle cx="250" cy="112" r="4" fill="${chalk}"/><circle cx="306" cy="78" r="4.5" fill="${isRiso ? RISO_PALETTE.coral : m('#F5BE58', '#E4E4E7')}"/>
          <rect x="348" y="76" width="104" height="62" rx="${isPixel ? 0 : 5}" fill="none" stroke="${chalk}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.68"/>
          <path d="M362 96 h62 M362 110 h76 M362 124 h48" stroke="${chalk}" stroke-width="2" stroke-linecap="round" opacity="0.62"/>
          <rect x="144" y="186" width="324" height="8" rx="${isPixel ? 0 : 2}" fill="${frame}"/>
        </g>
        <g${fSm}>
          <rect x="514" y="30" width="96" height="162" rx="${isPixel ? 0 : 4}" fill="${windowCol}"${stroke}/>
          <path d="M514 62 H610 M514 94 H610 M514 126 H610 M562 30 V192" stroke="${frame}" stroke-width="4"/>
          <polygon points="514,44 610,44 550,240 432,240" fill="#FFF7DC" opacity="${isSketch || isNoir ? '0.06' : '0.11'}"/>
        </g>
        <g${fSm}>
          <circle cx="66" cy="74" r="24" fill="${isSketch ? '#FFFFFF' : isRiso ? RISO_PALETTE.paperLight : m('#E8F5EE', '#D4D4D8')}" stroke="${frame}" stroke-width="4"/>
          <path d="M66 74 V60 M66 74 L76 79" stroke="${SKETCHBOOK_PALETTE.ink}" stroke-width="2.4" stroke-linecap="round"/>
        </g>
      </g>
    `;
  }

  if (backdrop === 'forest') {
    const skyTop = isSketch ? m(SKETCHBOOK_PALETTE.paper, '#ECECE8') : isRiso ? m(RISO_PALETTE.tealDeep, '#14161F') : m(isPixel ? '#10292B' : '#0E2420', '#121317');
    const skyBot = isSketch ? m(SKETCHBOOK_PALETTE.paperShade, '#E1E1DC') : isRiso ? m(RISO_PALETTE.tealMid, '#252936') : m('#1A3D34', '#1E1F26');
    const treeFar = isSketch ? m('#E2ECDF', '#DCDCD7') : isRiso ? m(RISO_PALETTE.cobaltMid, '#272933') : m('#16403A', '#20222A');
    const treeMid = isSketch ? m('#D1E3CE', '#CDCDC8') : isRiso ? m(RISO_PALETTE.indigo, '#1E1E24') : m('#0C211F', '#16171D');
    const moon = isSketch ? m(SKETCHBOOK_PALETTE.hlYellow, '#D4D4D8') : isRiso ? m(RISO_PALETTE.marigold, '#D4D4D8') : m('#FDE68A', '#E4E4E7');
    const glow = isRiso ? m(RISO_PALETTE.coral, '#E4E4E7') : m('#F5BE58', '#D4D4D8');

    return `
      <g class="ks-backdrop-layer">
        <defs><linearGradient id="ks-for-sky-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${skyTop}"/><stop offset="100%" stop-color="${skyBot}"/></linearGradient></defs>
        <rect x="0" y="${bgY}" width="${W}" height="${bgH}" fill="${isPixel ? skyTop : `url(#ks-for-sky-${uid})`}"/>
        ${sketchPaperBase}
        ${isPixel ? `<rect x="0" y="128" width="${W}" height="16" fill="url(#ks-px-dither-${uid})"/><rect x="0" y="144" width="${W}" height="${H - 144}" fill="${skyBot}"/>` : ''}
        ${isSketch ? `<path d="M236 60 L404 54 L400 112 L232 118 Z" fill="${m(SKETCHBOOK_PALETTE.hlYellow, '#D4D4D8')}" opacity="0.38"/>` : ''}
        ${isRiso ? `<circle cx="323" cy="88" r="44" fill="${isNoir ? '#71717A' : RISO_PALETTE.marigold}" opacity="0.82"/>` : ''}
        <circle cx="320" cy="86" r="44" fill="${moon}" opacity="${isSketch ? '0.78' : '0.92'}"${stroke}/>
        ${!isSketch && !isPixel ? `<circle cx="320" cy="86" r="88" fill="${moon}" opacity="0.14"/>` : ''}
        <g${fSm}>
          <path d="M0 245 L58 128 L108 192 L162 108 L224 202 L274 146 L326 218 L384 134 L448 196 L504 102 L566 184 L616 122 L640 160 V${H} H0 Z" fill="${treeFar}"${stroke}/>
        </g>
        <g${fMd}>
          <polygon points="18,260 66,86 114,260" fill="${treeMid}"${stroke}/>
          <polygon points="84,265 134,126 184,265" fill="${treeMid}"${stroke}/>
          <polygon points="462,265 516,118 570,265" fill="${treeMid}"${stroke}/>
          <polygon points="540,260 592,82 644,260" fill="${treeMid}"${stroke}/>
          ${isRiso ? `<rect x="0" y="120" width="${W}" height="160" fill="url(#ks-riso-dots-${uid})" opacity="0.32"/>` : ''}
        </g>
        <path d="M40 38 Q320 92 600 38" fill="none" stroke="${isSketch ? SKETCHBOOK_PALETTE.ink : m('#6B4226', '#27272A')}" stroke-width="2" opacity="0.8"/>
        <circle cx="152" cy="59" r="6" fill="${glow}"/><circle cx="320" cy="65" r="7" fill="${glow}"/><circle cx="488" cy="59" r="6" fill="${glow}"/>
        <g fill="${glow}" opacity="${isSketch ? '0.68' : '0.88'}">
          <circle cx="204" cy="118" r="2.6"/><circle cx="254" cy="144" r="2"/><circle cx="394" cy="112" r="2.8"/><circle cx="436" cy="148" r="2.2"/><circle cx="118" cy="156" r="2"/>
        </g>
      </g>
    `;
  }

  if (backdrop === 'observatory') {
    const skyTop = isSketch ? m(SKETCHBOOK_PALETTE.paper, '#ECECE8') : isRiso ? m(RISO_PALETTE.cobaltDeep, '#14161F') : m('#0E1533', '#0F1014');
    const skyBot = isSketch ? m(SKETCHBOOK_PALETTE.paperShade, '#DFDFDA') : isRiso ? m(RISO_PALETTE.cobaltSoft, '#252936') : m('#172454', '#1C1D24');
    const rib = isSketch ? SKETCHBOOK_PALETTE.ink : isRiso ? RISO_PALETTE.paperLight : m('#D9A043', '#52525B');
    const starCol = isSketch ? SKETCHBOOK_PALETTE.ink : isRiso ? RISO_PALETTE.paperLight : m('#FEF3C7', '#F4F4F5');
    const planet = isSketch ? m(SKETCHBOOK_PALETTE.hlCyan, '#D4D4D8') : isRiso ? m(RISO_PALETTE.coral, '#A1A1AA') : m('#F59E0B', '#A1A1AA');

    return `
      <g class="ks-backdrop-layer">
        <defs><linearGradient id="ks-obs-sky-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${skyTop}"/><stop offset="100%" stop-color="${skyBot}"/></linearGradient></defs>
        <rect x="0" y="${bgY}" width="${W}" height="${bgH}" fill="${isPixel ? skyTop : `url(#ks-obs-sky-${uid})`}"/>
        ${sketchPaperBase}
        ${isPixel ? `<rect x="0" y="136" width="${W}" height="16" fill="url(#ks-px-dither-${uid})"/><rect x="0" y="152" width="${W}" height="${H - 152}" fill="${skyBot}"/>` : ''}
        ${isSketch ? `<path d="M220 52 L390 46 L386 106 L216 112 Z" fill="${m(SKETCHBOOK_PALETTE.hlCyan, '#D4D4D8')}" opacity="0.34"/>` : ''}
        <g fill="none" stroke="${rib}" stroke-width="${isPixel ? 4 : 3.2}" opacity="${isSketch ? '0.68' : '0.84'}">
          <path d="M52 252 A270 220 0 0 1 588 252"/>
          <path d="M148 252 Q216 92 320 34 Q424 92 492 252"/>
          <path d="M98 158 H542"/>
        </g>
        <g${fSm}>
          <circle cx="446" cy="90" r="24" fill="${planet}" opacity="${isSketch ? '0.78' : '0.90'}"${stroke}/>
          <ellipse cx="446" cy="91" rx="42" ry="9" fill="none" stroke="${isRiso ? RISO_PALETTE.marigold : isSketch ? SKETCHBOOK_PALETTE.ink : m('#FDE68A', '#D4D4D8')}" stroke-width="2.4" transform="rotate(-14 446 91)"/>
          <path d="M188 92 L226 68 L272 86 L312 58 L346 84" fill="none" stroke="${starCol}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.72"/>
          <g fill="${starCol}">
            <circle cx="188" cy="92" r="3"/><circle cx="226" cy="68" r="3.4"/><circle cx="272" cy="86" r="2.6"/><circle cx="312" cy="58" r="3.6"/><circle cx="346" cy="84" r="2.8"/>
            <circle cx="144" cy="62" r="1.8"/><circle cx="520" cy="64" r="2.2"/><circle cx="386" cy="52" r="1.8"/>
          </g>
        </g>
        <g${fMd}>
          <path d="M74 236 L102 174 L126 236" fill="none" stroke="${rib}" stroke-width="4.5" stroke-linecap="round"/>
          <rect x="64" y="138" width="96" height="22" rx="${isPixel ? 0 : 6}" fill="${isSketch ? m(SKETCHBOOK_PALETTE.hlYellow, '#D4D4D8') : isRiso ? m(RISO_PALETTE.marigold, '#52525B') : m('#D9A043', '#52525B')}" transform="rotate(-24 102 152)"${stroke}/>
        </g>
      </g>
    `;
  }

  // Classic Studio (default)
  const wallTop = isSketch ? m(SKETCHBOOK_PALETTE.paper, '#ECECE8') : isRiso ? m(RISO_PALETTE.cobaltMid, '#252836') : m(isPixel ? '#1E183B' : isPaper ? '#262036' : isClay ? '#2D2332' : '#1A142C', '#131418');
  const wallBot = isSketch ? m(SKETCHBOOK_PALETTE.paperShade, '#E1E1DC') : isRiso ? m(RISO_PALETTE.indigo, '#18181B') : m(isPixel ? '#2A2246' : '#251E46', '#1C1D24');
  const archCol = isSketch ? m('#EFE7D7', '#DCDCD7') : isRiso ? m(RISO_PALETTE.cobaltDeep, '#22242F') : m('#2A1F44', '#22232B');
  const slatCol = isSketch ? m('#E2D8C4', '#D4D4CE') : isRiso ? m(RISO_PALETTE.indigo, '#121318') : m('#2C2246', '#26272F');
  const neonBox = isSketch ? SKETCHBOOK_PALETTE.paper : isRiso ? RISO_PALETTE.indigo : m('#1C1744', '#111114');
  const neonText = isSketch ? SKETCHBOOK_PALETTE.ink : isRiso ? m(RISO_PALETTE.coral, '#EF4444') : m('#FF6B57', '#EF4444');
  const neonRim = isSketch ? SKETCHBOOK_PALETTE.ink : isRiso ? RISO_PALETTE.paperLight : m('#38E8FF', '#D4D4D8');

  return `
    <g class="ks-backdrop-layer">
      <defs><linearGradient id="ks-stu-wall-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${wallTop}"/><stop offset="100%" stop-color="${wallBot}"/></linearGradient></defs>
      <rect x="0" y="${bgY}" width="${W}" height="${bgH}" fill="${isPixel ? wallTop : `url(#ks-stu-wall-${uid})`}"/>
      ${sketchPaperBase}
      ${isPixel ? `<rect x="0" y="132" width="${W}" height="16" fill="url(#ks-px-dither-${uid})"/><rect x="0" y="148" width="${W}" height="${H - 148}" fill="${wallBot}"/>` : ''}
      ${isSketch ? `<path d="M250 42 L392 38 L388 78 L246 82 Z" fill="${m(SKETCHBOOK_PALETTE.hlYellow, '#D4D4D8')}" opacity="0.44"/>` : ''}
      <g fill="${slatCol}" opacity="0.92"${stroke}>
        <rect x="14" y="18" width="12" height="228" rx="${isPixel ? 0 : 2}"/>
        <rect x="34" y="18" width="12" height="228" rx="${isPixel ? 0 : 2}"/>
        <rect x="54" y="18" width="12" height="228" rx="${isPixel ? 0 : 2}"/>
        <rect x="574" y="18" width="12" height="228" rx="${isPixel ? 0 : 2}"/>
        <rect x="594" y="18" width="12" height="228" rx="${isPixel ? 0 : 2}"/>
        <rect x="614" y="18" width="12" height="228" rx="${isPixel ? 0 : 2}"/>
      </g>
      <g${fMd}>
        <path d="M138 256 V118 A182 88 0 0 1 502 118 V256 Z" fill="${archCol}"${stroke}/>
        ${isRiso ? `<path d="M138 256 V118 A182 88 0 0 1 502 118 V256 Z" fill="url(#ks-riso-dots-${uid})" opacity="0.38"/>` : ''}
        ${isSketch ? `<path d="M138 256 V118 A182 88 0 0 1 502 118 V256 Z" fill="url(#ks-sk-hatch-${uid})" opacity="0.30"/>` : ''}
      </g>
      <g${!reducedMotion && artStyle === 'editorial-vector' ? ` filter="url(#ks-ed-glow-${uid})"` : fSm}>
        ${isRiso ? `<rect x="259" y="44" width="128" height="36" rx="9" fill="${isNoir ? '#52525B' : RISO_PALETTE.coral}" opacity="0.62"/>` : ''}
        <rect x="256" y="42" width="128" height="36" rx="${isPixel ? 0 : 9}" fill="${neonBox}" stroke="${neonRim}" stroke-width="2.2"/>
        <circle cx="277" cy="60" r="4.5" fill="${neonText}"/>
        <text x="328" y="65" text-anchor="middle" fill="${neonText}" font-family="IBM Plex Mono, monospace" font-size="14" font-weight="700" letter-spacing="2.2">ON AIR</text>
      </g>
      <g${fSm}>
        <rect x="86" y="138" width="84" height="9" rx="${isPixel ? 0 : 3}" fill="${isSketch ? '#DDD2BE' : isRiso ? RISO_PALETTE.indigo : '#6C3748'}"${stroke}/>
        <rect x="108" y="114" width="22" height="24" rx="${isPixel ? 0 : 4}" fill="${isRiso ? RISO_PALETTE.coral : isSketch ? m(SKETCHBOOK_PALETTE.hlCoral, '#D4D4D8') : m('#C45D44', '#52525B')}"${stroke}/>
        <path d="M119 114 C104 96 96 104 108 114 M119 114 C122 90 136 94 126 114 M119 114 C134 102 142 110 128 114" fill="${isRiso ? m(RISO_PALETTE.marigold, '#A1A1AA') : isSketch ? m(SKETCHBOOK_PALETTE.hlCyan, '#D4D4D8') : m('#38B287', '#52525B')}"${stroke}/>
        <rect x="476" y="96" width="76" height="54" rx="${isPixel ? 0 : 6}" fill="${isSketch ? '#DDD2BE' : isRiso ? RISO_PALETTE.indigo : '#4B2230'}" opacity="0.82"${stroke}/>
        <path d="M490 124 h10 v-12 h10 v22 h10 v-28 h10 v18 h10" fill="none" stroke="${neonRim}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>
  `;
}

function renderHost({ uid, hostKey, displayName, cx, baseY, scale, castStyle, artStyle, isSpeaking, reducedMotion }) {
  const isNoir = castStyle === 'noir';
  const isRiso = artStyle === 'risograph';
  const isPaper = artStyle === 'paper-cutout';
  const isClay = artStyle === 'claymation';
  const isPixel = artStyle === 'pixel-art';
  const isSketch = artStyle === 'sketchbook';

  const hostMeta = HOST_LINES[hostKey] || HOST_LINES.maya;
  const noirPin = hostMeta.color;

  const skin = isSketch ? '#FFFFFF'
    : isNoir ? '#D4D4D8'
    : isRiso ? RISO_PALETTE.paperLight
    : (hostKey === 'maya' ? '#F3CCB0' : hostKey === 'leo' ? '#E8B892' : '#D9A882');

  const hair = isSketch ? SKETCHBOOK_PALETTE.ink
    : isNoir ? '#18181B'
    : isRiso ? RISO_PALETTE.indigo
    : (hostKey === 'maya' ? '#251D30' : hostKey === 'leo' ? '#33221A' : '#1E242B');

  const outfit = isSketch
    ? (hostKey === 'maya' ? SKETCHBOOK_PALETTE.hlCyan : hostKey === 'leo' ? SKETCHBOOK_PALETTE.hlYellow : SKETCHBOOK_PALETTE.hlCoral)
    : isNoir ? '#27272A'
    : isRiso ? (hostKey === 'maya' ? RISO_PALETTE.cobaltMid : hostKey === 'leo' ? RISO_PALETTE.coral : RISO_PALETTE.tealMid)
    : (hostKey === 'maya' ? '#2D68D0' : hostKey === 'leo' ? '#E8831C' : '#178362');

  const accent = isSketch
    ? (hostKey === 'maya' ? SKETCHBOOK_PALETTE.hlCoral : hostKey === 'leo' ? SKETCHBOOK_PALETTE.hlYellow : SKETCHBOOK_PALETTE.hlCyan)
    : isNoir ? noirPin
    : isRiso ? (hostKey === 'leo' ? RISO_PALETTE.marigold : RISO_PALETTE.coral)
    : (hostKey === 'maya' ? '#5E98F7' : hostKey === 'leo' ? '#FBB24C' : '#3FD09E');

  const strokeAttr = isSketch
    ? ` stroke="${SKETCHBOOK_PALETTE.ink}" stroke-width="2.4" stroke-linejoin="round"`
    : isPixel
      ? ` stroke="${PIXEL_INK}" stroke-width="2.6"`
      : isPaper
        ? ' stroke="rgba(255,250,240,0.68)" stroke-width="1.35"'
        : '';

  const filterAttr = !reducedMotion
    ? (isPaper ? ` filter="url(#ks-paper-lg-${uid})"`
      : isClay ? ` filter="url(#ks-clay-sculpt-${uid})"`
      : isPixel ? ` filter="url(#ks-px-ink-${uid})"`
      : isSketch ? ` filter="url(#ks-sk-ink-${uid})"`
      : artStyle === 'editorial-vector' ? ` filter="url(#ks-ed-shadow-${uid})"` : '')
    : '';

  const r = (n) => (isPixel ? 0 : n);

  let castBack = '';
  let headMarkup = '';
  let faceMarkup = '';
  let outfitDetail = '';

  if (castStyle === 'robot') {
    const bodyCol = isSketch ? '#FFFFFF' : isNoir ? '#3F3F46' : isRiso ? RISO_PALETTE.paper : '#E2E8F0';
    const visorCol = isSketch ? SKETCHBOOK_PALETTE.ink : '#0B1324';
    const ledCol = isSketch ? SKETCHBOOK_PALETTE.hlCyan : isNoir ? noirPin : (isRiso ? RISO_PALETTE.coral : '#38E8FF');
    headMarkup = `
      <line x1="0" y1="-112" x2="0" y2="-130" stroke="${hair}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="0" cy="-133" r="6" fill="${ledCol}"${strokeAttr}/>
      <rect x="-36" y="-114" width="72" height="58" rx="${r(16)}" fill="${bodyCol}"${strokeAttr}/>
      <rect x="-43" y="-96" width="9" height="22" rx="${r(4)}" fill="${outfit}"${strokeAttr}/>
      <rect x="34" y="-96" width="9" height="22" rx="${r(4)}" fill="${outfit}"${strokeAttr}/>
    `;
    faceMarkup = `
      <rect x="-27" y="-102" width="54" height="34" rx="${r(10)}" fill="${visorCol}"/>
      <rect x="-17" y="-92" width="10" height="${isSpeaking ? 11 : 8}" rx="${r(4)}" fill="${ledCol}"/>
      <rect x="7" y="-92" width="10" height="${isSpeaking ? 11 : 8}" rx="${r(4)}" fill="${ledCol}"/>
      ${isSpeaking
        ? `<path d="M-12 -75 Q-6 -80 0 -75 Q6 -70 12 -75" fill="none" stroke="${ledCol}" stroke-width="2.6" stroke-linecap="round"/>`
        : `<line x1="-10" y1="-75" x2="10" y2="-75" stroke="${ledCol}" stroke-width="2.4" stroke-linecap="round"/>`}
    `;
    outfitDetail = `
      <rect x="-14" y="-44" width="28" height="16" rx="${r(4)}" fill="${visorCol}"/>
      <circle cx="-6" cy="-36" r="3" fill="${ledCol}"/><circle cx="6" cy="-36" r="3" fill="${accent}"/>
    `;
  } else if (castStyle === 'pets') {
    const furCol = isSketch ? '#FFFFFF'
      : isNoir ? '#D4D4D8'
      : isRiso ? RISO_PALETTE.paperLight
      : (hostKey === 'maya' ? '#F5B971' : hostKey === 'leo' ? '#F28B30' : '#F6EFE5');
    const earInner = isSketch ? SKETCHBOOK_PALETTE.hlCoral : isNoir ? '#52525B' : (isRiso ? RISO_PALETTE.coral : '#F9A8B8');
    if (hostKey === 'maya') {
      castBack = `
        <ellipse cx="-34" cy="-76" rx="13" ry="26" fill="${isNoir ? '#3F3F46' : isRiso ? RISO_PALETTE.cobaltDeep : '#B45309'}" transform="rotate(14 -34 -76)"${strokeAttr}/>
        <ellipse cx="34" cy="-76" rx="13" ry="26" fill="${isNoir ? '#3F3F46' : isRiso ? RISO_PALETTE.cobaltDeep : '#B45309'}" transform="rotate(-14 34 -76)"${strokeAttr}/>
      `;
    } else if (hostKey === 'leo') {
      castBack = `
        <polygon points="-32,-102 -24,-134 -6,-110" fill="${furCol}"${strokeAttr}/>
        <polygon points="32,-102 24,-134 6,-110" fill="${furCol}"${strokeAttr}/>
        <polygon points="-27,-105 -22,-125 -12,-110" fill="${earInner}"/>
        <polygon points="27,-105 22,-125 12,-110" fill="${earInner}"/>
      `;
    } else {
      castBack = `
        <ellipse cx="-16" cy="-126" rx="10" ry="28" fill="${furCol}" transform="rotate(-8 -16 -126)"${strokeAttr}/>
        <ellipse cx="16" cy="-126" rx="10" ry="28" fill="${furCol}" transform="rotate(8 16 -126)"${strokeAttr}/>
        <ellipse cx="-16" cy="-126" rx="5" ry="18" fill="${earInner}" transform="rotate(-8 -16 -126)"/>
        <ellipse cx="16" cy="-126" rx="5" ry="18" fill="${earInner}" transform="rotate(8 16 -126)"/>
      `;
    }
    headMarkup = `<ellipse cx="0" cy="-84" rx="33" ry="30" fill="${furCol}"${strokeAttr}/>`;
    faceMarkup = `
      <ellipse cx="0" cy="-72" rx="14" ry="10" fill="#FFF8EE" opacity="0.86"/>
      <circle cx="-12" cy="-88" r="4.2" fill="#18181B"/><circle cx="12" cy="-88" r="4.2" fill="#18181B"/>
      <circle cx="-10.5" cy="-89.5" r="1.4" fill="#FFF"/><circle cx="13.5" cy="-89.5" r="1.4" fill="#FFF"/>
      <ellipse cx="0" cy="-77" rx="4.5" ry="3.2" fill="#231F2B"/>
      ${isSpeaking
        ? `<ellipse cx="0" cy="-68" rx="6" ry="5" fill="#7F1D1D"/>`
        : `<path d="M-6 -70 Q0 -65 6 -70" fill="none" stroke="#231F2B" stroke-width="2" stroke-linecap="round"/>`}
    `;
    outfitDetail = `<path d="M-26 -46 Q0 -38 26 -46" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`;
  } else {
    const hairShape = hostKey === 'maya'
      ? `<path d="M-35 -82 C-37 -122 37 -122 35 -82 C36 -66 28 -58 24 -64 V-92 Q0 -106 -24 -92 V-64 C-28 -58 -36 -66 -35 -82 Z" fill="${hair}"${strokeAttr}/>
         <rect x="14" y="-106" width="12" height="5" rx="2.5" fill="${accent}" transform="rotate(14 20 -103)"/>`
      : hostKey === 'leo'
        ? `<path d="M-33 -86 C-34 -116 -10 -126 2 -120 L10 -132 L18 -118 L32 -122 C36 -106 34 -94 31 -86 C20 -98 -18 -100 -33 -86 Z" fill="${hair}"${strokeAttr}/>`
        : `<path d="M-32 -86 C-34 -118 -4 -126 16 -122 C30 -118 35 -104 32 -86 C18 -100 -8 -104 -32 -86 Z" fill="${hair}"${strokeAttr}/>`;

    headMarkup = `
      <circle cx="-31" cy="-82" r="6.5" fill="${skin}"${strokeAttr}/>
      <circle cx="31" cy="-82" r="6.5" fill="${skin}"${strokeAttr}/>
      <rect x="-30" y="-114" width="60" height="60" rx="${r(28)}" fill="${skin}"${strokeAttr}/>
      ${hairShape}
    `;

    let accessory = '';
    if (castStyle === 'scholar') {
      accessory = hostKey === 'maya'
        ? `<g fill="none" stroke="${isSketch ? SKETCHBOOK_PALETTE.ink : '#F5C35C'}" stroke-width="2.2"><circle cx="-12" cy="-83" r="9"/><circle cx="12" cy="-83" r="9"/><line x1="-3" y1="-83" x2="3" y2="-83"/></g>`
        : `<g fill="none" stroke="${SKETCHBOOK_PALETTE.ink}" stroke-width="2.2"><rect x="-21" y="-90" width="17" height="13" rx="3"/><rect x="4" y="-90" width="17" height="13" rx="3"/><line x1="-4" y1="-84" x2="4" y2="-84"/></g>`;
      outfitDetail = `<polygon points="-10,-52 0,-36 10,-52" fill="#FAF3E3"/><polygon points="-3,-46 3,-46 5,-20 -5,-20" fill="${hostKey === 'maya' ? '#8A243B' : accent}"/>`;
    } else if (castStyle === 'noir') {
      accessory = `
        <path d="M-44 -106 Q0 -114 44 -106 L34 -102 Q0 -108 -34 -102 Z" fill="#0F1015"${strokeAttr}/>
        <path d="M-28 -106 L-20 -128 Q0 -132 20 -128 L28 -106 Z" fill="#1F2028"${strokeAttr}/>
        <path d="M-26 -110 H26" stroke="${noirPin}" stroke-width="3.5"/>
        <path d="M0 -114 A30 30 0 0 1 30 -84 V-80 A30 30 0 0 1 0 -54 Z" fill="#09090B" opacity="0.34"/>
      `;
      outfitDetail = `<polygon points="-16,-52 0,-28 16,-52" fill="#525563"/><circle cx="14" cy="-34" r="4.5" fill="${noirPin}"/>`;
    } else if (castStyle === 'astro') {
      accessory = `
        <circle cx="0" cy="-86" r="42" fill="rgba(147,217,255,0.16)" stroke="${isSketch ? SKETCHBOOK_PALETTE.ink : '#E2E8F0'}" stroke-width="3.2"/>
        <path d="M-24 -112 A30 30 0 0 1 16 -114" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity="0.78"/>
        <rect x="-28" y="-52" width="56" height="9" rx="${r(4)}" fill="#94A3B8"${strokeAttr}/>
      `;
      outfitDetail = `<circle cx="14" cy="-30" r="6" fill="${accent}" stroke="#FFF" stroke-width="1.5"/>`;
    } else {
      accessory = `
        <path d="M-35 -84 A35 36 0 0 1 35 -84" fill="none" stroke="${isSketch ? SKETCHBOOK_PALETTE.ink : '#334155'}" stroke-width="4.5"/>
        <rect x="-39" y="-94" width="9" height="22" rx="${r(4)}" fill="${accent}"${strokeAttr}/>
        <rect x="30" y="-94" width="9" height="22" rx="${r(4)}" fill="${accent}"${strokeAttr}/>
      `;
      outfitDetail = `<path d="M-12 -52 L0 -40 L12 -52" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.8"/>`;
    }

    faceMarkup = `
      <ellipse cx="-18" cy="-73" rx="6" ry="3.2" fill="#F472B6" opacity="${isNoir || isSketch ? '0.16' : '0.32'}"/>
      <ellipse cx="18" cy="-73" rx="6" ry="3.2" fill="#F472B6" opacity="${isNoir || isSketch ? '0.16' : '0.32'}"/>
      <circle cx="-12" cy="-83" r="4" fill="#18181B"/><circle cx="12" cy="-83" r="4" fill="#18181B"/>
      <circle cx="-10.6" cy="-84.6" r="1.4" fill="#FFFFFF"/><circle cx="13.4" cy="-84.6" r="1.4" fill="#FFFFFF"/>
      <path d="M-18 -92 Q-12 -96 -6 -92 M6 -92 Q12 -96 18 -92" fill="none" stroke="${hair}" stroke-width="2.2" stroke-linecap="round"/>
      ${isSpeaking
        ? `<ellipse cx="0" cy="-67" rx="7.5" ry="5.8" fill="#7F1D1D"/><path d="M-4 -64 Q0 -61 4 -64" fill="#FCA5A5"/>`
        : `<path d="M-8 -68 Q0 -62 8 -68" fill="none" stroke="#231F2B" stroke-width="2.4" stroke-linecap="round"/>`}
      ${accessory}
    `;
  }

  const bodyFill = castStyle === 'astro' && !isSketch && !isNoir ? '#F1F5F9' : (castStyle === 'scholar' && !isSketch && !isNoir ? '#1E3A6E' : outfit);
  const chairCol = isSketch ? '#E7DEC9' : isNoir ? '#18181B' : isRiso ? RISO_PALETTE.indigo : '#1B1932';
  const speakBob = isSpeaking && !reducedMotion ? ' class="ks-host-speaking"' : '';

  return `
    <g class="ks-host-actor" data-kuro-stage-host="${hostKey}" role="button" tabindex="0"
       aria-label="${esc(displayName)} (${esc(hostMeta.role)})${isSpeaking ? ', currently speaking' : ', click to spotlight'}"
       transform="translate(${cx} ${baseY}) scale(${scale})">
      ${isSpeaking ? `<ellipse cx="0" cy="-76" rx="64" ry="82" fill="url(#ks-speak-${uid})" pointer-events="none"/>` : ''}
      <g${speakBob}${filterAttr}>
        <rect x="-46" y="-92" width="92" height="88" rx="${r(18)}" fill="${chairCol}" opacity="0.82"${strokeAttr}/>
        ${castBack}
        <path d="M-46 0 L-40 -42 C-36 -54 -18 -56 0 -56 C18 -56 36 -54 40 -42 L46 0 Z" fill="${bodyFill}"${strokeAttr}/>
        ${isRiso ? `<path d="M-46 0 L-40 -42 C-36 -54 -18 -56 0 -56 C18 -56 36 -54 40 -42 L46 0 Z" fill="url(#ks-riso-dots-coral-${uid})" opacity="0.30"/>` : ''}
        ${isClay ? `<path d="M-46 0 L-40 -42 C-36 -54 -18 -56 0 -56 C18 -56 36 -54 40 -42 L46 0 Z" fill="url(#ks-clay-hi-${uid})"/>` : ''}
        <rect x="-8" y="-62" width="16" height="14" rx="${r(6)}" fill="${castStyle === 'robot' ? '#64748B' : skin}"/>
        ${outfitDetail}
        ${headMarkup}
        ${isClay ? `<ellipse cx="-8" cy="-94" rx="22" ry="18" fill="url(#ks-clay-hi-${uid})" pointer-events="none"/>` : ''}
        ${faceMarkup}
      </g>
    </g>
  `;
}

function renderHostNameplate({ hostKey, displayName, cx, baseY, castStyle, artStyle, isSpeaking, isPortrait }) {
  const isNoir = castStyle === 'noir';
  const isPixel = artStyle === 'pixel-art';
  const isSketch = artStyle === 'sketchbook';
  const hostMeta = HOST_LINES[hostKey] || HOST_LINES.maya;
  const noirPin = hostMeta.color;
  const r = (n) => (isPixel ? 0 : n);
  const pillWidth = Math.max(66, Math.min(126, 22 + displayName.length * 6.5));
  const y = isPortrait ? 304 : baseY + 32;
  return `
    <g transform="translate(${cx} ${y})" pointer-events="none">
      <rect x="${(-pillWidth / 2).toFixed(1)}" y="-11" width="${pillWidth.toFixed(1)}" height="21" rx="${r(10.5)}" fill="${isSpeaking ? (isNoir ? noirPin : hostMeta.color) : (isSketch ? '#FFFFFF' : '#111622')}" stroke="${isSpeaking ? '#FFFFFF' : (isSketch ? SKETCHBOOK_PALETTE.ink : 'rgba(255,255,255,0.22)')}" stroke-width="1.4"/>
      <text x="0" y="3.5" text-anchor="middle" fill="${isSpeaking ? '#FFFFFF' : (isSketch ? SKETCHBOOK_PALETTE.ink : '#E2E8F0')}" font-family="IBM Plex Sans, sans-serif" font-size="10.5" font-weight="700">${esc(displayName)}${isSpeaking ? ' ●' : ''}</text>
    </g>
  `;
}

// Mirrors src/components/kuro/studio/studio-desk-overlay.tsx props
function renderDeskOverlay({ artStyle, castStyle, hostCount, activeSpeaker, isPortrait }) {
  const isNoir = castStyle === 'noir';
  const isRiso = artStyle === 'risograph';
  const isClay = artStyle === 'claymation';
  const isPixel = artStyle === 'pixel-art';
  const isSketch = artStyle === 'sketchbook';

  const deskTop = isRiso ? (isNoir ? '#363842' : RISO_PALETTE.coral)
    : isSketch ? (isNoir ? '#E4E4DF' : '#F3ECDC')
    : isNoir ? '#32323B' : isClay ? '#C86B46' : '#B8603F';
  const deskHi = isRiso ? (isNoir ? '#A1A1AA' : RISO_PALETTE.marigold)
    : isSketch ? '#FAF6EC' : isNoir ? '#52525E' : '#DF845A';
  const deskFront = isRiso ? (isNoir ? '#141418' : RISO_PALETTE.cobaltDeep)
    : isSketch ? (isNoir ? '#CFCFC8' : '#E5DCC9')
    : isNoir ? '#141418' : isClay ? '#572838' : '#4B2230';
  const mugFill = isRiso ? (isNoir ? '#52525B' : RISO_PALETTE.marigold)
    : isSketch ? (isNoir ? '#ECECE8' : '#FAF6EC')
    : isNoir ? '#3F3F48' : isClay ? '#B45063' : '#9C4656';
  const laptopFill = isRiso ? (isNoir ? '#27272F' : RISO_PALETTE.cobaltMid)
    : isSketch ? '#EAE1CE' : isNoir ? '#27272F' : '#3A3768';
  const micBody = isSketch ? SKETCHBOOK_PALETTE.ink : isRiso ? RISO_PALETTE.indigo : '#232145';
  const micSleeve = isSketch ? '#E5DCC9' : isRiso ? RISO_PALETTE.cobaltMid : isNoir ? '#52525E' : '#4E4D88';
  const ledOn = isSketch ? SKETCHBOOK_PALETTE.ink : isRiso ? RISO_PALETTE.coral : isNoir ? '#EF4444' : '#FF7849';
  const stroke = isSketch ? ` stroke="${SKETCHBOOK_PALETTE.ink}" stroke-width="2.2"` : isPixel ? ` stroke="${PIXEL_INK}" stroke-width="2.6"` : '';
  const r = (n) => (isPixel ? 0 : n);

  const leftActive = activeSpeaker === 'maya';
  const rightActive = activeSpeaker === 'leo';

  return `
    <g class="ks-desk-overlay" pointer-events="none">
      <!-- Angled broadcast boom mics (shifted neatly below chins) -->
      ${isPortrait ? '' : `
      <path d="M36 270 L74 246 L104 256" fill="none" stroke="${micBody}" stroke-width="${isClay ? 6.5 : 5}" stroke-linecap="${isPixel ? 'square' : 'round'}" stroke-linejoin="round"/>
      <g transform="translate(108 258) rotate(-20)">
        <rect x="-13" y="-8" width="26" height="16" rx="${r(7)}" fill="${micBody}"${stroke}/>
        <rect x="-9" y="-5" width="12" height="10" rx="${r(4)}" fill="${micSleeve}"/>
        <rect x="4" y="-5" width="3.5" height="10" rx="${r(2)}" fill="${leftActive ? ledOn : '#64629C'}"/>
      </g>
      <path d="M604 270 L566 246 L536 256" fill="none" stroke="${micBody}" stroke-width="${isClay ? 6.5 : 5}" stroke-linecap="${isPixel ? 'square' : 'round'}" stroke-linejoin="round"/>
      <g transform="translate(532 258) rotate(20)">
        <rect x="-13" y="-8" width="26" height="16" rx="${r(7)}" fill="${micBody}"${stroke}/>
        <rect x="-3" y="-5" width="12" height="10" rx="${r(4)}" fill="${micSleeve}"/>
        <rect x="-7.5" y="-5" width="3.5" height="10" rx="${r(2)}" fill="${rightActive ? ledOn : '#64629C'}"/>
      </g>`}
      <!-- Ceramic coffee mugs -->
      <g transform="translate(${isPortrait ? 186 : 62} 244)">
        <path d="M0 7 C-8 7 -8 18 0 18" fill="none" stroke="${isSketch || isPixel ? SKETCHBOOK_PALETTE.ink : mugFill}" stroke-width="3.2"/>
        <rect x="0" y="0" width="20" height="23" rx="${r(4)}" fill="${mugFill}"${stroke}/>
        <rect x="13" y="4" width="3.5" height="14" rx="${r(1.5)}" fill="#FAF7F2" opacity="0.5"/>
      </g>
      ${hostCount === 2 && !isPortrait ? `
        <g transform="translate(292 238)">
          <rect x="0" y="0" width="56" height="30" rx="${r(4)}" fill="${laptopFill}"${stroke}/>
          <circle cx="28" cy="15" r="4" fill="${isRiso ? RISO_PALETTE.marigold : isSketch ? SKETCHBOOK_PALETTE.ink : '#7DD3FC'}" opacity="0.72"/>
        </g>
      ` : ''}
      <!-- Desk surface & apron -->
      <rect x="0" y="266" width="640" height="16" fill="${deskTop}"${stroke}/>
      <rect x="0" y="266" width="640" height="4" fill="${deskHi}" opacity="0.75"/>
      <rect x="0" y="282" width="640" height="${isPortrait ? 230 : 80}" fill="${deskFront}"${stroke}/>
    </g>
  `;
}

export function getKuroSwatchMarkup(kind, value) {
  uidSeq += 1;
  const u = `sw${uidSeq}`;
  if (kind === 'cast') {
    if (value === 'scholar') return `<svg viewBox="0 0 140 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="140" height="76" fill="#1D3A34"/><rect x="6" y="6" width="128" height="64" rx="4" fill="#20473C" stroke="#C48B54" stroke-width="2.5" opacity=".85"/><path d="M68 76 C70 54 84 48 100 48 C116 48 130 54 132 76 Z" fill="#1E3A6E"/><polygon points="94,48 100,64 106,48" fill="#FAF3E3"/><polygon points="98,53 102,53 101,66 99,66" fill="#8A243B"/><circle cx="100" cy="30" r="15" fill="#F4C5A3"/><polygon points="100,8 122,15 100,21 78,15" fill="#1E2538"/><circle cx="93.5" cy="31" r="5.5" fill="#FFFFFF" fill-opacity=".2" stroke="#F5C35C" stroke-width="2"/><circle cx="106.5" cy="31" r="5.5" fill="#FFFFFF" fill-opacity=".2" stroke="#F5C35C" stroke-width="2"/></svg>`;
    if (value === 'noir') return `<svg viewBox="0 0 140 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="140" height="76" fill="#181A20"/><g fill="#E4E4E7" opacity=".2"><polygon points="0,12 140,-10 140,2 0,24"/><polygon points="0,30 140,8 140,20 0,42"/></g><path d="M66 76 C70 54 84 48 98 48 C112 48 126 54 130 76 Z" fill="#272932"/><polygon points="84,48 98,64 112,48" fill="#525563"/><circle cx="98" cy="34" r="13.5" fill="#D4D4D8"/><g transform="rotate(-7 98 22)"><path d="M81 24 L86 10 Q98 14 110 10 L115 24 Z" fill="#0F1015"/><rect x="83" y="20" width="30" height="3.5" fill="#EF4444"/><ellipse cx="98" cy="25" rx="23" ry="4.5" fill="#0F1015"/></g></svg>`;
    if (value === 'pets') return `<svg viewBox="0 0 140 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="140" height="76" fill="#231D30"/><circle cx="96" cy="34" r="38" fill="#F59E0B" opacity=".2"/><g transform="translate(52 28)"><ellipse cx="-11" cy="6" rx="4" ry="9" transform="rotate(14 -11 6)" fill="#B45309"/><ellipse cx="11" cy="6" rx="4" ry="9" transform="rotate(-14 11 6)" fill="#B45309"/><ellipse cx="0" cy="5" rx="10" ry="9" fill="#F5B971"/></g><path d="M62 76 C65 56 76 50 88 50 C100 50 111 56 114 76 Z" fill="#D97706"/><polygon points="72,34 75,16 84,27" fill="#E67E45"/><polygon points="104,34 101,16 92,27" fill="#E67E45"/><ellipse cx="88" cy="39" rx="15" ry="12.5" fill="#F28B30"/><polygon points="86,39 90,39 88,42" fill="#F472B6"/></svg>`;
    if (value === 'robot') return `<svg viewBox="0 0 140 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="140" height="76" fill="#142034"/><circle cx="98" cy="34" r="34" fill="#38E8FF" opacity=".2"/><line x1="98" y1="8" x2="98" y2="18" stroke="#94A3B8" stroke-width="2.4"/><circle cx="98" cy="7" r="3.6" fill="#38E8FF"/><path d="M68 76 C70 57 82 52 98 52 C114 52 126 57 128 76 Z" fill="#334155"/><rect x="79" y="17" width="38" height="32" rx="11" fill="#E2E8F0"/><rect x="84" y="23" width="28" height="20" rx="7" fill="#0B1324"/><ellipse cx="92" cy="31.5" rx="3" ry="4" fill="#38E8FF"/><ellipse cx="104" cy="31.5" rx="3" ry="4" fill="#38E8FF"/></svg>`;
    if (value === 'astro') return `<svg viewBox="0 0 140 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="140" height="76" fill="#0C122B"/><circle cx="28" cy="18" r="1.4" fill="#FEF3C7"/><circle cx="62" cy="30" r="1.4" fill="#FEF3C7"/><path d="M68 76 C70 57 82 52 98 52 C114 52 126 57 128 76 Z" fill="#F1F5F9"/><circle cx="98" cy="32" r="13" fill="#F4C29F"/><circle cx="98" cy="31" r="20.5" fill="rgba(147,217,255,.18)" stroke="#E2E8F0" stroke-width="2.8"/></svg>`;
    return `<svg viewBox="0 0 140 76" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="140" height="76" fill="#232B62"/><circle cx="96" cy="36" r="34" fill="#3B82F6" opacity=".28"/><path d="M62 76 C64 52 78 44 96 44 C114 44 128 52 130 76 Z" fill="#2563EB"/><circle cx="96" cy="28" r="16" fill="#F8C8A8"/><path d="M80 26 C81 13 111 13 112 26 C106 20 86 20 80 26 Z" fill="#1E294B"/><path d="M78 29 A18 18 0 0 1 114 29" fill="none" stroke="#F59E0B" stroke-width="3.5" stroke-linecap="round"/></svg>`;
  }
  if (kind === 'art') {
    if (value === 'risograph') return `<svg viewBox="0 0 200 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="${u}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4" cy="4" r="1.7" fill="#EFE6D4" opacity=".34"/></pattern></defs><rect width="200" height="72" fill="#18276B"/><rect width="200" height="72" fill="url(#${u})"/><circle cx="136" cy="36" r="22" fill="#F4B942" opacity=".9"/><circle cx="144" cy="32" r="22" fill="#FF5A36" opacity=".88"/><rect x="0" y="57" width="200" height="15" fill="#FF5A36" opacity=".78"/></svg>`;
    if (value === 'paper-cutout') return `<svg viewBox="0 0 200 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="72" fill="#262036"/><circle cx="152" cy="20" r="13" fill="#F5C35C"/><path d="M-4 40 Q56 14 114 34 T204 28 L204 72 L-4 72 Z" fill="#C9734B"/><path d="M-4 54 Q70 34 134 50 T204 42 L204 72 L-4 72 Z" fill="#EADCC6"/></svg>`;
    if (value === 'pixel-art') return `<svg viewBox="0 0 200 72" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true"><rect width="200" height="72" fill="#172042"/><rect x="0" y="34" width="200" height="38" fill="#2B3D78"/><rect x="118" y="10" width="18" height="18" fill="#111014"/><rect x="122" y="14" width="10" height="10" fill="#FFD166"/><rect x="148" y="20" width="32" height="36" fill="#111014"/><rect x="152" y="24" width="24" height="28" fill="#3B82F6"/><rect x="0" y="58" width="200" height="14" fill="#B8603F"/></svg>`;
    if (value === 'claymation') return `<svg viewBox="0 0 200 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="72" fill="#2D2332"/><ellipse cx="122" cy="48" rx="22" ry="20" fill="#10B981"/><ellipse cx="152" cy="36" rx="24" ry="22" fill="#3B82F6"/><ellipse cx="144" cy="27" rx="6" ry="3.4" fill="#FFFFFF" opacity=".54"/><ellipse cx="182" cy="48" rx="18" ry="17" fill="#E67A3E"/></svg>`;
    if (value === 'sketchbook') return `<svg viewBox="0 0 200 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="${u}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.05" fill="#B8AC96"/></pattern></defs><rect width="200" height="72" fill="#FAF6EB"/><rect width="200" height="72" fill="url(#${u})"/><line x1="22" y1="0" x2="22" y2="72" stroke="#D98B83" stroke-width="1.5" opacity=".48"/><rect x="96" y="12" width="84" height="15" rx="3" fill="#F9E28B" opacity=".52" transform="rotate(-3 138 19)"/><circle cx="152" cy="36" r="18" fill="none" stroke="#1E1B24" stroke-width="2.8"/></svg>`;
    return `<svg viewBox="0 0 200 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="72" fill="#1E183B"/><path d="M108 72 L108 26 A34 34 0 0 1 176 26 L176 72 Z" fill="#31245E"/><circle cx="142" cy="28" r="14" fill="#F59E0B"/><circle cx="164" cy="46" r="18" fill="#3B82F6"/><circle cx="118" cy="54" r="14" fill="#10B981"/><rect x="0" y="58" width="200" height="14" fill="#4B2230"/></svg>`;
  }
  if (value === 'classroom') return `<svg viewBox="0 0 220 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="220" height="72" fill="#2C3445"/><rect x="14" y="10" width="32" height="38" rx="3" fill="#93C5FD" opacity=".45" stroke="#E2D5BE" stroke-width="2"/><rect x="64" y="10" width="96" height="42" rx="3" fill="#1E4B3B" stroke="#C58B53" stroke-width="3"/><path d="M76 36 Q96 18 116 34 T148 26" fill="none" stroke="#F5EFE0" stroke-width="2" opacity=".72"/><rect x="0" y="57" width="220" height="15" fill="#8C5332"/></svg>`;
  if (value === 'forest') return `<svg viewBox="0 0 220 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="220" height="72" fill="#10292B"/><circle cx="138" cy="24" r="15" fill="#FDE68A" opacity=".9"/><polygon points="18,64 36,14 54,64" fill="#16403A"/><polygon points="44,64 62,22 80,64" fill="#1D5248"/><polygon points="154,64 174,16 194,64" fill="#16403A"/><circle cx="88" cy="46" r="5" fill="#F59E0B"/><rect x="0" y="58" width="220" height="14" fill="#0C211F"/></svg>`;
  if (value === 'observatory') return `<svg viewBox="0 0 220 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="220" height="72" fill="#0E1533"/><path d="M58 64 A52 52 0 0 1 162 64 Z" fill="#172454" stroke="#D9A043" stroke-width="2.5"/><circle cx="122" cy="34" r="9" fill="#F59E0B"/><ellipse cx="122" cy="34" rx="17" ry="4.5" fill="none" stroke="#FDE68A" stroke-width="2" transform="rotate(-18 122 34)"/><rect x="0" y="59" width="220" height="13" fill="#1B2242"/></svg>`;
  return `<svg viewBox="0 0 220 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="220" height="72" fill="#1A142C"/><path d="M74 62 L74 32 A36 36 0 0 1 146 32 L146 62 Z" fill="#2A1F44"/><rect x="88" y="13" width="44" height="14" rx="4" fill="#1D1633" stroke="#38E8FF" stroke-width="1.5"/><rect x="96" y="18.5" width="28" height="3.2" rx="1.6" fill="#FF6B57"/><rect x="0" y="56" width="220" height="6" fill="#B8603F"/><rect x="0" y="62" width="220" height="10" fill="#4B2230"/></svg>`;
}

export function renderKuroHostOrbLens(hostKey, combo = {}, { reducedMotion = true } = {}) {
  const safeKey = hostKey === 'leo' || hostKey === 'sam' ? hostKey : 'maya';
  const artStyle = combo.artStyle in KURO_STUDIO_ART_STYLES ? combo.artStyle : 'editorial-vector';
  const castStyle = combo.castStyle in KURO_STUDIO_CASTS ? combo.castStyle : 'classic';
  const backdrop = combo.backdrop in KURO_STUDIO_BACKDROPS ? combo.backdrop : 'classic-studio';
  const isNoir = castStyle === 'noir';
  const isPixel = artStyle === 'pixel-art';
  uidSeq += 1;
  const uid = `ko${uidSeq}`;
  const hostMeta = HOST_LINES[safeKey] || HOST_LINES.maya;
  return `
    <svg class="kuro-orb-lens-svg" viewBox="240 132 160 156" preserveAspectRatio="xMidYMid slice"
         aria-hidden="true" ${isPixel ? 'shape-rendering="crispEdges"' : ''}>
      ${buildDefs(uid, artStyle, isNoir, reducedMotion)}
      ${renderBackdrop(uid, backdrop, artStyle, castStyle, reducedMotion, 640, 340, false)}
      ${renderHost({
        uid,
        hostKey: safeKey,
        displayName: hostMeta.defaultName,
        cx: 320,
        baseY: 280,
        scale: 1.06,
        castStyle,
        artStyle,
        isSpeaking: true,
        reducedMotion: true,
      })}
    </svg>
  `;
}

export function renderKuroStudioStage(containerEl, state) {
  if (!containerEl) return;
  const artStyle = state.artStyle in KURO_STUDIO_ART_STYLES ? state.artStyle : 'editorial-vector';
  const castStyle = state.castStyle in KURO_STUDIO_CASTS ? state.castStyle : 'classic';
  const backdrop = state.backdrop in KURO_STUDIO_BACKDROPS ? state.backdrop : 'classic-studio';
  const hostCount = state.hostCount === 3 ? 3 : 2;
  const activeSpeaker = (hostCount === 3 && state.speaker === 'sam') || state.speaker === 'leo' ? state.speaker : 'maya';
  const reducedMotion = Boolean(state.reducedMotion);
  const isPortrait = state.aspect === 'portrait';
  const cameraMode = state.cameraMode === 'focus' || state.cameraMode === 'split' ? state.cameraMode : 'wide';
  const hideCaptions = Boolean(state.hideCaptions);
  const hideCaptionBar = Boolean(state.hideCaptionBar);
  const displayNames = state.displayNames || {};

  const isNoir = castStyle === 'noir';
  const isRiso = artStyle === 'risograph';
  const isPaper = artStyle === 'paper-cutout';
  const isClay = artStyle === 'claymation';
  const isPixel = artStyle === 'pixel-art';
  const isSketch = artStyle === 'sketchbook';

  if (!containerEl.dataset.ksUid) {
    uidSeq += 1;
    containerEl.dataset.ksUid = `ks${uidSeq}`;
  }
  const uid = containerEl.dataset.ksUid;

  const hosts = hostCount === 3
    ? [
        { key: 'maya', cx: isPortrait ? 202 : 146, scale: isPortrait ? 0.80 : 0.94 },
        { key: 'sam', cx: 320, scale: isPortrait ? 0.80 : 0.94 },
        { key: 'leo', cx: isPortrait ? 438 : 494, scale: isPortrait ? 0.80 : 0.94 },
      ]
    : [
        { key: 'maya', cx: isPortrait ? 248 : 204, scale: isPortrait ? 0.92 : 1.05 },
        { key: 'leo', cx: isPortrait ? 392 : 436, scale: isPortrait ? 0.92 : 1.05 },
      ];

  const activeHostObj = hosts.find(h => h.key === activeSpeaker) || hosts[0];
  const partnerHostObj = hosts.find(h => h.key !== activeSpeaker) || hosts[1] || hosts[0];

  const speakerInfo = HOST_LINES[activeSpeaker] || HOST_LINES.maya;
  const speakerName = resolveDisplayName(activeSpeaker, displayNames);
  const styleInfo = KURO_STUDIO_ART_STYLES[artStyle];
  const castInfo = KURO_STUDIO_CASTS[castStyle];
  const bgInfo = KURO_STUDIO_BACKDROPS[backdrop];
  const captionText = typeof state.captionOverride === 'string' ? state.captionOverride : speakerInfo.line;

  let svgInner = '';
  let viewBox = isPortrait ? '170 -50 300 533' : '0 0 640 340';
  let badgeX = isPortrait ? 182 : 14;
  let badgeY = isPortrait ? -34 : 12;
  const camLabel = cameraMode === 'focus' ? 'FOCUS' : cameraMode === 'split' ? 'SPLIT' : '';
  const badgeText = camLabel
    ? `${camLabel} · ${styleInfo.title.toUpperCase()}`
    : `${styleInfo.title.toUpperCase()} · ${castInfo.title.toUpperCase()}`;
  const badgeW = Math.max(122, 24 + badgeText.length * 6.5);

  if (cameraMode === 'split' && !isPortrait) {
    const leftId = `ks-spl-${uid}`;
    const rightId = `ks-spr-${uid}`;
    svgInner = `
      ${buildDefs(uid, artStyle, isNoir, reducedMotion)}
      <clipPath id="${leftId}"><rect x="0" y="0" width="318" height="340"/></clipPath>
      <clipPath id="${rightId}"><rect x="322" y="0" width="318" height="340"/></clipPath>
      <g clip-path="url(#${leftId})">
        <g transform="translate(${(160 - activeHostObj.cx * 1.04).toFixed(1)} -12) scale(1.04)">
          ${renderBackdrop(uid, backdrop, artStyle, castStyle, reducedMotion, 640, 340, false)}
          ${renderHost({ uid, hostKey: activeHostObj.key, displayName: speakerName, cx: activeHostObj.cx, baseY: 274, scale: 1.08, castStyle, artStyle, isSpeaking: true, reducedMotion })}
          ${renderDeskOverlay({ artStyle, castStyle, hostCount: 2, activeSpeaker, isPortrait: false })}
          ${renderHostNameplate({ hostKey: activeHostObj.key, displayName: speakerName, cx: activeHostObj.cx, baseY: 274, castStyle, artStyle, isSpeaking: true, isPortrait: false })}
        </g>
      </g>
      <g clip-path="url(#${rightId})">
        <g transform="translate(${(480 - partnerHostObj.cx * 1.04).toFixed(1)} -12) scale(1.04)">
          ${renderBackdrop(uid, backdrop, artStyle, castStyle, reducedMotion, 640, 340, false)}
          ${renderHost({ uid, hostKey: partnerHostObj.key, displayName: resolveDisplayName(partnerHostObj.key, displayNames), cx: partnerHostObj.cx, baseY: 274, scale: 1.08, castStyle, artStyle, isSpeaking: false, reducedMotion })}
          ${renderDeskOverlay({ artStyle, castStyle, hostCount: 2, activeSpeaker, isPortrait: false })}
          ${renderHostNameplate({ hostKey: partnerHostObj.key, displayName: resolveDisplayName(partnerHostObj.key, displayNames), cx: partnerHostObj.cx, baseY: 274, castStyle, artStyle, isSpeaking: false, isPortrait: false })}
        </g>
      </g>
      <rect x="318" y="0" width="4" height="340" fill="${isSketch ? SKETCHBOOK_PALETTE.ink : '#0b0a09'}"/>
      <rect x="${badgeX}" y="${badgeY}" width="${badgeW.toFixed(1)}" height="24" rx="${isPixel ? 0 : 12}" fill="${isSketch ? '#FFFFFF' : 'rgba(10,14,22,0.82)'}" stroke="${isSketch ? SKETCHBOOK_PALETTE.ink : 'rgba(255,255,255,0.22)'}" stroke-width="1.2"/>
      <text x="${badgeX + 12}" y="${badgeY + 16}" fill="${isSketch ? SKETCHBOOK_PALETTE.ink : '#F8FAFC'}" font-family="IBM Plex Mono, monospace" font-size="10.2" font-weight="700">${esc(badgeText)}</text>
    `;
  } else {
    const hostsMarkup = hosts.map((h) => renderHost({
      uid,
      hostKey: h.key,
      displayName: resolveDisplayName(h.key, displayNames),
      cx: h.cx,
      baseY: 274,
      scale: h.scale,
      castStyle,
      artStyle,
      isSpeaking: h.key === activeSpeaker,
      reducedMotion,
    })).join('');

    let finishOverlay = '';
    if (isRiso) {
      finishOverlay = `
        <rect x="0" y="0" width="640" height="340" fill="url(#ks-riso-paper-${uid})" pointer-events="none"/>
        <rect x="4" y="4" width="632" height="332" fill="none" stroke="${isNoir ? '#71717A' : RISO_PALETTE.coral}" stroke-width="1.5" stroke-dasharray="10 6" opacity="0.45" pointer-events="none"/>
      `;
    } else if (isPaper) {
      finishOverlay = `<rect x="0" y="0" width="640" height="340" fill="url(#ks-paper-grain-${uid})" pointer-events="none"/>`;
    } else if (isClay) {
      finishOverlay = `<rect x="0" y="0" width="640" height="340" fill="url(#ks-clay-grain-${uid})" pointer-events="none"/>`;
    } else if (isPixel) {
      finishOverlay = `<rect x="0" y="0" width="640" height="340" fill="url(#ks-px-grid-${uid})" pointer-events="none"/>`;
    } else if (!isSketch) {
      finishOverlay = `<rect x="0" y="0" width="640" height="340" fill="url(#ks-spot-${uid})" pointer-events="none"/>`;
    }

    if (cameraMode === 'focus' && !isPortrait) {
      const fx = Math.max(0, Math.min(340, activeHostObj.cx - 150));
      viewBox = `${fx} 94 300 226`;
      badgeX = fx + 10;
      badgeY = 102;
    }

    const nameplatesMarkup = hosts.map((h) => renderHostNameplate({
      hostKey: h.key,
      displayName: resolveDisplayName(h.key, displayNames),
      cx: h.cx,
      baseY: 274,
      castStyle,
      artStyle,
      isSpeaking: h.key === activeSpeaker,
      isPortrait,
    })).join('');

    svgInner = `
      ${buildDefs(uid, artStyle, isNoir, reducedMotion)}
      ${renderBackdrop(uid, backdrop, artStyle, castStyle, reducedMotion, 640, 340, isPortrait)}
      ${hostsMarkup}
      ${renderDeskOverlay({ artStyle, castStyle, hostCount, activeSpeaker, isPortrait })}
      ${nameplatesMarkup}
      <g pointer-events="none">
        <rect x="${badgeX}" y="${badgeY}" width="${badgeW.toFixed(1)}" height="24" rx="${isPixel ? 0 : 12}" fill="${isSketch ? '#FFFFFF' : 'rgba(10,14,22,0.78)'}" stroke="${isSketch ? SKETCHBOOK_PALETTE.ink : 'rgba(255,255,255,0.2)'}" stroke-width="1.2"/>
        <text x="${badgeX + 12}" y="${badgeY + 16}" fill="${isSketch ? SKETCHBOOK_PALETTE.ink : '#F8FAFC'}" font-family="IBM Plex Mono, monospace" font-size="10.2" font-weight="700">${esc(badgeText)}</text>
      </g>
      ${finishOverlay}
    `;
  }

  containerEl.innerHTML = `
    <div class="kuro-studio-canvas-wrap${isPortrait ? ' is-portrait' : ''}" data-art="${artStyle}" data-cast="${castStyle}" data-backdrop="${backdrop}" data-camera="${cameraMode}">
      <svg class="kuro-studio-svg" viewBox="${viewBox}" role="img"
           aria-label="Kuro Studio preview: ${esc(styleInfo.title)} art style, ${esc(castInfo.title)} cast, ${esc(bgInfo.title)} backdrop with ${hostCount} hosts. ${esc(speakerName)} speaking."
           ${isPixel ? 'shape-rendering="crispEdges"' : ''}>
        ${svgInner}
      </svg>
      ${hideCaptionBar ? '' : `
      <div class="kuro-studio-caption-bar${hideCaptions ? ' is-hidden' : ''}">
        <span class="kuro-studio-speaker-dot" style="--dot-color:${speakerInfo.color}" aria-hidden="true"></span>
        <p class="kuro-studio-live-line">${hideCaptions ? '<em>Captions hidden · Click CC to resume.</em>' : `<strong>${esc(speakerName)}:</strong> ${esc(captionText)}`}</p>
        ${state.hideHint ? '' : '<span class="kuro-studio-click-hint">Click a host</span>'}
      </div>`}
    </div>
  `;
}
