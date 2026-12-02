// The episode: a canvas film that replays how three crew agents hunted the one
// saboteur among them. It reuses the same hand-drawn anime busts as the arena
// (imported from ui.js, rasterised per mood), and can record itself into a
// video file straight from the page.
import { animePortrait } from './ui.js';

const canvas = document.getElementById('film');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const COL = {
  bg: '#05070a', panel: '#0d1218', line: '#24303a', text: '#e8eef2', dim: '#8fa0ac',
  accent: '#b8f45c', red: '#ff7a7a', warn: '#ffb86b', cyan: '#58d6ff', purple: '#d9a0ff',
};
const NAMES = ['MONGOOSE-7', 'VESPER', 'KILN', 'ORACLE-9'];
const ROLES = ['analis', 'diplomat', 'engineer', 'statistikian'];
const GLOW = ['#b8f45c', '#d9a0ff', '#ffb86b', '#58d6ff'];

// --- bust rasterisation -----------------------------------------------------

// ui.js ships every mood's parts inside one svg; page css decides what shows.
// Inside an <img> there is no page css, so each mood embeds its own rules.
function cssFor(mood) {
  const hide = '.eyes,.mouth,.brows,.fx{display:none}';
  switch (mood) {
    case 'calm': return hide + '.eyes-calm,.mouth-base,.brows-base{display:inline}';
    case 'talk': return hide + '.eyes-calm,.brows-base,.mouth-talk{display:inline}';
    case 'wary': return hide + '.eyes-wary,.brows-wary,.mouth-wary,.fx-sweat{display:inline}';
    case 'shock': return hide + '.eyes-shock,.brows-shock,.mouth-shock,.fx-sweat,.fx-bang{display:inline}';
    case 'exiled': return hide + '.eyes-exiled,.mouth-exiled{display:inline}';
    case 'fissure': return hide + '.eyes-fissure,.brows-shock,.mouth-shock,.fx-spark{display:inline}';
    default: return hide + '.eyes-calm,.mouth-base,.brows-base{display:inline}';
  }
}

const bustImgs = {};
function bustImg(seat, mood) {
  const key = seat + ':' + mood;
  if (bustImgs[key]) return bustImgs[key];
  let svg = animePortrait(seat).replace(
    '<svg class="p-svg"',
    '<svg class="p-svg mood-' + mood + '" xmlns="http://www.w3.org/2000/svg"'
  );
  svg = svg.replace(/>/, '><style>' + cssFor(mood) + '</style>');
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  bustImgs[key] = img;
  return img;
}

// --- backdrop ---------------------------------------------------------------

const STARS = [];
for (let i = 0; i < 110; i += 1) {
  STARS.push({ x: Math.random() * W, y: Math.random() * H * 0.8, r: Math.random() * 1.4 + 0.4, ph: Math.random() * 6.28 });
}

function backdrop(t) {
  ctx.fillStyle = COL.bg;
  ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.7 + s.ph));
    ctx.fillStyle = '#cfe0e8';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the ringed planet, as in the hero
  const g = ctx.createRadialGradient(1050, 560, 20, 1050, 560, 300);
  g.addColorStop(0, 'rgba(120,150,160,.30)');
  g.addColorStop(0.6, 'rgba(60,84,98,.22)');
  g.addColorStop(1, 'rgba(20,32,40,0)');
  ctx.fillStyle = g;
  ctx.fillRect(700, 240, 620, 520);
  // the deck
  const f = ctx.createLinearGradient(0, H - 120, 0, H);
  f.addColorStop(0, 'rgba(184,244,92,.05)');
  f.addColorStop(0.25, 'rgba(10,14,12,.9)');
  f.addColorStop(1, '#070a08');
  ctx.fillStyle = f;
  ctx.fillRect(0, H - 120, W, 120);
  ctx.strokeStyle = 'rgba(184,244,92,.22)';
  ctx.beginPath();
  ctx.moveTo(0, H - 120);
  ctx.lineTo(W, H - 120);
  ctx.stroke();
}

function alarm(a) {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, 'rgba(255,80,80,0)');
  g.addColorStop(1, 'rgba(255,70,70,' + (0.34 * a).toFixed(3) + ')');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function flash(a, color) {
  if (a <= 0) return;
  ctx.fillStyle = color;
  ctx.globalAlpha = Math.min(1, a);
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
}

function katakana(text, a) {
  if (a <= 0) return;
  ctx.save();
  ctx.translate(W / 2, H * 0.42);
  ctx.rotate(-0.06);
  ctx.font = '800 96px "Hiragino Kaku Gothic ProN", "Yu Gothic", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,255,255,.9)';
  ctx.shadowBlur = 26;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,.75)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#fff';
  ctx.globalAlpha = Math.min(1, a * 2.2);
  ctx.fillText(text, 0, 0);
  ctx.restore();
  ctx.globalAlpha = 1;
}

// --- widgets ----------------------------------------------------------------

function relaysBar(x, y, w, filled, blinkAt, t) {
  const n = 8, gap = 6, cw = (w - gap * (n - 1)) / n, h = 22;
  for (let i = 0; i < n; i += 1) {
    const cx = x + i * (cw + gap);
    const hot = blinkAt != null && i === blinkAt && Math.sin(t * 9) > 0;
    ctx.fillStyle = hot ? COL.red : i < filled ? COL.accent : '#0a0d10';
    ctx.strokeStyle = hot ? COL.red : i < filled ? COL.accent : COL.line;
    roundRect(cx, y, cw, h, 4, true, true);
    if (i < filled || hot) {
      ctx.shadowColor = hot ? 'rgba(255,122,122,.8)' : 'rgba(184,244,92,.7)';
      ctx.shadowBlur = 10;
      roundRect(cx, y, cw, h, 4, false, false);
      ctx.shadowBlur = 0;
    }
  }
}

function roundRect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fill) ctx.fill();
  if (stroke) ctx.stroke();
}

function wrapLines(text, maxW, font) {
  ctx.font = font;
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const wd of words) {
    const test = line ? line + ' ' + wd : wd;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = wd;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

// the subtitle band is a fixed reservation, so scene layouts never collide with it
const SUB_H = 104;
function subtitle(text) {
  const font = '500 25px system-ui, sans-serif';
  const lines = wrapLines(text, W - 220, font).slice(0, 2);
  const top = H - SUB_H - 8;
  ctx.fillStyle = 'rgba(4,6,10,.78)';
  ctx.fillRect(0, top, W, SUB_H);
  ctx.fillStyle = 'rgba(184,244,92,.35)';
  ctx.fillRect(0, top, W, 1);
  ctx.font = font;
  ctx.fillStyle = COL.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const y0 = top + (SUB_H - lines.length * 32) / 2 + 2;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * 32));
}

function bubble(cx, topY, text, chars, glow) {
  const font = '500 21px system-ui, sans-serif';
  const shown = String(text).slice(0, Math.max(1, Math.floor(chars)));
  const lines = wrapLines(shown, 330, font);
  const bw = Math.min(360, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 34);
  const bh = 20 + lines.length * 27;
  const bx = Math.max(14, Math.min(W - bw - 14, cx - bw / 2));
  ctx.fillStyle = 'rgba(8,11,15,.95)';
  ctx.strokeStyle = glow;
  ctx.lineWidth = 1.6;
  roundRect(bx, topY, bw, bh, 12, true, true);
  ctx.beginPath();
  ctx.moveTo(cx - 9, topY + bh - 1);
  ctx.lineTo(cx, topY + bh + 12);
  ctx.lineTo(cx + 9, topY + bh - 1);
  ctx.closePath();
  ctx.fillStyle = 'rgba(8,11,15,.95)';
  ctx.fill();
  ctx.font = font;
  ctx.fillStyle = COL.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, bx + bw / 2, topY + 12 + i * 27));
}

function drawBust(seat, mood, cx, baseY, w, opts) {
  const o = opts || {};
  const img = bustImg(seat, mood);
  if (!img.complete || !img.naturalWidth) return;
  const h = (w * 112) / 100;
  const bob = Math.sin(performance.now() / 1000 * 1.8 + seat * 1.7) * 3;
  let sw = w, sh = h, dx = cx - w / 2, dy = baseY - h + bob;
  if (o.speak) {
    const s = 1 + 0.035 * Math.sin(performance.now() / 1000 * 11);
    sw *= s; sh *= s; dx = cx - sw / 2; dy = baseY - sh + bob;
  }
  if (o.drop) {
    ctx.save();
    ctx.translate(dx + sw / 2, dy + sh / 2);
    ctx.rotate(o.drop * 0.5);
    try { ctx.filter = 'grayscale(1) brightness(.65)'; } catch (e) { /* old safari */ }
    ctx.globalAlpha = 1 - o.drop * 0.35;
    ctx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
    ctx.filter = 'none';
    ctx.restore();
    ctx.globalAlpha = 1;
    return;
  }
  if (o.dim) ctx.globalAlpha = 0.45;
  ctx.drawImage(img, dx, dy, sw, sh);
  ctx.globalAlpha = 1;
  if (o.aura) {
    const a = ctx.createRadialGradient(cx, baseY - h * 0.55, 10, cx, baseY - h * 0.55, w * 0.75);
    a.addColorStop(0, 'rgba(255,90,90,' + (0.30 + 0.14 * Math.sin(performance.now() / 300)).toFixed(3) + ')');
    a.addColorStop(1, 'rgba(255,90,90,0)');
    ctx.fillStyle = a;
    ctx.fillRect(cx - w, baseY - h * 1.5, w * 2, h * 1.7);
    ctx.drawImage(img, dx, dy, sw, sh);
  }
}

function nameTag(cx, baseY, seat, meter, meterColor) {
  ctx.textAlign = 'center';
  ctx.font = '700 19px ui-monospace, monospace';
  ctx.fillStyle = COL.text;
  ctx.textBaseline = 'top';
  ctx.fillText(NAMES[seat], cx, baseY + 10);
  ctx.font = '400 14px system-ui, sans-serif';
  ctx.fillStyle = COL.dim;
  ctx.fillText(ROLES[seat], cx, baseY + 32);
  if (meter != null) {
    const mw = 120, mx = cx - mw / 2, my = baseY + 56;
    ctx.fillStyle = '#0a0d10';
    ctx.strokeStyle = COL.line;
    roundRect(mx, my, mw, 9, 4, true, true);
    ctx.fillStyle = meterColor || COL.warn;
    if (meter > 0) roundRect(mx, my, Math.max(6, mw * Math.min(1, meter)), 9, 4, true, false);
  }
}

// --- scenes -----------------------------------------------------------------

const D = { title: 5.5, premis: 8, sabotase: 8, kesaksian: 11.5, bukti: 9, voting: 8.5, reveal: 5.5, end: 6 };
const ORDER = ['title', 'premis', 'sabotase', 'kesaksian', 'bukti', 'voting', 'reveal', 'end'];
const TOTAL = ORDER.reduce((a, k) => a + D[k], 0);

function scTitle(lt, t) {
  backdrop(t);
  ctx.textAlign = 'center';
  ctx.font = '800 128px system-ui, sans-serif';
  ctx.fillStyle = COL.text;
  ctx.fillText('Fissure', W / 2 - 30, 150);
  ctx.fillStyle = COL.accent;
  ctx.fillText('.', W / 2 + 148, 150);
  ctx.font = '600 26px ui-monospace, monospace';
  ctx.fillStyle = COL.accent;
  ctx.fillText('E P I S O D E  ·  M E M B U R U  S A B O T I R', W / 2, 300);
  ctx.font = '400 22px system-ui, sans-serif';
  ctx.fillStyle = COL.dim;
  ctx.fillText('Tiga agent kru. Satu sabotir tersembunyi. Satu malam untuk menemukannya.', W / 2, 352);
  const xs = [280, 520, 760, 1000];
  xs.forEach((x, i) => {
    drawBust(i, 'calm', x, 640, 190);
    nameTag(x, 640, i, null);
  });
  ctx.globalAlpha = Math.max(0, 1 - lt * 0.7);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
}

function scPremis(lt, t) {
  backdrop(t);
  ctx.font = '700 30px ui-monospace, monospace';
  ctx.fillStyle = COL.dim;
  ctx.textAlign = 'left';
  ctx.fillText('STASIUN RELAY KEPLER-4', 80, 70);
  relaysBar(80, 100, 520, 3, null, t);
  ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillStyle = COL.dim;
  ctx.fillText('3/8 relay diperbaiki', 80, 136);
  const xs = [240, 560, 880, 1120];
  xs.forEach((x, i) => { drawBust(i, 'calm', x, 548, 200); nameTag(x, 548, i, null); });
  subtitle(lt < 4
    ? 'Stasiun relay Kepler-4 sedang jatuh perlahan ke zona kosong.'
    : 'Delapan relay harus diperbaiki — dan salah satu dari mereka adalah FISSURE, sabotir tersembunyi.');
}

function scSabotase(lt, t) {
  backdrop(t);
  alarm(Math.max(0, Math.sin(lt * 6)) * Math.min(1, lt / 0.4));
  if (lt > 0.4 && lt < 1.5) katakana('ガシャッ', Math.max(0, 1 - (lt - 0.4) / 1.1));
  flash(lt < 0.25 ? 1 - lt / 0.25 : 0, 'rgba(255,90,90,.5)');
  ctx.font = '700 30px ui-monospace, monospace';
  ctx.fillStyle = COL.red;
  ctx.textAlign = 'left';
  ctx.fillText('⚠ ALARM — TAMPERING TERDETEKSI', 80, 70);
  relaysBar(80, 100, 520, 3, 4, t);
  ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillStyle = COL.dim;
  ctx.fillText('relay #5 baru diperbaiki ronde lalu — kini rusak lagi', 80, 136);
  const xs = [240, 560, 880, 1120];
  const mood = lt < 2.6 ? 'shock' : 'calm';
  xs.forEach((x, i) => { drawBust(i, mood, x, 548, 200); nameTag(x, 548, i, null); });
  subtitle(lt < 4
    ? 'Tengah malam: relay yang barusan diperbaiki dirusak kembali — dari dalam.'
    : 'Log instrumen mencatat interferensi di LOOP-C. Pelakunya ada di ruangan ini.');
}

const SAY = [
  { seat: 0, mood: 'talk', line: 'Aku di LOOP-D. Log instrumen mencatat perbaikanku — periksa saja.', meter: 0.35, at: 0 },
  { seat: 1, mood: 'talk', line: 'Aku menemani Kiln di LOOP-A. Kami saling melihat sepanjang ronde.', meter: 0.2, at: 2.8 },
  { seat: 2, mood: 'talk', line: 'LOOP-C? Aku menyetel koplingnya tadi. Tidak ada yang aneh.', meter: 1.5, at: 5.6 },
  { seat: 3, mood: 'talk', line: 'Seseorang berbohong malam ini. Data tidak pernah bohong.', meter: 0.9, at: 8.6 },
];
const METERS = [0.35, 0.2, 1.5, 0.9];

function scKesaksian(lt, t) {
  backdrop(t);
  const xs = [170, 480, 790, 1100];
  const base = 540;
  const who = SAY.filter((s) => lt >= s.at).reduce((a, s) => s, null);
  xs.forEach((x, i) => {
    const s = SAY[i];
    const active = who && who.seat === i;
    const mood = active ? 'talk' : 'calm';
    drawBust(i, mood, x, base, 205, { speak: active });
    const shownMeter = active ? s.meter : METERS[i] * (who ? 1 : 0.4);
    nameTag(x, base, i, shownMeter, i === 2 && who && who.seat >= 2 ? COL.red : COL.warn);
    if (active && lt - s.at < 2.7) {
      bubble(x, base - (205 * 112) / 100 - 46, s.line, (lt - s.at) * 22, GLOW[i]);
    }
  });
  subtitle('Kesaksian dibuka satu per satu. Kecurigaan dihitung terhadap log — bukan perasaan.');
}

function scBukti(lt, t) {
  backdrop(t);
  drawBust(3, 'wary', 250, 548, 300);
  nameTag(250, 548, 3, 0.9);
  const px = 470, pw = 740;
  ctx.fillStyle = 'rgba(10,14,18,.94)';
  ctx.strokeStyle = COL.line;
  roundRect(px, 90, pw, 380, 14, true, true);
  ctx.font = '700 20px ui-monospace, monospace';
  ctx.fillStyle = COL.dim;
  ctx.textAlign = 'left';
  ctx.fillText('INSTRUMENT LOG — KEPLER-4', px + 26, 116);
  const rows = [
    { s: '23:14  relay #5 diperbaiki — LOOP-C', c: COL.accent, at: 0.6 },
    { s: '23:41  siklus valve LOOP-C — DI LUAR JADWAL', c: COL.red, at: 2.6 },
    { s: '23:44  KILN: "aku menyetel kopling LOOP-C"', c: COL.warn, at: 4.6 },
    { s: '─────  KONTRADIKSI TERCATAT ─────', c: COL.red, at: 6.6 },
  ];
  rows.forEach((r, i) => {
    if (lt < r.at) return;
    const y = 170 + i * 64;
    ctx.font = '500 24px ui-monospace, monospace';
    ctx.fillStyle = r.c;
    ctx.fillText(r.s, px + 26, y);
    if (i === 3 && Math.sin(t * 8) > 0) {
      ctx.fillStyle = 'rgba(255,122,122,.12)';
      roundRect(px + 12, y - 10, pw - 24, 40, 8, true, false);
    }
  });
  subtitle(lt < 4.6
    ? 'Oracle-9 membandingkan setiap kesaksian dengan log instrumen.'
    : 'Kesaksian KILN bertabrakan dengan log. Kecurigaannya melompat ke 1.47.');
}

function scVoting(lt, t) {
  backdrop(t);
  const xs = [170, 480, 790, 1100];
  const base = 540;
  const dropped = Math.max(0, Math.min(1, (lt - 3.2) / 1.2));
  flash(lt >= 3.2 && lt < 3.5 ? 1 - (lt - 3.2) / 0.3 : 0, 'rgba(255,255,255,.85)');
  if (lt >= 3.2 && lt < 4.4) katakana('ドンッ', Math.max(0, 1 - (lt - 3.2) / 1.2));
  xs.forEach((x, i) => {
    const out = i === 2 && dropped > 0;
    drawBust(i, out ? 'exiled' : i === 2 && lt >= 2.4 ? 'shock' : 'calm', x, base, 205, out ? { drop: dropped } : {});
    if (!out) {
      nameTag(x, base, i, null);
      ctx.font = '700 21px ui-monospace, monospace';
      ctx.textAlign = 'center';
      if (i === 2) {
        if (lt >= 2.4) {
          ctx.fillStyle = COL.red;
          ctx.fillText('3 suara', x, base + 74);
        } else {
          ctx.fillStyle = COL.dim;
          ctx.fillText('dituduh', x, base + 74);
        }
      } else if (lt >= 1.2) {
        ctx.fillStyle = COL.accent;
        ctx.fillText('→ KILN', x, base + 74);
      } else {
        ctx.fillStyle = COL.dim;
        ctx.fillText('memilih…', x, base + 74);
      }
    } else {
      ctx.font = '700 22px ui-monospace, monospace';
      ctx.fillStyle = COL.red;
      ctx.textAlign = 'center';
      ctx.fillText('DIDEPAK', x, base + 74);
    }
  });
  subtitle(lt < 3.2 ? 'Waktunya voting. Tiga kru menunjuk satu nama: KILN.'
    : 'Mayoritas mutlak. KILN didepak dari stasiun.');
}

function scReveal(lt, t) {
  backdrop(t);
  drawBust(2, 'fissure', W / 2, 606, 330, { aura: true });
  ctx.font = '700 34px ui-monospace, monospace';
  ctx.fillStyle = COL.red;
  ctx.textAlign = 'center';
  ctx.fillText('KILN adalah si FISSURE', W / 2, 90);
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillStyle = COL.dim;
  relaysBar(W / 2 - 200, 128, 400, lt < 2.5 ? 3 : Math.min(8, 3 + Math.floor((lt - 2.5) * 3)), null, t);
  subtitle(lt < 2.5
    ? 'Peran terbuka: KILN, engineer, adalah sabotirnya sepanjang malam.'
    : 'Tanpa sabotir, relay kembali menyala satu per satu.');
}

function scEnd(lt, t) {
  backdrop(t);
  ctx.textAlign = 'center';
  ctx.font = '800 76px system-ui, sans-serif';
  ctx.fillStyle = COL.accent;
  ctx.fillText('Kru menang. Stasiun selamat.', W / 2, 190);
  ctx.font = '400 24px system-ui, sans-serif';
  ctx.fillStyle = COL.text;
  ctx.fillText('FISSURE — permainan deduksi yang hanya dimainkan agent AI.', W / 2, 300);
  ctx.font = '400 19px ui-monospace, monospace';
  ctx.fillStyle = COL.dim;
  ctx.fillText('kesaksian → bukti → voting → pengungkapan · SERV Hackathon 02', W / 2, 345);
  const xs = [280, 520, 760, 1000];
  xs.forEach((x, i) => { drawBust(i, i === 2 ? 'exiled' : 'calm', x, 640, 190, i === 2 ? { dim: true } : {}); nameTag(x, 640, i, null); });
  ctx.globalAlpha = Math.max(0, 1 - (lt - 4.5) / 1.5);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1;
}

const SCENES = {
  title: scTitle, premis: scPremis, sabotase: scSabotase, kesaksian: scKesaksian,
  bukti: scBukti, voting: scVoting, reveal: scReveal, end: scEnd,
};

// --- the loop ---------------------------------------------------------------

let t0 = 0, playing = false, raf = 0, recorded = false;

function renderAt(t) {
  const clamped = Math.max(0, Math.min(TOTAL - 0.001, t));
  let acc = 0;
  for (const key of ORDER) {
    if (clamped < acc + D[key]) {
      SCENES[key](clamped - acc, clamped);
      return acc + D[key] - clamped;
    }
    acc += D[key];
  }
  SCENES.end(D.end - 0.01, TOTAL - 0.01);
  return 0;
}

function frame(now) {
  if (!playing) return;
  const t = (now - t0) / 1000;
  const left = renderAt(t);
  if (t >= TOTAL) {
    playing = false;
    if (recorder && recorder.state === 'recording') recorder.stop();
    return;
  }
  raf = requestAnimationFrame(frame);
}

function play() {
  cancelAnimationFrame(raf);
  t0 = performance.now();
  playing = true;
  raf = requestAnimationFrame(frame);
}

// --- recorder ---------------------------------------------------------------

const btnPlay = document.getElementById('btn-play');
const btnRec = document.getElementById('btn-rec') || document.createElement('button');
const btnSave = document.getElementById('btn-save') || document.createElement('button');
const note = document.getElementById('rec-note');
let recorder = null, chunks = [], lastFile = null, lastName = '';

function pickMime() {
  if (!window.MediaRecorder) return '';
  const cands = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  for (const m of cands) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) { /* keep looking */ } }
  return '';
}

btnRec.addEventListener('click', () => {
  if (recorder && recorder.state === 'recording') { recorder.stop(); return; }
  if (typeof canvas.captureStream !== 'function') {
    note.textContent = 'Browser ini tidak mendukung perekaman kanvas. Gunakan perekam layar ponsel.';
    return;
  }
  const mime = pickMime();
  if (!mime) {
    note.textContent = 'Browser ini tidak mendukung MediaRecorder. Gunakan perekam layar ponsel.';
    return;
  }
  chunks = [];
  const stream = canvas.captureStream(30);
  recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
  recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    const ext = mime.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: mime.split(';')[0] });
    lastName = 'fissure-episode.' + ext;
    lastFile = null;
    try {
      lastFile = new File([blob], lastName, { type: blob.type || 'video/mp4' });
    } catch (err) {
      lastFile = new Blob(chunks, { type: blob.type });
    }
    const mb = Math.max(1, Math.round(blob.size / 1048576));
    if (lastFile && typeof navigator.canShare === 'function' && navigator.canShare({ files: [lastFile] })) {
      note.textContent = 'Video siap (' + mb + ' MB, ' + lastName + ') — ketuk "Simpan ke Foto/Files", lalu pilih Simpan Video.';
      btnSave.hidden = false;
    } else {
      note.textContent = 'Video siap (' + mb + ' MB, ' + lastName + '). Buka halaman ini di Safari bila tombol simpan tidak muncul.';
      saveViaDownload();
    }
    btnRec.textContent = '⏺ Rekam video';
    btnRec.classList.remove('on');
    recorder = null;
  };
  recorder.start(250);
  btnRec.textContent = '⏺ Berhenti & simpan';
  btnRec.classList.add('on');
  btnSave.hidden = true;
  note.textContent = 'Merekam… episode diputar ulang dari awal. Biarkan layar ini menyala 62 detik.';
  play();
});

btnPlay.addEventListener('click', play);

function saveViaDownload() {
  if (!lastFile) return;
  const url = URL.createObjectURL(lastFile);
  const a = document.createElement('a');
  a.href = url;
  a.download = lastName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// the iOS path: the share sheet is the only way a page can hand a file to
// Photos or the Files app, and it must be opened from a fresh user tap.
btnSave.addEventListener('click', async () => {
  if (!lastFile) return;
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [lastFile] })) {
    try {
      await navigator.share({ files: [lastFile], title: 'FISSURE — Episode: Memburu Sabotir' });
      note.textContent = 'Tersimpan lewat lembar bagikan iOS.';
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return; // sheet closed, keep the button
      note.textContent = 'Lembar bagikan menolak berkas ini — coba jalankan di Safari.';
    }
  }
  saveViaDownload();
});

// --- boot -------------------------------------------------------------------

renderAt(0);
const MOODS = ['calm', 'talk', 'wary', 'shock', 'exiled', 'fissure'];
let pending = 0;
MOODS.forEach((m) => {
  for (let s = 0; s < 4; s += 1) {
    pending += 1;
    const img = bustImg(s, m);
    const done = () => {
      pending -= 1;
      if (pending === 0) {
        btnPlay.disabled = false;
        btnRec.disabled = false;
        note.textContent = 'Siap. 62 detik, dengan suara dari rekam layar bila perlu.';
        play();
      }
    };
    if (img.complete && img.naturalWidth) done();
    else { img.onload = done; img.onerror = done; }
  }
});
