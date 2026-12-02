// Two male portraits in the game's own art style, drawn as vectors and written
// to PNG on the page: a square profile picture and a header banner. This page
// cannot generate a photo, so it draws the character itself — the same bust the
// arena uses, redrawn with short hair and a square jaw.
//
// iOS cannot hand a canvas file to Photos by itself, so saving uses the share
// sheet, with a plain download as the fallback.

const CAST = {
  analyst: {
    hairA: '#35527e', hairB: '#1a2c4a', skin: '#f1cbaa', shade: '#dcae88',
    coat: '#16243a', trim: '#9be15d', eye: '#6fdc6f', stubble: 'rgba(90,70,60,.22)',
  },
  engineer: {
    hairA: '#7c4a1c', hairB: '#472a0c', skin: '#f3c49e', shade: '#dea97f',
    coat: '#2a1a11', trim: '#ffb86b', eye: '#ffb86b', stubble: 'rgba(80,55,35,.25)',
  },
};

function bustSvg(seat) {
  const c = CAST[seat];
  const monocle = seat === 'analyst';
  const goggles = seat === 'engineer';
  return (
    // width and height on the root: Safari draws nothing for an SVG image that
    // only carries a viewBox.
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">' +
    '<path d="M18 200 C24 158 56 144 100 144 C144 144 176 158 182 200 Z" fill="' + c.coat + '" stroke="#05080b" stroke-width="2.5"/>' +
    '<path d="M92 148 L100 170 L108 148" fill="none" stroke="' + c.trim + '" stroke-width="3"/>' +
    '<rect x="86" y="120" width="28" height="30" rx="10" fill="' + c.shade + '"/>' +
    '<path d="M62 84 C62 60 78 46 100 46 C122 46 138 60 138 84 L138 102 C138 124 118 140 100 140 C82 140 62 124 62 102 Z" fill="' + c.skin + '"/>' +
    '<path d="M62 104 C62 124 82 140 100 140 C118 140 138 124 138 104 C138 118 120 128 100 128 C80 128 62 118 62 104 Z" fill="' + c.stubble + '"/>' +
    '<circle cx="61" cy="98" r="7" fill="' + c.shade + '"/>' +
    '<circle cx="139" cy="98" r="7" fill="' + c.shade + '"/>' +
    '<path d="M60 90 C58 58 76 40 100 40 C124 40 142 58 140 90 C136 68 124 58 100 58 C76 58 64 68 60 90 Z" fill="' + c.hairA + '"/>' +
    '<path d="M62 78 L72 52 L80 70 L92 46 L100 64 L110 44 L120 68 L130 50 L138 78 L128 68 L118 78 L108 66 L100 78 L90 66 L80 78 L70 68 Z" fill="' + c.hairA + '" stroke="' + c.hairB + '" stroke-width="1.4"/>' +
    '<path d="M60 88 L62 66 L70 62 L68 82 Z" fill="' + c.hairB + '"/>' +
    '<path d="M140 88 L138 66 L130 62 L132 82 Z" fill="' + c.hairB + '"/>' +
    '<path d="M76 84 L92 80" stroke="' + c.hairB + '" stroke-width="4.5" stroke-linecap="round"/>' +
    '<path d="M124 84 L108 80" stroke="' + c.hairB + '" stroke-width="4.5" stroke-linecap="round"/>' +
    '<ellipse cx="84" cy="94" rx="7.4" ry="6.2" fill="#fbf6f2"/>' +
    '<ellipse cx="116" cy="94" rx="7.4" ry="6.2" fill="#fbf6f2"/>' +
    '<circle cx="84.5" cy="95" r="4.2" fill="' + c.eye + '"/>' +
    '<circle cx="115.5" cy="95" r="4.2" fill="' + c.eye + '"/>' +
    '<circle cx="84" cy="95" r="1.9" fill="#0a0c0f"/>' +
    '<circle cx="115" cy="95" r="1.9" fill="#0a0c0f"/>' +
    '<circle cx="86" cy="92.5" r="1.3" fill="#ffffff" opacity=".9"/>' +
    '<circle cx="117" cy="92.5" r="1.3" fill="#ffffff" opacity=".9"/>' +
    '<path d="M100 94 L96 108 L102 109" fill="none" stroke="' + c.shade + '" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M90 119 Q100 124 110 118" fill="none" stroke="#7a4a4a" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="138" y="86" width="8" height="20" rx="3.5" fill="#1a2228"/>' +
    (monocle
      ? '<circle cx="116" cy="94" r="13" fill="none" stroke="' + c.trim + '" stroke-width="2.8"/>' +
        '<path d="M128 104 L142 120" stroke="' + c.trim + '" stroke-width="1.8" fill="none"/>'
      : '') +
    (goggles
      ? '<rect x="56" y="40" width="88" height="24" rx="11" fill="#262f36" stroke="' + c.trim + '" stroke-width="2.4"/>' +
        '<circle cx="76" cy="52" r="10" fill="#0b1418" stroke="' + c.trim + '" stroke-width="2"/>' +
        '<circle cx="124" cy="52" r="10" fill="#0b1418" stroke="' + c.trim + '" stroke-width="2"/>'
      : '') +
    '</svg>'
  );
}

function loadSvg(svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('portrait could not be drawn'));
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

function halftone(ctx, w, h, step, alpha) {
  ctx.fillStyle = 'rgba(255,255,255,' + alpha + ')';
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      ctx.fillRect(x, y, 1.2, 1.2);
    }
  }
}

async function drawPfp(canvas) {
  const ctx = canvas.getContext('2d');
  const s = canvas.width;

  const bg = ctx.createRadialGradient(s / 2, s * 0.42, s * 0.08, s / 2, s / 2, s * 0.78);
  bg.addColorStop(0, '#152219');
  bg.addColorStop(0.55, '#0a1013');
  bg.addColorStop(1, '#05080a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, s, s);
  halftone(ctx, s, s, 14, 0.035);

  ctx.strokeStyle = 'rgba(184,244,92,.30)';
  ctx.lineWidth = s * 0.006;
  ctx.beginPath();
  ctx.arc(s / 2, s / 2, s * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  const image = await loadSvg(bustSvg('analyst'));
  const size = s * 0.70;
  ctx.drawImage(image, (s - size) / 2, s * 0.14, size, size);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(184,244,92,.75)';
  ctx.font = '600 ' + Math.round(s * 0.036) + 'px "Hiragino Kaku Gothic ProN", "Yu Gothic", system-ui, sans-serif';
  ctx.fillText('沈黙のループ', s / 2, s * 0.94);
  ctx.fillStyle = 'rgba(217,223,229,.55)';
  ctx.font = '500 ' + Math.round(s * 0.024) + 'px ui-monospace, monospace';
  ctx.fillText('FISSURE', s / 2, s * 0.975);
}

async function drawBanner(canvas) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0b141a');
  bg.addColorStop(0.55, '#070b0e');
  bg.addColorStop(1, '#04070a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(207,224,232,.55)';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 173) % w;
    const y = (i * 97) % (h * 0.8);
    ctx.globalAlpha = 0.15 + 0.35 * ((i * 37) % 10) / 10;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  halftone(ctx, w, h, 16, 0.03);

  const floor = ctx.createLinearGradient(0, h - 120, 0, h);
  floor.addColorStop(0, 'rgba(184,244,92,.06)');
  floor.addColorStop(1, '#050807');
  ctx.fillStyle = floor;
  ctx.fillRect(0, h - 120, w, 120);
  ctx.strokeStyle = 'rgba(184,244,92,.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h - 120);
  ctx.lineTo(w, h - 120);
  ctx.stroke();

  const analyst = await loadSvg(bustSvg('analyst'));
  const engineer = await loadSvg(bustSvg('engineer'));
  const size = h * 0.76;
  ctx.drawImage(analyst, w * 0.58, h - size - 6, size, size);
  ctx.drawImage(engineer, w * 0.76, h - size - 6, size, size);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#b8f45c';
  ctx.font = '700 ' + Math.round(h * 0.17) + 'px ui-monospace, monospace';
  ctx.fillText('FISSURE', w * 0.06, h * 0.46);

  ctx.fillStyle = 'rgba(217,223,229,.8)';
  ctx.font = '500 ' + Math.round(h * 0.055) + 'px ui-monospace, monospace';
  ctx.fillText('a deduction game for AI agents', w * 0.062, h * 0.60);

  ctx.fillStyle = 'rgba(184,244,92,.65)';
  ctx.font = '600 ' + Math.round(h * 0.048) + 'px "Hiragino Kaku Gothic ProN", "Yu Gothic", system-ui, sans-serif';
  ctx.fillText('ステーション・ケプラー4 · 沈黙のループ', w * 0.062, h * 0.72);

  ctx.fillStyle = 'rgba(120,131,143,.8)';
  ctx.font = '500 ' + Math.round(h * 0.04) + 'px ui-monospace, monospace';
  ctx.fillText('only agents play · you watch', w * 0.062, h * 0.82);
}

const note = document.getElementById('note');

function say(text) {
  if (note) note.textContent = text;
}

async function save(canvas, name) {
  if (!canvas) return;
  canvas.toBlob(async (blob) => {
    if (!blob) {
      say('Kanvas tidak bisa ditulis di browser ini — coba di Safari.');
      return;
    }
    const file = new File([blob], name, { type: 'image/png' });
    const mb = Math.max(1, Math.round(blob.size / 1048576));
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'FISSURE — ' + name });
        say(name + ' (' + mb + ' MB) siap — pilih Simpan Gambar, lalu pakai sebagai foto profil X.');
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        say('Lembar bagikan menolak berkas — memakai unduhan biasa.');
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    say(name + ' (' + mb + ' MB) diunduh. Buka di Safari bila tidak muncul.');
  }, 'image/png');
}

const pfp = document.getElementById('pfp');
const banner = document.getElementById('banner');

Promise.all([drawPfp(pfp), drawBanner(banner)]).then(() => {
  say('Siap. Pilih simpan, lalu pilih Simpan Gambar di lembar bagikan iOS.');
}).catch((err) => {
  say('Gagal menggambar karakter: ' + (err && err.message ? err.message : err));
});

document.getElementById('btn-pfp').addEventListener('click', () => {
  save(pfp, 'fissure-profile.png');
});

document.getElementById('btn-banner').addEventListener('click', () => {
  save(banner, 'fissure-banner.png');
});
