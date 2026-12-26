// Interactive Kuro Studio Composite SVG Stage (Zero-build browser ESM).
// Renders authentic multi-host Kuromates (Maya, Leo, Sam) across all 4 Kuro Backdrops,
// 6 Cast Styles, and 6 genuine Art Style visual transformations (Vector, Risograph,
// Paper Cutout, Claymation, Pixel Art, Sketchbook) with collision-safe SVG <defs>.

export const KURO_STUDIO_ART_STYLES = Object.freeze({
  'editorial-vector': {
    title: 'Editorial Vector',
    hint: 'Lineless two-tone silhouettes, soft depth & luminous rim accents',
  },
  risograph: {
    title: 'Risograph',
    hint: '45° halftone dot screens, spot cobalt/coral inks & registration offset',
  },
  'paper-cutout': {
    title: 'Paper Cutout',
    hint: 'Multi-plane stacked cardstock shadows, cut highlights & fiber creases',
  },
  claymation: {
    title: 'Claymation',
    hint: 'Sculpted plasticine specular bevels, soft inner AO & matte thumbprint grain',
  },
  'pixel-art': {
    title: 'Pixel Art',
    hint: 'Crisp aliased ink cel-outlines, dithered sky bands & retro mosaic framing',
  },
  sketchbook: {
    title: 'Sketchbook',
    hint: 'Dot-grid notebook paper, hand-inked contours, hatching & marker washes',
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
    name: 'Maya',
    role: 'Explainer',
    color: '#3B82F6',
    soft: '#68A4FF',
    line: '“Same notes, totally different medium — swap styles live before export.”',
  },
  leo: {
    name: 'Leo',
    role: 'Questioner',
    color: '#F59E0B',
    soft: '#FBBF24',
    line: '“Wait — even the room lighting and cast outfits follow the art style?”',
  },
  sam: {
    name: 'Sam',
    role: 'Challenger',
    color: '#10B981',
    soft: '#34D399',
    line: '“Three hosts, four backdrops, zero server GPUs — all procedural SVG.”',
  },
});

const RISO = Object.freeze({
  paper: '#EFE6D5',
  paperLight: '#F7F0E3',
  cobaltDeep: '#1B2A6B',
  cobaltMid: '#2B439E',
  cobaltSoft: '#536EC9',
  coral: '#FF5238',
  marigold: '#FFBE3B',
  indigo: '#121738',
  teal: '#1B6569',
});

const SKETCH = Object.freeze({
  paper: '#FAF6EC',
  shade: '#EEE5D2',
  ink: '#231F2B',
  dot: '#B8AD97',
  margin: '#EE857C',
  hlYellow: '#F8DF7B',
  hlCoral: '#F7B4A0',
  hlCyan: '#9FE3F5',
  hlMint: '#A9E6C4',
});

let uidSeq = 0;

function esc(str) {
  return String(str).replace(/[&<>"']/g, (ch) => (
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
  ));
}

function buildDefs(uid, artStyle, isNoir, reducedMotion) {
  const parts = [];
  const risoInk = isNoir ? '#14151C' : RISO.indigo;
  const risoMid = isNoir ? '#3B3D47' : RISO.cobaltMid;
  const risoPop = isNoir ? '#EF4444' : RISO.coral;

  // Shared subtle spotlight gradient
  parts.push(`
    <radialGradient id="ks-spot-${uid}" cx="50%" cy="20%" r="72%">
      <stop offset="0%" stop-color="#FFF4DA" stop-opacity="0.22"/>
      <stop offset="65%" stop-color="#FFF4DA" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#FFF4DA" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ks-speak-${uid}" cx="50%" cy="35%" r="60%">
      <stop offset="0%" stop-color="#60A5FA" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#60A5FA" stop-opacity="0"/>
    </radialGradient>
  `);

  if (artStyle === 'editorial-vector' && !reducedMotion) {
    parts.push(`
      <filter id="ks-ed-shadow-${uid}" x="-18%" y="-18%" width="136%" height="140%">
        <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#060410" flood-opacity="0.34"/>
      </filter>
      <filter id="ks-ed-glow-${uid}" x="-28%" y="-28%" width="156%" height="156%">
        <feGaussianBlur stdDeviation="3" result="b"/>
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    `);
  }

  if (artStyle === 'risograph') {
    parts.push(`
      <pattern id="ks-riso-dots-${uid}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="3" cy="3" r="1.75" fill="${risoInk}" opacity="0.46"/>
      </pattern>
      <pattern id="ks-riso-coral-${uid}" width="6.4" height="6.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <circle cx="3.2" cy="3.2" r="1.6" fill="${risoPop}" opacity="0.48"/>
      </pattern>
      <pattern id="ks-riso-paper-${uid}" width="40" height="40" patternUnits="userSpaceOnUse">
        <circle cx="6" cy="9" r="0.9" fill="${RISO.paperLight}" opacity="0.18"/>
        <circle cx="22" cy="6" r="0.8" fill="${risoInk}" opacity="0.16"/>
        <circle cx="34" cy="18" r="0.85" fill="${risoPop}" opacity="0.14"/>
        <circle cx="14" cy="29" r="0.9" fill="${risoMid}" opacity="0.16"/>
        <circle cx="31" cy="35" r="0.8" fill="${RISO.paperLight}" opacity="0.16"/>
      </pattern>
    `);
  }

  if (artStyle === 'paper-cutout') {
    if (!reducedMotion) {
      parts.push(`
        <filter id="ks-paper-lg-${uid}" x="-20%" y="-20%" width="144%" height="146%">
          <feDropShadow dx="4.5" dy="6.5" stdDeviation="2.2" flood-color="#070503" flood-opacity="0.52"/>
        </filter>
        <filter id="ks-paper-md-${uid}" x="-18%" y="-18%" width="140%" height="142%">
          <feDropShadow dx="3" dy="4.4" stdDeviation="1.4" flood-color="#0A0704" flood-opacity="0.46"/>
        </filter>
        <filter id="ks-paper-sm-${uid}" x="-16%" y="-16%" width="136%" height="138%">
          <feDropShadow dx="1.8" dy="2.5" stdDeviation="0.9" flood-color="#0A0704" flood-opacity="0.42"/>
        </filter>
      `);
    }
    parts.push(`
      <pattern id="ks-paper-grain-${uid}" width="96" height="96" patternUnits="userSpaceOnUse">
        <path d="M8 14 L18 12 M56 18 L66 20 M24 48 L35 46 M72 64 L84 62 M16 82 L26 84" stroke="#FFFFFF" stroke-width="0.7" opacity="0.12"/>
        <path d="M22 26 L31 28 M68 38 L78 36 M12 64 L21 66 M48 76 L58 74" stroke="#18120B" stroke-width="0.65" opacity="0.11"/>
      </pattern>
    `);
  }

  if (artStyle === 'claymation') {
    parts.push(`
      <radialGradient id="ks-clay-hi-${uid}" cx="34%" cy="28%" r="66%">
        <stop offset="0%" stop-color="#FFF7EA" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#FFF7EA" stop-opacity="0"/>
      </radialGradient>
      <pattern id="ks-clay-grain-${uid}" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M10 16 Q16 10 22 16 M28 34 Q34 28 40 34" fill="none" stroke="#FFFFFF" stroke-width="0.7" opacity="0.1"/>
        <path d="M11 17 Q17 11 23 17 M29 35 Q35 29 41 35" fill="none" stroke="#1A110A" stroke-width="0.65" opacity="0.09"/>
      </pattern>
    `);
    if (!reducedMotion) {
      parts.push(`
        <filter id="ks-clay-sculpt-${uid}" x="-18%" y="-18%" width="140%" height="140%" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.8" result="ab"/>
          <feSpecularLighting in="ab" surfaceScale="4.4" specularConstant="0.28" specularExponent="6.8" lighting-color="#FFF7EA" result="ml">
            <feDistantLight azimuth="225" elevation="52"/>
          </feSpecularLighting>
          <feComposite in="ml" in2="SourceAlpha" operator="in" result="mlc"/>
          <feOffset in="SourceAlpha" dx="-3" dy="-3.6" result="aoShift"/>
          <feGaussianBlur in="aoShift" stdDeviation="3.2" result="aoBlur"/>
          <feComposite in="SourceAlpha" in2="aoBlur" operator="out" result="aoRim"/>
          <feFlood flood-color="#1A0F0A" flood-opacity="0.32" result="aoTint"/>
          <feComposite in="aoTint" in2="aoRim" operator="in" result="aoShadow"/>
          <feMerge result="lit">
            <feMergeNode in="SourceGraphic"/>
            <feMergeNode in="aoShadow"/>
            <feMergeNode in="mlc"/>
          </feMerge>
          <feDropShadow in="lit" dx="2.6" dy="4.6" stdDeviation="2.8" flood-color="#0E0806" flood-opacity="0.34"/>
        </filter>
      `);
    }
  }

  if (artStyle === 'pixel-art') {
    parts.push(`
      <pattern id="ks-px-dither-${uid}" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="4" height="4" fill="#FAF7F2" opacity="0.16"/>
        <rect x="4" y="4" width="4" height="4" fill="#FAF7F2" opacity="0.16"/>
      </pattern>
      <pattern id="ks-px-grid-${uid}" width="5" height="5" patternUnits="userSpaceOnUse">
        <path d="M5 0 H0 V5" fill="none" stroke="#0B0B10" stroke-width="0.65" opacity="0.22"/>
      </pattern>
    `);
    if (!reducedMotion) {
      parts.push(`
        <filter id="ks-px-ink-${uid}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="dil"/>
          <feComponentTransfer in="dil" result="hard"><feFuncA type="discrete" tableValues="0 1"/></feComponentTransfer>
          <feFlood flood-color="#101016" result="ink"/>
          <feComposite in="ink" in2="hard" operator="in" result="out"/>
          <feMerge><feMergeNode in="out"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      `);
    }
  }

  if (artStyle === 'sketchbook') {
    parts.push(`
      <pattern id="ks-sk-dots-${uid}" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="9" cy="9" r="1.05" fill="${isNoir ? '#9CA3AF' : SKETCH.dot}" opacity="0.62"/>
      </pattern>
      <pattern id="ks-sk-hatch-${uid}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
        <line x1="0" y1="0" x2="0" y2="7" stroke="${SKETCH.ink}" stroke-width="1.15" opacity="0.32"/>
      </pattern>
    `);
    if (!reducedMotion) {
      parts.push(`
        <filter id="ks-sk-ink-${uid}" x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence type="fractalNoise" baseFrequency="0.042" numOctaves="2" seed="11" result="n"/>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="wob"/>
          <feMorphology in="wob" operator="dilate" radius="1.45" result="exp"/>
          <feFlood flood-color="${SKETCH.ink}" flood-opacity="0.92" result="ink"/>
          <feComposite in="ink" in2="exp" operator="in" result="cnt"/>
          <feMerge><feMergeNode in="cnt"/><feMergeNode in="wob"/></feMerge>
        </filter>
      `);
    }
  }

  return `<defs>${parts.join('')}</defs>`;
}

function renderBackdrop(uid, backdrop, artStyle, castStyle, reducedMotion) {
  const isNoir = castStyle === 'noir';
  const isRiso = artStyle === 'risograph';
  const isPaper = artStyle === 'paper-cutout';
  const isClay = artStyle === 'claymation';
  const isPixel = artStyle === 'pixel-art';
  const isSketch = artStyle === 'sketchbook';

  const m = (col, noirCol) => (isNoir ? noirCol : col);
  const fMd = !reducedMotion && isPaper ? ` filter="url(#ks-paper-md-${uid})"` : (!reducedMotion && isClay ? ` filter="url(#ks-clay-sculpt-${uid})"` : '');
  const fSm = !reducedMotion && isPaper ? ` filter="url(#ks-paper-sm-${uid})"` : '';
  const stroke = isSketch ? ` stroke="${SKETCH.ink}" stroke-width="2"` : isPixel ? ' stroke="#101016" stroke-width="2.4"' : isPaper ? ' stroke="rgba(255,250,240,0.45)" stroke-width="1.1"' : '';

  if (backdrop === 'classroom') {
    const wall = isSketch ? m(SKETCH.paper, '#EDEDEA') : isRiso ? m(RISO.paper, '#DCDCD7') : m(isPixel ? '#1C3028' : '#162822', '#17181D');
    const board = isSketch ? m('#E9F0E6', '#DCDCD7') : isRiso ? m(RISO.cobaltDeep, '#1A1C22') : m('#12362B', '#1F2026');
    const frame = isSketch ? m(SKETCH.shade, '#CCCCCC') : isRiso ? m(RISO.coral, '#52525B') : m('#8C5A3C', '#34363E');
    const windowCol = isSketch ? m(SKETCH.hlCyan, '#DFDFE4') : isRiso ? m(RISO.marigold, '#A1A1AA') : m('#7AD4F5', '#71717A');
    const chalk = isSketch ? SKETCH.ink : isRiso ? RISO.paperLight : m('#DCFCE7', '#E4E4E7');

    return `
      <g class="ks-backdrop-layer">
        <rect x="0" y="0" width="640" height="340" fill="${wall}"/>
        ${isSketch ? `<rect x="0" y="0" width="640" height="340" fill="url(#ks-sk-dots-${uid})"/><line x1="56" y1="0" x2="56" y2="340" stroke="${m(SKETCH.margin, '#A1A1AA')}" stroke-width="1.5" opacity="0.5"/>` : ''}
        ${isPixel ? `<rect x="0" y="138" width="640" height="16" fill="url(#ks-px-dither-${uid})"/>` : ''}
        <!-- Chalkboard -->
        <g${fMd}>
          <rect x="128" y="34" width="356" height="164" rx="${isPixel ? 0 : 6}" fill="${frame}"${stroke}/>
          <rect x="138" y="44" width="336" height="144" rx="${isPixel ? 0 : 3}" fill="${board}"/>
          ${isRiso ? `<rect x="138" y="44" width="336" height="144" fill="url(#ks-riso-dots-${uid})" opacity="0.45"/>` : ''}
          ${isSketch ? `<rect x="148" y="54" width="124" height="18" rx="4" fill="${m(SKETCH.hlYellow, '#D4D4D8')}" opacity="0.72"/>` : ''}
          <!-- Chalk diagram -->
          <text x="156" y="68" fill="${chalk}" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="700" opacity="0.88">STUDY FLOW · 4 ACTS</text>
          <path d="M162 126 L206 94 L250 112 L306 78" fill="none" stroke="${isRiso ? RISO.marigold : isSketch ? SKETCH.ink : m('#7CE3B0', '#D4D4D8')}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="162" cy="126" r="4" fill="${chalk}"/><circle cx="206" cy="94" r="4" fill="${chalk}"/><circle cx="250" cy="112" r="4" fill="${chalk}"/><circle cx="306" cy="78" r="4.5" fill="${isRiso ? RISO.coral : m('#F5BE58', '#E4E4E7')}"/>
          <rect x="348" y="76" width="104" height="62" rx="${isPixel ? 0 : 5}" fill="none" stroke="${chalk}" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.65"/>
          <path d="M362 96 h62 M362 110 h76 M362 124 h48" stroke="${chalk}" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
          <rect x="144" y="186" width="324" height="8" rx="${isPixel ? 0 : 2}" fill="${frame}"/>
        </g>
        <!-- Sunlit classroom window (right) -->
        <g${fSm}>
          <rect x="514" y="30" width="96" height="162" rx="${isPixel ? 0 : 4}" fill="${windowCol}"${stroke}/>
          <path d="M514 62 H610 M514 94 H610 M514 126 H610 M562 30 V192" stroke="${frame}" stroke-width="4"/>
          <polygon points="514,44 610,44 550,240 432,240" fill="#FFF7DC" opacity="${isSketch || isNoir ? '0.07' : '0.11'}"/>
        </g>
        <!-- Wall clock (left) -->
        <g${fSm}>
          <circle cx="66" cy="74" r="24" fill="${isSketch ? '#FFFFFF' : isRiso ? RISO.paperLight : m('#E8F5EE', '#D4D4D8')}" stroke="${frame}" stroke-width="4"/>
          <path d="M66 74 V60 M66 74 L76 79" stroke="${SKETCH.ink}" stroke-width="2.4" stroke-linecap="round"/>
        </g>
      </g>
    `;
  }

  if (backdrop === 'forest') {
    const skyTop = isSketch ? m(SKETCH.paper, '#EDEDEA') : isRiso ? m(RISO.cobaltDeep, '#14151B') : m(isPixel ? '#112925' : '#0E2420', '#121317');
    const skyBot = isSketch ? m(SKETCH.shade, '#E0E0DB') : isRiso ? m(RISO.teal, '#25262E') : m('#1A3D34', '#1E1F26');
    const treeFar = isSketch ? m('#E2ECDF', '#DCDCD7') : isRiso ? m(RISO.cobaltMid, '#272933') : m('#163B32', '#20222A');
    const treeMid = isSketch ? m('#D1E3CE', '#CDCDC8') : isRiso ? m(RISO.indigo, '#17181E') : m('#0E2B24', '#16171D');
    const moon = isSketch ? m(SKETCH.hlYellow, '#D4D4D8') : isRiso ? m(RISO.marigold, '#D4D4D8') : m('#FDE68A', '#E4E4E7');
    const glow = isRiso ? m(RISO.coral, '#A1A1AA') : m('#F5BE58', '#D4D4D8');

    return `
      <g class="ks-backdrop-layer">
        <defs><linearGradient id="ks-for-sky-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${skyTop}"/><stop offset="100%" stop-color="${skyBot}"/></linearGradient></defs>
        <rect x="0" y="0" width="640" height="340" fill="${isPixel ? skyTop : `url(#ks-for-sky-${uid})`}"/>
        ${isPixel ? `<rect x="0" y="128" width="640" height="16" fill="url(#ks-px-dither-${uid})"/><rect x="0" y="144" width="640" height="196" fill="${skyBot}"/>` : ''}
        ${isSketch ? `<rect x="0" y="0" width="640" height="340" fill="url(#ks-sk-dots-${uid})"/>` : ''}
        <!-- Warm clearing moon -->
        <circle cx="320" cy="86" r="44" fill="${moon}" opacity="${isSketch ? '0.78' : '0.92'}"${stroke}/>
        ${!isSketch && !isPixel ? `<circle cx="320" cy="86" r="88" fill="${moon}" opacity="0.14"/>` : ''}
        <!-- Distant pine hills -->
        <g${fSm}>
          <path d="M0 245 L58 128 L108 192 L162 108 L224 202 L274 146 L326 218 L384 134 L448 196 L504 102 L566 184 L616 122 L640 160 V340 H0 Z" fill="${treeFar}"${stroke}/>
        </g>
        <!-- Foreground silhouettes -->
        <g${fMd}>
          <polygon points="18,260 66,86 114,260" fill="${treeMid}"${stroke}/>
          <polygon points="84,265 134,126 184,265" fill="${treeMid}"${stroke}/>
          <polygon points="462,265 516,118 570,265" fill="${treeMid}"${stroke}/>
          <polygon points="540,260 592,82 644,260" fill="${treeMid}"${stroke}/>
          ${isRiso ? `<rect x="0" y="120" width="640" height="160" fill="url(#ks-riso-dots-${uid})" opacity="0.32"/>` : ''}
        </g>
        <!-- Hanging campfire lanterns & fireflies -->
        <path d="M40 38 Q320 92 600 38" fill="none" stroke="${isSketch ? SKETCH.ink : '#5B4636'}" stroke-width="1.8" opacity="0.72"/>
        <circle cx="152" cy="59" r="6" fill="${glow}"/><circle cx="320" cy="65" r="7" fill="${glow}"/><circle cx="488" cy="59" r="6" fill="${glow}"/>
        <g fill="${glow}" opacity="${isSketch ? '0.65' : '0.85'}">
          <circle cx="204" cy="118" r="2.6"/><circle cx="254" cy="144" r="2"/><circle cx="394" cy="112" r="2.8"/><circle cx="436" cy="148" r="2.2"/><circle cx="118" cy="156" r="2"/>
        </g>
      </g>
    `;
  }

  if (backdrop === 'observatory') {
    const skyTop = isSketch ? m(SKETCH.paper, '#EDEDEA') : isRiso ? m(RISO.indigo, '#101118') : m(isPixel ? '#0E1933' : '#091124', '#0F1014');
    const skyBot = isSketch ? m(SKETCH.shade, '#DFDFDA') : isRiso ? m(RISO.cobaltDeep, '#1F2029') : m('#152445', '#1C1D24');
    const rib = isSketch ? SKETCH.ink : isRiso ? RISO.paperLight : m('#385385', '#3F414B');
    const starCol = isSketch ? SKETCH.ink : isRiso ? RISO.marigold : m('#7DD3FC', '#E4E4E7');
    const planet = isSketch ? m(SKETCH.hlCyan, '#D4D4D8') : isRiso ? m(RISO.coral, '#71717A') : m('#38E8FF', '#A1A1AA');

    return `
      <g class="ks-backdrop-layer">
        <defs><linearGradient id="ks-obs-sky-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${skyTop}"/><stop offset="100%" stop-color="${skyBot}"/></linearGradient></defs>
        <rect x="0" y="0" width="640" height="340" fill="${isPixel ? skyTop : `url(#ks-obs-sky-${uid})`}"/>
        ${isPixel ? `<rect x="0" y="136" width="640" height="16" fill="url(#ks-px-dither-${uid})"/><rect x="0" y="152" width="640" height="188" fill="${skyBot}"/>` : ''}
        ${isSketch ? `<rect x="0" y="0" width="640" height="340" fill="url(#ks-sk-dots-${uid})"/>` : ''}
        <!-- Observatory dome ribs -->
        <g fill="none" stroke="${rib}" stroke-width="${isPixel ? 4 : 3.2}" opacity="${isSketch ? '0.65' : '0.8'}">
          <path d="M52 252 A270 220 0 0 1 588 252"/>
          <path d="M148 252 Q216 92 320 34 Q424 92 492 252"/>
          <path d="M98 158 H542"/>
        </g>
        <!-- Ringed planet & constellation -->
        <g${fSm}>
          <circle cx="446" cy="90" r="24" fill="${planet}" opacity="${isSketch ? '0.75' : '0.86'}"${stroke}/>
          <ellipse cx="446" cy="91" rx="42" ry="9" fill="none" stroke="${isRiso ? RISO.marigold : isSketch ? SKETCH.ink : m('#FDE68A', '#D4D4D8')}" stroke-width="2.4" transform="rotate(-14 446 91)"/>
          <path d="M188 92 L226 68 L272 86 L312 58 L346 84" fill="none" stroke="${starCol}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.72"/>
          <g fill="${starCol}">
            <circle cx="188" cy="92" r="3"/><circle cx="226" cy="68" r="3.4"/><circle cx="272" cy="86" r="2.6"/><circle cx="312" cy="58" r="3.6"/><circle cx="346" cy="84" r="2.8"/>
            <circle cx="144" cy="62" r="1.8"/><circle cx="520" cy="64" r="2.2"/><circle cx="386" cy="52" r="1.8"/>
          </g>
        </g>
        <!-- Brass telescope silhouette (left) -->
        <g${fMd}>
          <path d="M74 236 L102 174 L126 236" fill="none" stroke="${rib}" stroke-width="4.5" stroke-linecap="round"/>
          <rect x="64" y="138" width="96" height="22" rx="${isPixel ? 0 : 6}" fill="${isSketch ? m(SKETCH.hlYellow, '#D4D4D8') : isRiso ? m(RISO.marigold, '#52525B') : m('#C58F4B', '#52525B')}" transform="rotate(-24 102 152)"${stroke}/>
        </g>
      </g>
    `;
  }

  // Default: Classic Studio
  const wallTop = isSketch ? m(SKETCH.paper, '#EDEDEA') : isRiso ? m(RISO.cobaltDeep, '#171820') : m(isPixel ? '#25214C' : isPaper ? '#2C233E' : isClay ? '#28245B' : '#17133A', '#131418');
  const wallBot = isSketch ? m(SKETCH.shade, '#E0E0DB') : isRiso ? m(RISO.cobaltMid, '#252732') : m(isPixel ? '#322C66' : '#221C54', '#1C1D24');
  const archCol = isSketch ? m('#EFE7D7', '#DCDCD7') : isRiso ? m('#24388C', '#22242F') : m('#2C2468', '#22232B');
  const slatCol = isSketch ? m('#E2D8C4', '#D4D4CE') : isRiso ? m(RISO.indigo, '#121318') : m('#422536', '#26272F');
  const shelfCol = isSketch ? m('#DDD2BE', '#CCCCCC') : isRiso ? m(RISO.indigo, '#18181B') : m('#6C3748', '#2D2E36');
  const plantCol = isSketch ? m(SKETCH.hlMint, '#D4D4D8') : isRiso ? m(RISO.marigold, '#A1A1AA') : m('#38B287', '#52525B');
  const neonText = isSketch ? SKETCH.ink : isRiso ? m(RISO.coral, '#EF4444') : m('#FF5C8A', '#EF4444');
  const neonRim = isSketch ? SKETCH.ink : isRiso ? RISO.paperLight : m('#7DD3FC', '#D4D4D8');

  return `
    <g class="ks-backdrop-layer">
      <defs><linearGradient id="ks-stu-wall-${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${wallTop}"/><stop offset="100%" stop-color="${wallBot}"/></linearGradient></defs>
      <rect x="0" y="0" width="640" height="340" fill="${isPixel ? wallTop : `url(#ks-stu-wall-${uid})`}"/>
      ${isPixel ? `<rect x="0" y="132" width="640" height="16" fill="url(#ks-px-dither-${uid})"/><rect x="0" y="148" width="640" height="192" fill="${wallBot}"/>` : ''}
      ${isSketch ? `<rect x="0" y="0" width="640" height="340" fill="url(#ks-sk-dots-${uid})"/><line x1="60" y1="0" x2="60" y2="340" stroke="${m(SKETCH.margin, '#A1A1AA')}" stroke-width="1.5" opacity="0.48"/>` : ''}
      <!-- Acoustic wood slats left & right -->
      <g fill="${slatCol}" opacity="${isSketch ? '0.85' : '0.92'}"${stroke}>
        <rect x="14" y="18" width="12" height="226" rx="${isPixel ? 0 : 2}"/>
        <rect x="34" y="18" width="12" height="226" rx="${isPixel ? 0 : 2}"/>
        <rect x="54" y="18" width="12" height="226" rx="${isPixel ? 0 : 2}"/>
        <rect x="574" y="18" width="12" height="226" rx="${isPixel ? 0 : 2}"/>
        <rect x="594" y="18" width="12" height="226" rx="${isPixel ? 0 : 2}"/>
        <rect x="614" y="18" width="12" height="226" rx="${isPixel ? 0 : 2}"/>
      </g>
      <!-- Center studio arch -->
      <g${fMd}>
        <path d="M138 256 V118 A182 88 0 0 1 502 118 V256 Z" fill="${archCol}"${stroke}/>
        ${isRiso ? `<path d="M138 256 V118 A182 88 0 0 1 502 118 V256 Z" fill="url(#ks-riso-dots-${uid})" opacity="0.38"/>` : ''}
        ${isSketch ? `<path d="M138 256 V118 A182 88 0 0 1 502 118 V256 Z" fill="url(#ks-sk-hatch-${uid})" opacity="0.32"/>` : ''}
      </g>
      <!-- Neon ON AIR sign -->
      <g${!reducedMotion && artStyle === 'editorial-vector' ? ` filter="url(#ks-ed-glow-${uid})"` : fSm}>
        <rect x="256" y="42" width="128" height="36" rx="${isPixel ? 0 : 9}" fill="${isSketch ? m(SKETCH.hlCoral, '#DCDCD7') : isRiso ? RISO.indigo : m('#120E2E', '#141418')}" stroke="${neonRim}" stroke-width="2.2"/>
        <circle cx="277" cy="60" r="4.5" fill="${neonText}"/>
        <text x="328" y="65" text-anchor="middle" fill="${neonText}" font-family="IBM Plex Mono, monospace" font-size="14" font-weight="700" letter-spacing="2.2">ON AIR</text>
      </g>
      <!-- Floating studio shelf + plant (left) & acoustic panel (right) -->
      <g${fSm}>
        <rect x="86" y="138" width="84" height="9" rx="${isPixel ? 0 : 3}" fill="${shelfCol}"${stroke}/>
        <rect x="108" y="114" width="22" height="24" rx="${isPixel ? 0 : 4}" fill="${isRiso ? RISO.coral : isSketch ? m(SKETCH.hlCoral, '#D4D4D8') : m('#C45D44', '#52525B')}"${stroke}/>
        <path d="M119 114 C104 96 96 104 108 114 M119 114 C122 90 136 94 126 114 M119 114 C134 102 142 110 128 114" fill="${plantCol}"${stroke}/>
        <rect x="476" y="96" width="76" height="54" rx="${isPixel ? 0 : 6}" fill="${shelfCol}" opacity="0.72"${stroke}/>
        <path d="M490 124 h10 v-12 h10 v22 h10 v-28 h10 v18 h10" fill="none" stroke="${neonRim}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>
  `;
}

function renderHost({ uid, hostKey, cx, baseY, scale, castStyle, artStyle, isSpeaking, reducedMotion }) {
  const isNoir = castStyle === 'noir';
  const isRiso = artStyle === 'risograph';
  const isPaper = artStyle === 'paper-cutout';
  const isClay = artStyle === 'claymation';
  const isPixel = artStyle === 'pixel-art';
  const isSketch = artStyle === 'sketchbook';

  const hostMeta = HOST_LINES[hostKey] || HOST_LINES.maya;
  const noirPin = hostMeta.color;

  // Base palettes per host
  const skinRaw = hostKey === 'maya' ? '#F3CCB0' : hostKey === 'leo' ? '#E8B892' : '#D9A882';
  const hairRaw = hostKey === 'maya' ? '#251D30' : hostKey === 'leo' ? '#33221A' : '#1E242B';
  const outfitRaw = hostKey === 'maya' ? '#2D68D0' : hostKey === 'leo' ? '#E8831C' : '#178362';
  const outfitHiRaw = hostKey === 'maya' ? '#5E98F7' : hostKey === 'leo' ? '#FBB24C' : '#3FD09E';

  const skin = isSketch ? '#FFFFFF'
    : isNoir ? '#D4D4D8'
    : isRiso ? RISO.paperLight
    : skinRaw;

  const hair = isSketch ? SKETCH.ink
    : isNoir ? '#18181B'
    : isRiso ? RISO.indigo
    : hairRaw;

  const outfit = isSketch
    ? (hostKey === 'maya' ? SKETCH.hlCyan : hostKey === 'leo' ? SKETCH.hlYellow : SKETCH.hlMint)
    : isNoir ? '#27272A'
    : isRiso ? (hostKey === 'maya' ? RISO.cobaltMid : hostKey === 'leo' ? RISO.coral : RISO.teal)
    : outfitRaw;

  const accent = isSketch
    ? (hostKey === 'maya' ? SKETCH.hlCoral : hostKey === 'leo' ? SKETCH.hlYellow : SKETCH.hlMint)
    : isNoir ? noirPin
    : isRiso ? (hostKey === 'leo' ? RISO.marigold : RISO.coral)
    : outfitHiRaw;

  const strokeAttr = isSketch
    ? ` stroke="${SKETCH.ink}" stroke-width="2.4" stroke-linejoin="round"`
    : isPixel
      ? ' stroke="#101016" stroke-width="2.6"'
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

  // Build head/cast details inside local 120x150 coordinate box centered at x=0, bottom y=0 (desk at y=0)
  let castBack = '';
  let headMarkup = '';
  let faceMarkup = '';
  let outfitDetail = '';

  if (castStyle === 'robot') {
    const bodyCol = isSketch ? '#FFFFFF' : isNoir ? '#3F3F46' : isRiso ? RISO.paper : '#CBD5E1';
    const visorCol = isSketch ? SKETCH.ink : '#0F172A';
    const ledCol = isSketch ? SKETCH.hlCyan : isNoir ? noirPin : (isRiso ? RISO.coral : accent);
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
      <circle cx="-6" cy="-36" r="3" fill="${ledCol}"/><circle cx="6" cy="-36" r="3" fill="${ledCol}"/>
    `;
  } else if (castStyle === 'pets') {
    const furCol = isSketch ? '#FFFFFF'
      : isNoir ? '#D4D4D8'
      : isRiso ? RISO.paperLight
      : (hostKey === 'maya' ? '#E9C398' : hostKey === 'leo' ? '#F4A95B' : '#F3ECE2');
    const earInner = isSketch ? SKETCH.hlCoral : isNoir ? '#52525B' : (isRiso ? RISO.coral : '#F7A8B8');
    if (hostKey === 'maya') {
      // Floppy puppy ears
      castBack = `
        <ellipse cx="-34" cy="-76" rx="13" ry="26" fill="${isNoir ? '#3F3F46' : isRiso ? RISO.cobaltDeep : '#9D6B43'}" transform="rotate(14 -34 -76)"${strokeAttr}/>
        <ellipse cx="34" cy="-76" rx="13" ry="26" fill="${isNoir ? '#3F3F46' : isRiso ? RISO.cobaltDeep : '#9D6B43'}" transform="rotate(-14 34 -76)"${strokeAttr}/>
      `;
    } else if (hostKey === 'leo') {
      // Pointy cat ears
      castBack = `
        <polygon points="-32,-102 -24,-134 -6,-110" fill="${furCol}"${strokeAttr}/>
        <polygon points="32,-102 24,-134 6,-110" fill="${furCol}"${strokeAttr}/>
        <polygon points="-27,-105 -22,-125 -12,-110" fill="${earInner}"/>
        <polygon points="27,-105 22,-125 12,-110" fill="${earInner}"/>
      `;
    } else {
      // Tall bunny ears
      castBack = `
        <ellipse cx="-16" cy="-126" rx="10" ry="28" fill="${furCol}" transform="rotate(-8 -16 -126)"${strokeAttr}/>
        <ellipse cx="16" cy="-126" rx="10" ry="28" fill="${furCol}" transform="rotate(8 16 -126)"${strokeAttr}/>
        <ellipse cx="-16" cy="-126" rx="5" ry="18" fill="${earInner}" transform="rotate(-8 -16 -126)"/>
        <ellipse cx="16" cy="-126" rx="5" ry="18" fill="${earInner}" transform="rotate(8 16 -126)"/>
      `;
    }
    headMarkup = `<ellipse cx="0" cy="-84" rx="33" ry="30" fill="${furCol}"${strokeAttr}/>`;
    faceMarkup = `
      <ellipse cx="0" cy="-72" rx="14" ry="10" fill="#FFF8EE" opacity="0.82"/>
      <circle cx="-12" cy="-88" r="4.2" fill="#18181B"/><circle cx="12" cy="-88" r="4.2" fill="#18181B"/>
      <circle cx="-10.5" cy="-89.5" r="1.4" fill="#FFF"/><circle cx="13.5" cy="-89.5" r="1.4" fill="#FFF"/>
      <ellipse cx="0" cy="-77" rx="4.5" ry="3.2" fill="#231F2B"/>
      ${isSpeaking
        ? `<ellipse cx="0" cy="-68" rx="6" ry="5" fill="#7F1D1D"/>`
        : `<path d="M-6 -70 Q0 -65 6 -70" fill="none" stroke="#231F2B" stroke-width="2" stroke-linecap="round"/>`}
    `;
    outfitDetail = `<path d="M-26 -46 Q0 -38 26 -46" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`;
  } else {
    // Humanoid casts: classic, scholar, noir, astro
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

    // Cast headgear / accessories
    let accessory = '';
    if (castStyle === 'scholar') {
      accessory = hostKey === 'maya'
        ? `<g fill="none" stroke="${isSketch ? SKETCH.ink : '#F5BE58'}" stroke-width="2.2"><circle cx="-12" cy="-83" r="9"/><circle cx="12" cy="-83" r="9"/><line x1="-3" y1="-83" x2="3" y2="-83"/></g>`
        : `<g fill="none" stroke="${SKETCH.ink}" stroke-width="2.2"><rect x="-21" y="-90" width="17" height="13" rx="3"/><rect x="4" y="-90" width="17" height="13" rx="3"/><line x1="-4" y1="-84" x2="4" y2="-84"/></g>`;
      outfitDetail = `<polygon points="-10,-52 0,-36 10,-52" fill="#FFFFFF"/><polygon points="-3,-46 3,-46 5,-20 -5,-20" fill="${accent}"/>`;
    } else if (castStyle === 'noir') {
      accessory = `
        <path d="M-44 -106 Q0 -114 44 -106 L34 -102 Q0 -108 -34 -102 Z" fill="#111217"${strokeAttr}/>
        <path d="M-28 -106 L-20 -128 Q0 -132 20 -128 L28 -106 Z" fill="#1F2028"${strokeAttr}/>
        <path d="M-26 -110 H26" stroke="${noirPin}" stroke-width="3.5"/>
        <path d="M0 -114 A30 30 0 0 1 30 -84 V-80 A30 30 0 0 1 0 -54 Z" fill="#09090B" opacity="0.34"/>
      `;
      outfitDetail = `<polygon points="-16,-52 0,-28 16,-52" fill="#3F3F46"/><circle cx="14" cy="-34" r="4.5" fill="${noirPin}"/>`;
    } else if (castStyle === 'astro') {
      accessory = `
        <circle cx="0" cy="-86" r="42" fill="rgba(165,243,252,0.18)" stroke="${isSketch ? SKETCH.ink : '#E2E8F0'}" stroke-width="3.2"/>
        <path d="M-24 -112 A30 30 0 0 1 16 -114" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity="0.72"/>
        <rect x="-28" y="-52" width="56" height="9" rx="${r(4)}" fill="#94A3B8"${strokeAttr}/>
      `;
      outfitDetail = `<circle cx="14" cy="-30" r="6" fill="${accent}" stroke="#FFF" stroke-width="1.5"/>`;
    } else {
      // Classic studio headphones + collar detail
      accessory = `
        <path d="M-35 -84 A35 36 0 0 1 35 -84" fill="none" stroke="${isSketch ? SKETCH.ink : '#334155'}" stroke-width="4.5"/>
        <rect x="-39" y="-94" width="9" height="22" rx="${r(4)}" fill="${accent}"${strokeAttr}/>
        <rect x="30" y="-94" width="9" height="22" rx="${r(4)}" fill="${accent}"${strokeAttr}/>
      `;
      outfitDetail = `<path d="M-12 -52 L0 -40 L12 -52" fill="none" stroke="#FFFFFF" stroke-width="3" opacity="0.78"/>`;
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

  const bodyFill = castStyle === 'astro' && !isSketch && !isNoir ? '#E2E8F0' : outfit;
  const chairCol = isSketch ? '#E7DEC9' : isNoir ? '#18181B' : isRiso ? RISO.indigo : '#1B1932';
  const speakBob = isSpeaking && !reducedMotion ? ' class="ks-host-speaking"' : '';

  return `
    <g class="ks-host-actor" data-kuro-stage-host="${hostKey}" role="button" tabindex="0"
       aria-label="${esc(hostMeta.name)} (${esc(hostMeta.role)})${isSpeaking ? ', currently speaking' : ', click to spotlight'}"
       transform="translate(${cx} ${baseY}) scale(${scale})">
      ${isSpeaking ? `<ellipse cx="0" cy="-76" rx="64" ry="82" fill="url(#ks-speak-${uid})" pointer-events="none"/>` : ''}
      <g${speakBob}${filterAttr}>
        <!-- Studio chair back -->
        <rect x="-46" y="-92" width="92" height="88" rx="${r(18)}" fill="${chairCol}" opacity="0.82"${strokeAttr}/>
        ${castBack}
        <!-- Torso & shoulders -->
        <path d="M-46 0 L-40 -42 C-36 -54 -18 -56 0 -56 C18 -56 36 -54 40 -42 L46 0 Z" fill="${bodyFill}"${strokeAttr}/>
        ${isRiso ? `<path d="M-46 0 L-40 -42 C-36 -54 -18 -56 0 -56 C18 -56 36 -54 40 -42 L46 0 Z" fill="url(#ks-riso-coral-${uid})" opacity="0.34"/>` : ''}
        ${isClay ? `<path d="M-46 0 L-40 -42 C-36 -54 -18 -56 0 -56 C18 -56 36 -54 40 -42 L46 0 Z" fill="url(#ks-clay-hi-${uid})"/>` : ''}
        <!-- Neck -->
        <rect x="-8" y="-62" width="16" height="14" rx="${r(6)}" fill="${castStyle === 'robot' ? '#64748B' : skin}"/>
        ${outfitDetail}
        ${headMarkup}
        ${isClay ? `<ellipse cx="-8" cy="-94" rx="22" ry="18" fill="url(#ks-clay-hi-${uid})" pointer-events="none"/>` : ''}
        ${faceMarkup}
      </g>
      <!-- Desk condenser microphone -->
      <g pointer-events="none">
        <path d="M36 12 L26 -14 L18 -20" fill="none" stroke="${isSketch ? SKETCH.ink : '#475569'}" stroke-width="3.6" stroke-linecap="round"/>
        <rect x="11" y="-34" width="13" height="20" rx="${r(6)}" fill="${isSketch ? '#FFFFFF' : '#1E293B'}" stroke="${isSpeaking ? accent : '#64748B'}" stroke-width="2"/>
        ${isSpeaking ? `<circle cx="17.5" cy="-24" r="2.6" fill="${accent}"/>` : ''}
      </g>
      <!-- Nameplate chip -->
      <g transform="translate(0 28)">
        <rect x="-36" y="-11" width="72" height="21" rx="${r(10.5)}" fill="${isSpeaking ? (isNoir ? noirPin : hostMeta.color) : (isSketch ? '#FFFFFF' : '#111622')}" stroke="${isSpeaking ? '#FFFFFF' : (isSketch ? SKETCH.ink : '#334155')}" stroke-width="1.5"/>
        <text x="0" y="3.5" text-anchor="middle" fill="${isSpeaking ? '#FFFFFF' : (isSketch ? SKETCH.ink : '#E2E8F0')}" font-family="IBM Plex Sans, sans-serif" font-size="11" font-weight="700">${esc(hostMeta.name)}${isSpeaking ? ' ●' : ''}</text>
      </g>
    </g>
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
        { key: 'maya', cx: 146, scale: 0.94 },
        { key: 'sam', cx: 320, scale: 0.94 },
        { key: 'leo', cx: 494, scale: 0.94 },
      ]
    : [
        { key: 'maya', cx: 204, scale: 1.05 },
        { key: 'leo', cx: 436, scale: 1.05 },
      ];

  const deskTop = isSketch ? '#E6DEC9' : isNoir ? '#202127' : isRiso ? RISO.cobaltDeep : (backdrop === 'forest' ? '#36271D' : backdrop === 'observatory' ? '#1E2D4C' : '#53293A');
  const deskFront = isSketch ? '#D9CEB4' : isNoir ? '#14151A' : isRiso ? RISO.indigo : (backdrop === 'forest' ? '#241913' : backdrop === 'observatory' ? '#131E36' : '#381B27');
  const deskStroke = isSketch ? ` stroke="${SKETCH.ink}" stroke-width="2.2"` : isPixel ? ' stroke="#101016" stroke-width="2.6"' : isPaper ? ' stroke="rgba(255,250,240,0.45)" stroke-width="1.2"' : '';

  const hostsMarkup = hosts.map((h) => renderHost({
    uid,
    hostKey: h.key,
    cx: h.cx,
    baseY: 274,
    scale: h.scale,
    castStyle,
    artStyle,
    isSpeaking: h.key === activeSpeaker,
    reducedMotion,
  })).join('');

  // Style-specific finish overlays
  let finishOverlay = '';
  if (isRiso) {
    finishOverlay = `
      <rect x="0" y="0" width="640" height="340" fill="url(#ks-riso-paper-${uid})" pointer-events="none"/>
      <rect x="4" y="4" width="632" height="332" fill="none" stroke="${isNoir ? '#71717A' : RISO.coral}" stroke-width="1.5" stroke-dasharray="10 6" opacity="0.45" pointer-events="none"/>
    `;
  } else if (isPaper) {
    finishOverlay = `
      <rect x="0" y="0" width="640" height="340" fill="url(#ks-paper-grain-${uid})" pointer-events="none"/>
      <g opacity="0.34" pointer-events="none">
        <line x1="319" y1="0" x2="319" y2="340" stroke="#FFFFFF" stroke-width="1.4"/>
        <line x1="321" y1="0" x2="321" y2="340" stroke="#140D07" stroke-width="1.4"/>
      </g>
    `;
  } else if (isClay) {
    finishOverlay = `<rect x="0" y="0" width="640" height="340" fill="url(#ks-clay-grain-${uid})" pointer-events="none"/>`;
  } else if (isPixel) {
    finishOverlay = `<rect x="0" y="0" width="640" height="340" fill="url(#ks-px-grid-${uid})" pointer-events="none"/>`;
  } else if (!isSketch) {
    finishOverlay = `<rect x="0" y="0" width="640" height="340" fill="url(#ks-spot-${uid})" pointer-events="none"/>`;
  }

  const speakerInfo = HOST_LINES[activeSpeaker] || HOST_LINES.maya;
  const styleInfo = KURO_STUDIO_ART_STYLES[artStyle];
  const castInfo = KURO_STUDIO_CASTS[castStyle];
  const bgInfo = KURO_STUDIO_BACKDROPS[backdrop];

  containerEl.innerHTML = `
    <div class="kuro-studio-canvas-wrap" data-art="${artStyle}" data-cast="${castStyle}" data-backdrop="${backdrop}">
      <svg class="kuro-studio-svg" viewBox="0 0 640 340" role="img"
           aria-label="Kuro Studio preview: ${esc(styleInfo.title)} art style, ${esc(castInfo.title)} cast, ${esc(bgInfo.title)} backdrop with ${hostCount} hosts. ${esc(speakerInfo.name)} speaking."
           ${isPixel ? 'shape-rendering="crispEdges"' : ''}>
        ${buildDefs(uid, artStyle, isNoir, reducedMotion)}
        ${renderBackdrop(uid, backdrop, artStyle, castStyle, reducedMotion)}
        ${hostsMarkup}
        <!-- Podcast Studio Desk -->
        <g${!reducedMotion && isPaper ? ` filter="url(#ks-paper-md-${uid})"` : ''}>
          <rect x="0" y="266" width="640" height="16" fill="${deskTop}"${deskStroke}/>
          <rect x="0" y="282" width="640" height="58" fill="${deskFront}"${deskStroke}/>
          <line x1="20" y1="274" x2="620" y2="274" stroke="${isSketch ? SKETCH.ink : '#FFFFFF'}" stroke-width="1.2" opacity="0.16"/>
        </g>
        <!-- Top corner style badge -->
        <g pointer-events="none">
          <rect x="14" y="12" width="194" height="24" rx="${isPixel ? 0 : 12}" fill="${isSketch ? '#FFFFFF' : 'rgba(10,14,22,0.74)'}" stroke="${isSketch ? SKETCH.ink : 'rgba(255,255,255,0.2)'}" stroke-width="1.2"/>
          <text x="26" y="28" fill="${isSketch ? SKETCH.ink : '#F8FAFC'}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="700">${esc(styleInfo.title.toUpperCase())} · ${esc(castInfo.title.toUpperCase())}</text>
        </g>
        ${finishOverlay}
      </svg>
      <div class="kuro-studio-caption-bar">
        <span class="kuro-studio-speaker-dot" style="--dot-color:${speakerInfo.color}" aria-hidden="true"></span>
        <p class="kuro-studio-live-line"><strong>${esc(speakerInfo.name)}:</strong> ${esc(speakerInfo.line)}</p>
        <span class="kuro-studio-click-hint">Click a host</span>
      </div>
    </div>
  `;
}
