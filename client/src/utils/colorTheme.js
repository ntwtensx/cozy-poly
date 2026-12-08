export const AVATAR_EMOJIS = ['🦊', '🐱', '🐻', '🐰', '🐸', '🦉', '🐼', '🐝', '🐙', '🦋', '🌸', '☕'];

export const GRADIENT_PRESETS = [
  { name: 'Caramel Sunset', c1: '#D98A4E', c2: '#E85D75', angle: 135 },
  { name: 'Ocean Mint', c1: '#2A9D8F', c2: '#56CCF2', angle: 135 },
  { name: 'Lavender Dusk', c1: '#7E6BC4', c2: '#F093FB', angle: 135 },
  { name: 'Matcha Cream', c1: '#4E9F6E', c2: '#C5E17A', angle: 135 },
  { name: 'Golden Honey', c1: '#F2994A', c2: '#F2C94C', angle: 135 },
  { name: 'Berry Velvet', c1: '#B84A62', c2: '#7B4397', angle: 135 },
  { name: 'Sky Sakura', c1: '#FF9A9E', c2: '#8EC5FC', angle: 120 },
  { name: 'Midnight Aurora', c1: '#355C7D', c2: '#4ECDC4', angle: 145 }
];

export function buildGradient(c1 = '#D98A4E', c2 = '#E8B86D', angle = 135) {
  return `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;
}

export function getPlayerPaint(player, fallback = '#D98A4E') {
  if (!player) return fallback;
  if (player.avatarGradient) return player.avatarGradient;
  const c1 = player.avatarColor || fallback;
  const c2 = player.avatarColor2 || c1;
  const angle = typeof player.avatarAngle === 'number' ? player.avatarAngle : 135;
  return buildGradient(c1, c2, angle);
}

export function getTileOwnerPaint(tileState, fallback = '#D98A4E') {
  if (!tileState) return fallback;
  if (tileState.ownerGradient) return tileState.ownerGradient;
  const c1 = tileState.ownerColor || fallback;
  const c2 = tileState.ownerColor2 || c1;
  return buildGradient(c1, c2, 135);
}

export function randomHexColor() {
  const h = Math.floor(Math.random() * 360);
  const s = 62 + Math.floor(Math.random() * 24);
  const l = 52 + Math.floor(Math.random() * 14);
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n) => lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x) => Math.round(255 * x).toString(16).padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}