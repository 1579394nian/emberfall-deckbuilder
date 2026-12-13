// Original SVG creature art for Emberfall, drawn from simple shapes so the
// game ships no image files and every enemy reads at a glance. Each kind is
// a small scene in a 200x200 box, tinted by the enemy's hue.

function eyes(x1, x2, y, r = 7) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#fff"/>
    <circle cx="${x1}" cy="${y + 1}" r="${r * 0.5}" fill="#1a1023"/><circle cx="${x2}" cy="${y + 1}" r="${r * 0.5}" fill="#1a1023"/>`;
}

const SHAPES = {
  slime: (c, d) => `
    <path d="M30 168 Q22 84 100 62 Q178 84 170 168 Q100 184 30 168Z" fill="${c}"/>
    <path d="M48 150 Q46 100 84 84" stroke="${d}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".55"/>
    ${eyes(76, 124, 118)}
    <path d="M84 146 Q100 156 116 146" stroke="#1a1023" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  bat: (c, d) => `
    <path d="M96 92 L18 46 Q30 92 14 118 Q48 112 62 142 L92 116Z" fill="${d}"/>
    <path d="M104 92 L182 46 Q170 92 186 118 Q152 112 138 142 L108 116Z" fill="${d}"/>
    <ellipse cx="100" cy="112" rx="34" ry="42" fill="${c}"/>
    <path d="M76 78 L68 48 L92 66Z M124 78 L132 48 L108 66Z" fill="${c}"/>
    ${eyes(88, 112, 104, 6)}
    <path d="M90 128 L96 142 L102 128 L108 142 L114 128" fill="#fff"/>`,
  sprite: (c, d) => `
    <path d="M100 178 L92 118 L64 148 L78 104 L44 118 L72 82 L40 74 L80 58 L66 26 L96 50 L104 14 L114 50 L142 24 L128 58 L166 70 L132 84 L160 114 L126 102 L140 146 L110 118 L106 178Z" fill="${c}"/>
    <circle cx="100" cy="104" r="30" fill="${d}"/>
    ${eyes(89, 111, 100, 5.5)}
    <path d="M90 118 Q100 124 110 118" stroke="#1a1023" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  acolyte: (c, d) => `
    <path d="M52 182 L66 92 Q100 60 134 92 L148 182Z" fill="${d}"/>
    <path d="M100 22 Q142 52 136 104 Q100 84 64 104 Q58 52 100 22Z" fill="${c}"/>
    <ellipse cx="100" cy="88" rx="26" ry="30" fill="#241433"/>
    <circle cx="90" cy="86" r="4.5" fill="#ffd166"/><circle cx="110" cy="86" r="4.5" fill="#ffd166"/>
    <circle cx="100" cy="140" r="13" fill="none" stroke="#ffd166" stroke-width="5"/>
    <path d="M100 127 L100 153 M87 140 L113 140" stroke="#ffd166" stroke-width="4"/>`,
  golem: (c, d) => `
    <rect x="34" y="86" width="30" height="78" rx="12" fill="${d}"/>
    <rect x="136" y="86" width="30" height="78" rx="12" fill="${d}"/>
    <path d="M58 182 L62 84 Q100 66 138 84 L142 182Z" fill="${c}"/>
    <rect x="70" y="34" width="60" height="48" rx="10" fill="${c}"/>
    <circle cx="88" cy="56" r="6" fill="#ffb703"/><circle cx="112" cy="56" r="6" fill="#ffb703"/>
    <path d="M84 72 L116 72" stroke="#1a1023" stroke-width="5" stroke-linecap="round"/>
    <path d="M76 108 L96 128 L88 150 M124 104 L108 126" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="140" r="10" fill="#ffb703"/>`,
  brute: (c, d) => `
    <path d="M44 182 L54 104 Q100 78 146 104 L156 182Z" fill="${c}"/>
    <circle cx="100" cy="72" r="38" fill="${c}"/>
    <path d="M64 52 Q100 22 136 52 L130 66 Q100 44 70 66Z" fill="${d}"/>
    ${eyes(86, 114, 70, 6)}
    <path d="M78 96 Q100 86 122 96 L116 108 L106 98 L96 108 L86 98Z" fill="#fff"/>
    <path d="M40 120 Q18 142 30 168 M160 120 Q182 142 170 168" stroke="${c}" stroke-width="22" fill="none" stroke-linecap="round"/>`,
  warden: (c, d) => `
    <path d="M58 182 L66 96 L100 82 L134 96 L142 182Z" fill="${d}"/>
    <path d="M66 96 L100 82 L134 96 L128 140 L100 128 L72 140Z" fill="${c}"/>
    <path d="M72 78 L76 34 Q100 22 124 34 L128 78 Q100 92 72 78Z" fill="${c}"/>
    <rect x="80" y="52" width="40" height="9" rx="4" fill="#ffd166"/>
    <path d="M100 20 L100 44" stroke="#ffd166" stroke-width="7" stroke-linecap="round"/>
    <path d="M44 182 L52 108 L66 108 L62 182Z M156 182 L148 108 L134 108 L138 182Z" fill="${c}"/>
    <circle cx="100" cy="112" r="11" fill="#ffd166"/>`,
  chef: (c, d) => `
    <path d="M46 182 L58 112 Q100 92 142 112 L154 182Z" fill="#f4f1de"/>
    <circle cx="100" cy="82" r="36" fill="${c}"/>
    <path d="M62 62 Q58 24 86 30 Q92 12 108 24 Q136 16 138 52 Q140 68 124 66 L76 66 Q62 72 62 62Z" fill="#fff"/>
    ${eyes(87, 113, 80, 5.5)}
    <path d="M80 102 Q100 94 120 102" stroke="#1a1023" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M148 128 L178 96 L188 108 L162 146Z" fill="#c9ced6"/>
    <circle cx="100" cy="140" r="6" fill="${d}"/><circle cx="100" cy="160" r="6" fill="${d}"/>`,
  king: (c, d) => `
    <path d="M40 186 L58 104 L100 88 L142 104 L160 186Z" fill="${d}"/>
    <path d="M58 104 L100 88 L142 104 L134 152 L100 138 L66 152Z" fill="${c}"/>
    <ellipse cx="100" cy="66" rx="30" ry="34" fill="#e8dcc8"/>
    <path d="M68 44 L76 12 L92 34 L100 6 L110 34 L126 12 L133 44 Q100 56 68 44Z" fill="#ffb703"/>
    <circle cx="89" cy="64" r="5" fill="#ff5714"/><circle cx="111" cy="64" r="5" fill="#ff5714"/>
    <path d="M84 88 Q100 80 116 88" stroke="#5a4632" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M78 100 Q100 122 122 100 L116 128 Q100 116 84 128Z" fill="#9a8c7a"/>
    <circle cx="100" cy="124" r="12" fill="#ff5714"/>
    <path d="M34 186 L44 118 M166 186 L156 118" stroke="${c}" stroke-width="16" stroke-linecap="round"/>`,
  hero: (c, d) => `
    <path d="M54 186 L64 108 Q100 88 136 108 L146 186Z" fill="${d}"/>
    <path d="M64 108 Q100 88 136 108 L130 146 Q100 132 70 146Z" fill="${c}"/>
    <circle cx="100" cy="70" r="32" fill="#f2c99b"/>
    <path d="M66 66 Q68 30 100 30 Q132 30 134 66 Q118 48 100 52 Q82 48 66 66Z" fill="#5a3421"/>
    ${eyes(88, 112, 70, 5.5)}
    <path d="M90 88 Q100 94 110 88" stroke="#1a1023" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M140 150 L172 96 L182 104 L154 160Z" fill="#c9ced6"/>
    <rect x="132" y="146" width="24" height="9" rx="4" transform="rotate(48 144 150)" fill="#8a5a2b"/>
    <circle cx="100" cy="122" r="10" fill="#ff8c42"/>`,
};

/** Inline SVG for a creature kind, tinted by hue. */
export function creatureArt(kind, hue = 200) {
  const c = `hsl(${hue} 55% 52%)`;
  const d = `hsl(${hue} 60% 34%)`;
  const shape = SHAPES[kind] || SHAPES.slime;
  return `<svg viewBox="0 0 200 200" class="creature" aria-hidden="true">${shape(c, d)}</svg>`;
}

export const ROOM_ICONS = {
  battle: '⚔️', elite: '💀', rest: '🔥', shop: '🛒', event: '❓', boss: '👑',
};
export const ROOM_NAMES = {
  battle: 'Battle', elite: 'Elite', rest: 'Rest Site', shop: 'Shop', event: 'Event', boss: 'The Ashen King',
};
