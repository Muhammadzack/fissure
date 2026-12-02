// Rendering only. Every value here comes from the arena's public snapshot
// (/api/state), so nothing in this file can reveal a sealed node.
//
// The stage at the top is drawn like a manga panel: four anime faces whose mood
// follows the game (calm, wary, shock, exiled), speed lines, sound-effect
// katakana, and a screen flash when the graph does something violent. The
// testimonies play one at a time, like a scene, instead of all firing at once.

const $ = (id) => document.getElementById(id);

const JP_NAMES = ['モングース7', 'ヴェスパー', 'キルン', 'オラクル9'];

// Four hand-drawn anime busts, one per seat, each with its own resting
// expression: Mongoose-7 cool and sure of the log, Vesper smiling with her
// eyes closed, Kiln grim behind his goggles, Oracle-9 wide-eyed under his
// halo. The game's moods swap eyes, brows and mouth on that same face, so a
// seat always looks like itself, whatever it is going through.
const GLOW = ['#b8f45c', '#d9a0ff', '#ffb86b', '#58d6ff'];

const IRIS = [
  ['#274a2b', '#4fae52', '#a8e88a'],
  ['#5c3a12', '#e89a2f', '#ffd98a'],
  ['#5a2a10', '#e0742a', '#ffc07a'],
  ['#1d4a5e', '#4db6d8', '#a8ecff'],
];

const HAIR = [
  { hair: '#3d5f92', dark: '#263c5e', light: '#8fb0dd', jacket: '#16233a' },
  { hair: '#b18ae0', dark: '#7a5aa8', light: '#e2ccff', jacket: '#2a1e33' },
  { hair: '#c96a2a', dark: '#7d3c12', light: '#f0a468', jacket: '#2e1c10' },
  { hair: '#2f6d78', dark: '#1a464e', light: '#7fc9d6', jacket: '#10262c' },
];

// open-eye geometry for the seats whose calm face is not already special
const NUM = { top: 3.4, bot: 4.2, r: 3.0, lash: 3 };

const SEAT_ART = [
  { // 0 · MONGOOSE-7 — analyst, trusts the instrument log
    eye: { top: 3.4, bot: 4.2, r: 3.0, lash: 3 },
    brow: 'M35.5 43.6 L45.5 42.6 M64.5 43.6 L54.5 42.6',
    mouth: 'M45.5 66.4 Q50.5 68.6 55 65.4',
    back: 'M25 62 C21 30 36 14 50 14 C64 14 79 30 75 62 C75 70 70 75 65 78 L35 78 C30 75 25 70 25 62 Z',
    bangs: 'M30.5 46 C29.5 26 38 18.5 50 18.5 C62 18.5 70.5 26 69.5 46 L66 36.5 L61.5 45 L57 33.5 L51.5 43.5 L46.5 33 L42 44 L37 34.5 L33.5 43.5 Z',
    sides: 'M30.5 42 C29 52 29.6 60 32 66 L37.5 63.5 C35.5 57 35 49 35.5 42 Z M69.5 42 C71 52 70.4 60 68 66 L62.5 63.5 C64.5 57 65 49 64.5 42 Z',
    sheen: 'M38.5 25.5 C44 21 56 21 61.5 25.5',
    extraBack: '',
    extra:
      '<path d="M30 33.5 C38 30.4 50 29.4 58 33" stroke="#22262c" stroke-width="2.6" stroke-linecap="round" fill="none"/>' +
      '<circle cx="59.2" cy="53.4" r="8.4" fill="#9be15d" fill-opacity=".06" stroke="#9be15d" stroke-width="1.7"/>' +
      '<path d="M55.4 46.6 A8.4 8.4 0 0 1 65.4 49.6" fill="none" stroke="#eaffc9" stroke-width="1" opacity=".8"/>' +
      '<path d="M66.8 58.8 C70.6 62 72 66 70.2 70.4" fill="none" stroke="#9be15d" stroke-width="1" opacity=".6" stroke-dasharray="1.6 2.2"/>',
  },
  { // 1 · VESPER — diplomat, keeps the room talking
    eye: 'closed',
    brow: 'M36 44 Q41 41.6 46 43.2 M64 44 Q59 41.6 54 43.2',
    mouth: 'M44.5 65.6 Q50 69.6 55.5 65.6',
    back: 'M23 64 C19 28 36 13 50 13 C64 13 81 28 77 64 C78 76 76 86 72 93 L60 96 C64 86 66 76 65.5 66 L34.5 66 C34 76 36 86 40 96 L28 93 C24 86 22 76 23 64 Z',
    bangs: 'M31.5 47 C30 27 39 19 50 19 C52.5 19 54.5 19.4 56.5 20.4 C48 23.5 45.5 32 45 47 Z M68.5 47 C70 27 61 19 50 19 C47.5 19 45.5 19.4 43.5 20.4 C52 23.5 54.5 32 55 47 Z',
    sides: 'M31.5 40 C28 56 28.5 72 25.5 90 L38.5 93 C35.5 78 36.5 62 37.5 44 Z M68.5 40 C72 56 71.5 72 74.5 90 L61.5 93 C64.5 78 63.5 62 62.5 44 Z',
    sheen: 'M40 25 C45 21.5 55 21.5 60 25',
    extraBack: '',
    extra:
      '<path d="M45.5 19 C41 8.5 33.5 4.5 27 7 C33.5 7.5 38 12 41 19 Z" fill="#c9a7ef"/>' +
      '<circle cx="27.8" cy="7.4" r="1.7" fill="#e2ccff"/>' +
      '<path d="M54.5 19 C59 8.5 66.5 4.5 73 7 C66.5 7.5 62 12 59 19 Z" fill="#c9a7ef"/>' +
      '<circle cx="72.2" cy="7.4" r="1.7" fill="#e2ccff"/>' +
      '<circle cx="66" cy="52" r="1.8" fill="#ffd98a"/>' +
      '<circle cx="69.4" cy="49.8" r="1.1" fill="#ffd98a"/>',
  },
  { // 2 · KILN — engineer, names names early
    eye: { top: 2.6, bot: 3.4, r: 2.7, lash: 1.9, lashW: 2.6 },
    brow: 'M35.5 42.4 L45.5 44.8 M64.5 42.4 L54.5 44.8',
    mouth: 'M45.5 67 Q50 65.6 54.5 67',
    back: 'M28 58 C26 30 38 16 50 16 C62 16 74 30 72 58 C72 66 68 71 63 74 L37 74 C32 71 28 66 28 58 Z',
    bangs: 'M31 40 C30.5 25 38 17.5 50 17.5 C62 17.5 69.5 25 69 40 C66 32.5 60 29 50 29 C40 29 34 32.5 31 40 Z M33.5 28 L38.5 18 L43 24.5 L48.5 16 L53.5 24.5 L58.5 18 L66.5 27.5 C61 22.5 55.5 20.5 50 20.5 C44 20.5 38.5 22.5 33.5 28 Z',
    sides: 'M30.5 40 C29.8 47 30.2 53 31.6 58 L35.6 56.5 C34.4 51 34.2 45.5 34.6 40 Z M69.5 40 C70.2 47 69.8 53 68.4 58 L64.4 56.5 C65.6 51 65.8 45.5 65.4 40 Z',
    sheen: 'M39 22.5 C45 19.8 55 19.8 61 22.5',
    extraBack: '',
    extra:
      '<path d="M32.5 31 C40 27 60 27 67.5 31" stroke="#2b2119" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
      '<rect x="38.5" y="24.5" width="9.5" height="7" rx="3" fill="#1a2530" stroke="#ffb86b" stroke-width="1.4"/>' +
      '<rect x="52" y="24.5" width="9.5" height="7" rx="3" fill="#1a2530" stroke="#ffb86b" stroke-width="1.4"/>' +
      '<circle cx="41.5" cy="27.5" r=".9" fill="#fff" opacity=".8"/>' +
      '<circle cx="55" cy="27.5" r=".9" fill="#fff" opacity=".8"/>',
  },
  { // 3 · ORACLE-9 — statistician, distrusts every report
    eye: { top: 4.4, bot: 4.9, r: 3.3, lash: 3.4, dbl: true },
    brow: 'M35.8 42 Q41 40.2 46.2 42 M64.2 42 Q59 40.2 53.8 42',
    mouth: 'M46.5 66.8 L53.5 66.8',
    back: 'M26 62 C23 28 37 14 50 14 C63 14 77 28 74 62 C74 74 68 80 60 82 L40 82 C32 80 26 74 26 62 Z',
    bangs: 'M30.5 46 C29.5 25 38 18 50 18 C62 18 70.5 25 69.5 46 L69.5 47.5 L64 44.8 L59.5 47 L54.5 44.6 L50 47 L45.5 44.6 L40.5 47 L36 44.8 L30.5 47.5 Z',
    sides: 'M29.5 40 C27.8 54 28.6 64 32.5 71 L40.5 68.5 C37 61 36.4 50 37 40 Z M70.5 40 C72.2 54 71.4 64 67.5 71 L59.5 68.5 C63 61 63.6 50 63 40 Z',
    sheen: 'M39 24 C45 20.5 55 20.5 61 24',
    extraBack:
      '<ellipse cx="50" cy="22.5" rx="27" ry="7.5" fill="none" stroke="#58d6ff" stroke-width="1.5" opacity=".75" transform="rotate(-10 50 22.5)"/>' +
      '<circle cx="24.5" cy="27.5" r="1.6" fill="#58d6ff"/>',
    extra:
      '<path d="M35.5 20.5 L36.6 23.2 L39.5 24 L36.6 24.9 L35.5 27.6 L34.4 24.9 L31.5 24 L34.4 23.2 Z" fill="#a8ecff"/>',
  },
];

function eyeOpen(cx, gid, o) {
  const dx = cx < 50 ? -1 : 1;
  const iris = o.iris || 'url(#' + gid + ')';
  return (
    '<path d="M' + (cx - 4.8) + ' 53 Q' + cx + ' ' + (53 - o.top) + ' ' + (cx + 4.8) + ' 53 Q' + cx + ' ' + (53 + o.bot) + ' ' + (cx - 4.8) + ' 53 Z" fill="#fdfaf7"/>' +
    '<circle cx="' + cx + '" cy="53.6" r="' + o.r + '" fill="' + iris + '"' + (o.iris ? ' stroke="#ff8080" stroke-width=".7"' : '') + '/>' +
    '<circle cx="' + cx + '" cy="53.6" r="' + (o.r * 0.48).toFixed(2) + '" fill="#1b1216"/>' +
    '<circle cx="' + (cx - o.r * 0.38).toFixed(2) + '" cy="52.3" r="' + (o.r * 0.34).toFixed(2) + '" fill="#fff" opacity=".95"/>' +
    '<circle cx="' + (cx + o.r * 0.45).toFixed(2) + '" cy="55.2" r="' + (o.r * 0.17).toFixed(2) + '" fill="#fff" opacity=".8"/>' +
    (o.dbl ? '<circle cx="' + (cx + o.r * 0.25).toFixed(2) + '" cy="51.9" r="' + (o.r * 0.22).toFixed(2) + '" fill="#fff" opacity=".75"/>' : '') +
    '<path d="M' + (cx - 5) + ' 50.2 Q' + cx + ' ' + (50.2 - o.lash) + ' ' + (cx + 5) + ' 50.2" fill="none" stroke="#241d20" stroke-width="' + (o.lashW || 2.4) + '" stroke-linecap="round"/>' +
    '<path d="M' + (cx + dx * 4.4) + ' 50.4 L' + (cx + dx * 6.6) + ' 49.3 L' + (cx + dx * 4.2) + ' 52.1 Z" fill="#241d20"/>' +
    '<path d="M' + (cx - 3.4) + ' 57.1 Q' + cx + ' 58 ' + (cx + 3.4) + ' 57.1" fill="none" stroke="rgba(90,40,40,.35)" stroke-width=".9"/>'
  );
}

function eyeClosed(cx) {
  const dx = cx < 50 ? -1 : 1;
  return (
    '<path d="M' + (cx - 4.5) + ' 53.4 Q' + cx + ' 49.6 ' + (cx + 4.5) + ' 53.4" fill="none" stroke="#241d20" stroke-width="2.4" stroke-linecap="round"/>' +
    '<path d="M' + (cx + dx * 4.5) + ' 53.4 L' + (cx + dx * 6) + ' 52.4" stroke="#241d20" stroke-width="1.6" stroke-linecap="round"/>'
  );
}

function eyeWary(cx, gid, skin, o) {
  return (
    eyeOpen(cx, gid, o) +
    '<path d="M' + (cx - 5.2) + ' 47.5 L' + (cx + 5.2) + ' 47.5 L' + (cx + 5.2) + ' 51.7 Q' + cx + ' 50.3 ' + (cx - 5.2) + ' 51.7 Z" fill="' + skin + '"/>' +
    '<path d="M' + (cx - 5) + ' 51.7 Q' + cx + ' 50.3 ' + (cx + 5) + ' 51.7" fill="none" stroke="#241d20" stroke-width="2.1" stroke-linecap="round"/>'
  );
}

function eyeShock(cx, gid, irisColor) {
  const iris = irisColor || 'url(#' + gid + ')';
  return (
    '<path d="M' + (cx - 5) + ' 53 Q' + cx + ' 47.2 ' + (cx + 5) + ' 53 Q' + cx + ' 59.2 ' + (cx - 5) + ' 53 Z" fill="#fdfaf7"/>' +
    '<circle cx="' + cx + '" cy="53.4" r="2.1" fill="' + iris + '"' + (irisColor ? ' stroke="#ff8080" stroke-width=".6"' : '') + '/>' +
    '<circle cx="' + cx + '" cy="53.4" r="1" fill="#1b1216"/>' +
    '<circle cx="' + (cx - 0.8) + '" cy="52.6" r="0.75" fill="#fff" opacity=".95"/>' +
    '<path d="M' + (cx - 5) + ' 49 Q' + cx + ' 45.2 ' + (cx + 5) + ' 49" fill="none" stroke="#241d20" stroke-width="2" stroke-linecap="round"/>'
  );
}

function eyeExiled(cx) {
  const dx = cx < 50 ? -1 : 1;
  return (
    '<path d="M' + (cx - 4.4) + ' 51.8 Q' + cx + ' 55.4 ' + (cx + 4.4) + ' 51.8" fill="none" stroke="#5d6873" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M' + (cx + dx * 4.4) + ' 51.8 L' + (cx + dx * 5.8) + ' 50.9" stroke="#5d6873" stroke-width="1.4" stroke-linecap="round"/>'
  );
}

function animePortrait(seat) {
  const A = SEAT_ART[seat];
  const H = HAIR[seat];
  const gid = 'ir' + seat;
  const skin = '#ffe4d2';
  const shade = '#f0c2a8';
  const blush = seat === 1 ? '.4' : '.26';
  const open = A.eye === 'closed' ? NUM : A.eye;
  const eye = A.eye === 'closed'
    ? eyeClosed(41) + eyeClosed(59)
    : eyeOpen(41, gid, open) + eyeOpen(59, gid, open);
  const wary = eyeWary(41, gid, skin, open) + eyeWary(59, gid, skin, open);
  return (
    '<svg class="p-svg" viewBox="0 0 100 112" role="img" aria-label="agent portrait">' +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="' + IRIS[seat][0] + '"/>' +
    '<stop offset=".55" stop-color="' + IRIS[seat][1] + '"/>' +
    '<stop offset="1" stop-color="' + IRIS[seat][2] + '"/>' +
    '</linearGradient></defs>' +
    '<path d="' + A.back + '" fill="' + H.hair + '"/>' +
    A.extraBack +
    '<path d="M44.5 70.5 L44.5 81.5 Q50 85.5 55.5 81.5 L55.5 70.5 Z" fill="' + skin + '"/>' +
    '<path d="M44.5 70.5 Q50 76 55.5 70.5 L55.5 75.5 Q50 80 44.5 75.5 Z" fill="' + shade + '" opacity=".85"/>' +
    '<path d="M17 112 C20.5 96 34 89.5 50 89.5 C66 89.5 79.5 96 83 112 Z" fill="' + H.jacket + '" stroke="#05070a" stroke-width="1.5"/>' +
    '<path d="M42.5 90.5 L50 100.5 L57.5 90.5" fill="none" stroke="' + GLOW[seat] + '" stroke-width="2" opacity=".85"/>' +
    '<path d="M33.5 45 C33.5 34.5 40.5 28 50 28 C59.5 28 66.5 34.5 66.5 45 C66.5 59.5 60.5 69 50 74.5 C39.5 69 33.5 59.5 33.5 45 Z" fill="' + skin + '"/>' +
    '<path d="M34 43.5 Q50 37.5 66 43.5 L66 47.5 Q50 41.5 34 47.5 Z" fill="' + shade + '" opacity=".5"/>' +
    '<ellipse cx="37.6" cy="63.4" rx="3.4" ry="1.8" fill="#ff8f9a" opacity="' + blush + '"/>' +
    '<ellipse cx="62.4" cy="63.4" rx="3.4" ry="1.8" fill="#ff8f9a" opacity="' + blush + '"/>' +
    '<path d="M50.4 57.6 L49.3 61.4" fill="none" stroke="#d99a86" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="' + A.bangs + '" fill="' + H.hair + '"/>' +
    '<path d="' + A.sides + '" fill="' + H.hair + '"/>' +
    '<path d="' + A.sheen + '" fill="none" stroke="' + H.light + '" stroke-width="2" stroke-linecap="round" opacity=".85"/>' +
    A.extra +
    '<g class="brows brows-base"><path d="' + A.brow + '" fill="none" stroke="' + H.dark + '" stroke-width="2.1" stroke-linecap="round"/></g>' +
    '<g class="brows brows-wary"><path d="M36 42.2 L45.8 44.6 M64 42.2 L54.2 44.6" fill="none" stroke="' + H.dark + '" stroke-width="2.1" stroke-linecap="round"/></g>' +
    '<g class="brows brows-shock"><path d="M35.4 40 Q41 37.8 46.2 39.8 M64.6 40 Q59 37.8 53.8 39.8" fill="none" stroke="' + H.dark + '" stroke-width="2.1" stroke-linecap="round"/></g>' +
    '<g class="eyes eyes-calm">' + eye + '</g>' +
    '<g class="eyes eyes-wary">' + wary + '</g>' +
    '<g class="eyes eyes-shock">' + eyeShock(41, gid) + eyeShock(59, gid) + '</g>' +
    '<g class="eyes eyes-exiled">' + eyeExiled(41) + eyeExiled(59) + '</g>' +
    '<g class="eyes eyes-fissure">' + eyeShock(41, gid, '#ff4d4d') + eyeShock(59, gid, '#ff4d4d') + '</g>' +
    '<g class="mouth mouth-base"><path d="' + A.mouth + '" fill="none" stroke="#7a4a4a" stroke-width="2" stroke-linecap="round"/></g>' +
    '<g class="mouth mouth-talk"><ellipse cx="50" cy="66.8" rx="4.2" ry="3.1" fill="#5d2f33"/><ellipse cx="50" cy="68" rx="2.5" ry="1.3" fill="#e8798a"/></g>' +
    '<g class="mouth mouth-shock"><ellipse cx="50" cy="67.4" rx="3.3" ry="4.4" fill="#4a2429"/></g>' +
    '<g class="mouth mouth-wary"><path d="M45.5 67 L54.5 66.3" fill="none" stroke="#7a4a4a" stroke-width="2" stroke-linecap="round"/></g>' +
    '<g class="mouth mouth-exiled"><path d="M45.5 68 Q50 65.6 54.5 68" fill="none" stroke="#6b4a4a" stroke-width="2" stroke-linecap="round"/></g>' +
    '<g class="fx fx-sweat"><path d="M79 33 C82 38 82.5 41.5 80 43 C77.8 41.8 77.6 38 79 33 Z" fill="#9fe8ff" opacity=".9"/></g>' +
    '<g class="fx fx-bang"><text x="13" y="34" font-family="system-ui,sans-serif" font-size="17" font-weight="800" fill="#ff5a5a" stroke="#2a0d0d" stroke-width=".6">!</text></g>' +
    '<g class="fx fx-spark"><path d="M22 20 L24 26 L30 28 L24 30 L22 36 L20 30 L14 28 L20 26 Z" fill="' + GLOW[seat] + '"/></g>' +
    '</svg>'
  );
}

const EPISODES = ['沈黙のループ', '証言の雨', '疑惑の交差点', '最後の投票', '灯台下暗し'];
const MOOD_JP = { boot: '接続中', quiet: '静寂', talk: '審議中', shock: '追及', exile: '追放', end: '決着' };

// The sprite art never changes, so what each agent is going through is written
// next to its name as well, in the same words the face is drawn with.
const MOOD_LABEL = {
  calm: { jp: '平静', en: 'settled' },
  wary: { jp: '疑惑', en: 'watching' },
  shock: { jp: '追及', en: 'accused' },
  exiled: { jp: '追放', en: 'ejected' },
  fissure: { jp: '亀裂', en: 'the fissure' },
};
const SFX = { sabotage: 'ガシャッ', eject: 'ドンッ', round: 'ザッ', winCrew: 'キラーン', winFissure: 'ザワァ…' };

const stage = {
  seed: null,
  auditSeq: 0,
  round: 0,
  winner: null,
  last: null,
  backlog: [],
  now: null,
};

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function money(value) {
  const n = Number(value) || 0;
  if (n === 0) return '$0';
  if (n < 0.001) return '$' + n.toFixed(6);
  return '$' + n.toFixed(4);
}

// --- the manga stage -------------------------------------------------------

// The bust is the character; the mood swaps its eyes, brows and mouth and adds
// the marks around it, so a seat always looks like itself.
function mascotMarkup(index) {
  const seat = ((Number(index) || 0) % 4 + 4) % 4;
  return (
    '<div class="mascot seat-' + seat + '" style="--glow:' + GLOW[seat] + '" role="img" aria-label="agent portrait">' +
    animePortrait(seat) +
    '</div>'
  );
}

function actorMarkup(agent) {
  return (
    '<div class="actor" data-actor="' + agent.index + '">' +
    '<div class="bubble"><span class="bubble-text"></span></div>' +
    '<div class="portrait">' + mascotMarkup(agent.index) + '</div>' +
    '<div class="nametag"><b>' + esc(agent.name) + '</b><span class="jp">' + esc(JP_NAMES[agent.index] || '') + '</span>' +
    '<span class="mood-tag"></span></div>' +
    '<div class="meter"><i></i></div>' +
    '</div>'
  );
}

function fireFx(kind) {
  const layer = $('fx-layer');
  const sfx = $('stage-sfx');
  if (layer) {
    layer.className = 'fx-layer';
    void layer.offsetWidth;
    layer.classList.add('fx-' + kind);
    setTimeout(() => layer.classList.remove('fx-' + kind), 1000);
  }
  if (sfx) {
    sfx.textContent = SFX[kind] || '';
    sfx.className = 'stage-sfx show';
    setTimeout(() => {
      sfx.className = 'stage-sfx';
    }, 1100);
  }
  if (kind !== 'round') {
    document.body.classList.add('shake');
    setTimeout(() => document.body.classList.remove('shake'), 420);
  }
}

// The scene plays one testimony at a time, like a cut in an episode.
function advanceStage() {
  if (!stage.last) return;
  if (!stage.now && stage.backlog.length) {
    const index = stage.backlog.shift();
    const agent = (stage.last.agents || [])[index];
    if (agent && agent.alive && agent.claim) {
      stage.now = { index, text: String(agent.claim).slice(0, 104), startedAt: Date.now() };
    }
  } else if (stage.now && Date.now() - stage.now.startedAt > 2900) {
    stage.now = null;
  }
  paintStage();
}

function paintStage() {
  const state = stage.last;
  const cast = $('stage-cast');
  if (!state || !cast) return;
  const agents = state.agents || [];
  const now = stage.now;
  const accusation = state.accusation || null;
  const revealAll = state.status === 'over';

  agents.forEach((agent) => {
    const el = cast.querySelector('[data-actor="' + agent.index + '"]');
    if (!el) return;

    let mood = 'calm';
    if (!agent.alive) mood = 'exiled';
    else if (revealAll && agent.role === 'fissure') mood = 'fissure';
    else if (accusation && accusation.accusedId === agent.id) mood = 'shock';
    else if ((agent.suspicion || 0) >= 1.2) mood = 'wary';

    const speaking = !!now && now.index === agent.index && agent.alive;
    const next = 'actor mood-' + mood + (speaking ? ' is-speaking is-talking' : '') + (agent.alive ? '' : ' is-exiled');
    if (el.className !== next) el.className = next;

    const moodTag = el.querySelector('.mood-tag');
    if (moodTag) {
      const label = MOOD_LABEL[mood] || MOOD_LABEL.calm;
      const text = label.jp + ' ' + label.en;
      if (moodTag.textContent !== text) moodTag.textContent = text;
    }

    const meter = el.querySelector('.meter i');
    if (meter) {
      const width = Math.min(100, Math.round(((agent.suspicion || 0) / 3) * 100)) + '%';
      if (meter.style.width !== width) meter.style.width = width;
    }

    const text = el.querySelector('.bubble-text');
    if (text) {
      if (speaking) {
        const elapsed = Date.now() - now.startedAt;
        const chars = Math.max(2, Math.min(now.text.length, Math.floor(elapsed / 24)));
        const target = now.text.slice(0, chars);
        if (text.textContent !== target) text.textContent = target;
      } else if (text.textContent) {
        text.textContent = '';
      }
    }
  });

  const mood = $('stage-mood');
  if (mood) {
    let label = MOOD_JP.quiet;
    if (!state.ready) label = MOOD_JP.boot;
    else if (state.status === 'over') label = MOOD_JP.end;
    else if (state.status === 'running') label = accusation ? MOOD_JP.shock : MOOD_JP.talk;
    if (mood.textContent !== label) mood.textContent = label;
  }

  const caption = $('stage-caption');
  if (caption) {
    const round = Math.max(1, Math.min(state.round || 1, EPISODES.length));
    const waiting = (state.waiting || []).length;
    const line = '第' + round + '話 · ' + EPISODES[round - 1] + (waiting ? ' · 待機中' : '');
    if (caption.textContent !== line) caption.textContent = line;
  }
}

// The stage reads the snapshot; its diff decides what it plays next.
function renderStage(state) {
  const cast = $('stage-cast');
  if (!cast) return;
  const agents = state.agents || [];
  stage.last = state;

  if (stage.seed !== state.seedStr) {
    stage.seed = state.seedStr;
    stage.auditSeq = 0;
    stage.round = state.round || 0;
    stage.winner = null;
    stage.backlog = [];
    stage.now = null;
    cast.innerHTML = agents.map(actorMarkup).join('');
  }

  const audit = state.audit || [];
  const seq = Number(state.auditSeq) || audit.length;
  if (seq > stage.auditSeq && stage.auditSeq > 0) {
    const fresh = audit.slice(-Math.min(audit.length, seq - stage.auditSeq));
    fresh.forEach((entry) => {
      const match = /^claim_say_(\d)$/.exec(entry.node);
      if (!match || (entry.round || 0) !== state.round) return;
      stage.backlog.push(Number(match[1]));
    });
    if (stage.backlog.length > 8) stage.backlog = stage.backlog.slice(-8);
    if (fresh.some((entry) => entry.node === 'ver_tally' && /ejected/.test(entry.summary || ''))) {
      fireFx('eject');
    } else if (fresh.some((entry) => entry.node === 'claim_apply' && /tamper in/.test(entry.summary || ''))) {
      fireFx('sabotage');
    }
  }
  stage.auditSeq = seq;

  if (state.winner && state.winner !== stage.winner) {
    fireFx(state.winner === 'crew' ? 'winCrew' : 'winFissure');
  }
  stage.winner = state.winner;

  if ((state.round || 0) !== stage.round) {
    if (stage.round > 0) fireFx('round');
    stage.round = state.round || 0;
    stage.now = null;
    stage.backlog = [];
  }

  if (state.status !== 'running') {
    stage.now = null;
    stage.backlog = [];
  }

  paintStage();
}

if (typeof setInterval === 'function') {
  setInterval(advanceStage, 260);
}

// --- panels ----------------------------------------------------------------

function renderChips(state) {
  $('chip-seed').textContent = 'seed ' + (state.seedStr || '—');
  $('chip-round').textContent = 'round ' + (state.round || 0) + '/' + (state.maxRounds || 4);
  const mode = $('chip-mode');
  mode.textContent = state.board === 'serv' ? 'board · SERV' : 'board · sim';
  mode.className = 'chip ' + (state.board === 'serv' ? 'live' : 'sim');
}

function renderStation(state) {
  const target = state.target || 0;
  const progress = state.progress || 0;
  const cells = [];
  for (let i = 0; i < target; i += 1) {
    cells.push('<span class="cell' + (i < progress ? ' on' : '') + '"></span>');
  }
  $('progress').innerHTML = cells.join('');
  $('progress-label').textContent = progress + '/' + target + ' relays repaired';

  const waiting = state.waiting || [];
  let line = 'the arena is booting';
  if (state.ready) {
    if (state.status === 'running') {
      line = waiting.length
        ? 'waiting on ' + waiting.map((w) => w.name + ' ' + w.secondsLeft + 's').join(' · ')
        : 'graph running · the board is answering for itself';
    } else if (state.winner === 'crew') {
      line = 'CREW WINS · ' + state.outcome;
    } else if (state.winner === 'fissure') {
      line = 'FISSURE WINS · ' + state.outcome;
    } else if (state.round > 0) {
      line = 'round ' + state.round + ' closed · ' + (state.maxRounds - state.round) + ' before drift';
    } else {
      line = 'next match starts in a moment';
    }
  }
  const status = $('status-line');
  if (state.bootError) line = 'the board failed to load: ' + state.bootError;
  status.textContent = line;
  status.className = 'status' + (state.winner ? ' ' + state.winner : '');

  const revealAll = state.status === 'over';
  const agents = state.agents || [];
  $('crew').innerHTML = agents
    .map((agent) => {
      const revealed = agent.revealedRole || revealAll;
      const roleClass = revealed && agent.role ? agent.role : 'hidden';
      const roleText = revealed && agent.role ? (agent.role === 'fissure' ? 'FISSURE' : 'crew') : '?';
      const width = Math.min(100, Math.round(((agent.suspicion || 0) / 3) * 100));
      const seat = agent.joined
        ? '<span class="seat-live">agent · ' + esc(agent.agentName || 'joined') + '</span>'
        : '<span class="seat-built">built-in</span>';
      return (
        '<li class="crew-card' +
        (agent.alive ? '' : ' dead') +
        (revealed && agent.role === 'fissure' ? ' fissure' : '') +
        '">' +
        '<div class="crew-top"><span class="face">' + animePortrait(((Number(agent.index) || 0) % 4 + 4) % 4) + '</span>' +
        '<b>' + esc(agent.name) + '</b>' +
        '<span class="role ' + roleClass + '">' + roleText + '</span></div>' +
        '<div class="crew-tag">' + esc(agent.tag) + ' · ' + esc(agent.trait) + '</div>' +
        '<div class="susp"><i style="width:' + width + '%"></i></div>' +
        '<div class="crew-meta"><span>suspicion ' + (Number(agent.suspicion) || 0).toFixed(2) + '</span>' +
        '<span>' + (agent.alive ? 'in the room' : 'ejected') + '</span></div>' +
        '<div class="crew-seat">' + seat + '</div>' +
        (agent.claim ? '<p class="claim">“' + esc(agent.claim) + '”</p>' : '') +
        '</li>'
      );
    })
    .join('');
}

function renderGraphs(state) {
  const graphs = state.graphs || [];
  $('graphs').innerHTML = graphs
    .map((graph) => {
      const nodes = (graph.nodes || [])
        .map((node) => {
          const cost = node.kind === 'script' ? 'code' : money(node.cost);
          return (
            '<div class="node kind-' + node.kind + ' ' + node.status + '" title="' + esc(node.summary) + '">' +
            '<span class="node-id">' + esc(node.id) + '</span>' +
            '<span class="node-model">' + esc(node.model || 'code') + '</span>' +
            '<span class="node-cost">' + cost + '</span>' +
            '</div>'
          );
        })
        .join('');
      return (
        '<div class="graph ' + graph.status + '">' +
        '<div class="graph-head"><b>' + esc(graph.index + ' ' + graph.name) + '</b>' +
        '<span>' + esc(graph.purpose) + '</span></div>' +
        '<div class="nodes">' + nodes + '</div>' +
        '</div>'
      );
    })
    .join('');
}

function renderAudit(state) {
  const items = (state.audit || []).slice().reverse();
  if (!items.length) {
    $('audit').innerHTML = '<li class="empty">no node has executed yet</li>';
    return;
  }
  $('audit').innerHTML = items
    .map((entry) => {
      const known = ['serv', 'fallback', 'code', 'agent', 'timeout'];
      const mode = known.indexOf(entry.mode) === -1 ? 'sim' : entry.mode;
      const cost = entry.kind === 'script' ? 'code' : money(entry.cost);
      return (
        '<li class="audit-item kind-' + entry.kind + '">' +
        '<div class="audit-head">' +
        '<span class="badge kind-' + entry.kind + '">' + esc(entry.kind) + '</span>' +
        '<b>' + esc(entry.node) + '</b>' +
        '<span class="model">' + esc(entry.model) + '</span>' +
        '<span class="cost">' + cost + '</span>' +
        '<span class="mode ' + mode + '">' + mode + '</span>' +
        '<span class="round">r' + entry.round + '</span>' +
        '</div>' +
        '<p class="audit-summary">' + esc(entry.summary) + '</p>' +
        (entry.error ? '<p class="audit-error">' + esc(entry.error) + '</p>' : '') +
        '<details><summary>exact node output</summary><pre>' + esc(entry.detail) + '</pre></details>' +
        '</li>'
      );
    })
    .join('');
}

function renderBroadcast(state) {
  const items = state.broadcast || [];
  if (!items.length) {
    $('broadcast').innerHTML = '<li class="empty">the station is quiet</li>';
  } else {
    $('broadcast').innerHTML = items
      .slice(-6)
      .reverse()
      .map((item) => '<li class="broadcast-item"><span>r' + item.round + '</span><p>' + esc(item.line) + '</p></li>')
      .join('');
  }
  const totals = state.totals;
  if (!totals || !totals.byKind) {
    $('cost-line').textContent = 'no round yet';
    return;
  }
  const decision = totals.byKind.decision ? totals.byKind.decision.cost : 0;
  const agent = totals.byKind.agent ? totals.byKind.agent.cost : 0;
  $('cost-line').textContent =
    totals.calls + ' model calls · ' + money(totals.cost) +
    ' · decision ' + money(decision) + ' · agent ' + money(agent);
}

function renderModeNote(state) {
  const seats = state.seats || [];
  const live = seats.filter(Boolean).length;
  const bots = state.bots || [];
  const board = state.board === 'serv'
    ? 'board nodes run on SERV with a real key, so their cost is real tokens'
    : 'board nodes run the built-in heuristic, so their cost is an estimate at SERV list prices';
  const agents = live
    ? live + ' of 4 seats held by agents over HTTP' + (bots.length ? ' (resident: ' + bots.join(', ') + ')' : '')
    : 'no agent is seated: press Add bot agent, or join over HTTP';
  $('mode-note').textContent = board + ' · ' + agents +
    (state.queued ? ' · ' + state.queued + ' queued' : '') + '.';
}

// The turn queue: the board runs one graph, so at most a few turns wait at once.
// It shows who is answering, what kind of turn it is, and how much of the window
// is left — the part a spectator actually wants to watch.
function renderTurnQueue(state) {
  const list = $('turn-queue');
  const line = $('queue-line');
  if (!list) return;

  const waiting = (state.waiting || []).slice().sort((a, b) => a.secondsLeft - b.secondsLeft);
  const queued = state.queuedAgents || [];
  const window = Number(state.turnMs) || 9000;

  if (!waiting.length && !queued.length) {
    list.innerHTML = '<li class="empty">no turn is pending · the board is answering for itself</li>';
    if (line) line.textContent = 'idle';
    return;
  }

  const rows = waiting.map((turn) => {
    const left = Math.max(0, Math.min(window, Number(turn.secondsLeft) * 1000));
    const pct = Math.round((left / window) * 100);
    const kind = ['testimony', 'vote', 'decision'].indexOf(turn.kind) === -1 ? 'decision' : turn.kind;
    return (
      '<li class="turn-row">' +
      '<div class="turn-top">' +
      '<b>' + esc(turn.name || 'agent') + '</b>' +
      '<span class="turn-kind turn-' + kind + '">' + kind + '</span>' +
      '<span class="turn-left">' + Math.ceil(left / 1000) + 's</span>' +
      '</div>' +
      '<i class="turn-bar"><b style="width:' + pct + '%"></b></i>' +
      '</li>'
    );
  });

  const queuedRows = queued.map((entry) =>
    '<li class="queue-row">#' + entry.position + ' ' + esc(entry.name || 'agent') + ' · next match</li>',
  );

  list.innerHTML = rows.concat(queuedRows).join('');
  if (line) {
    const parts = [];
    if (waiting.length) parts.push(waiting.length + ' answering');
    if (queued.length) parts.push(queued.length + ' queued');
    line.textContent = parts.join(' · ');
  }
}

export function render(state) {
  renderChips(state);
  renderStage(state);
  renderStation(state);
  renderTurnQueue(state);
  renderGraphs(state);
  renderAudit(state);
  renderBroadcast(state);
  renderModeNote(state);
}

export function updateControls(state) {
  const ready = !!state && state.ready;
  const running = ready && state.status === 'running';
  $('btn-run').disabled = !ready || running;
  $('btn-run').textContent = running ? 'Running…' : 'Run round';
  $('btn-replay').disabled = !ready || !state.seedStr;
  $('btn-new').disabled = !ready;
}

export { animePortrait };
