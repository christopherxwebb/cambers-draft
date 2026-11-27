// ---------- Camberwell building kit: procedural London facades ----------
// Facade textures are 512x256 canvases: two window bays (2 x 3.6 m) by one storey.
// Ground-floor textures are one "unit": a front door + window (5 m) or a shopfront (6 m).
const BAY = 3.6, FLOOR = 3.0, GF = 3.4;
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const SHOP_STREETS = new Set(['Camberwell Church Street', 'Denmark Hill', 'Camberwell Road', 'Peckham Road', 'Coldharbour Lane', 'Camberwell New Road', 'Camberwell Green', 'Butterfly Walk', 'Camberwell Station Road', 'Grove Lane', 'Denmark Hill Road', 'Wyndham Road', 'Valmar Road', 'Daneville Road']);
const GEORGIAN = new Set(['Camberwell Grove', 'Grove Lane', 'Champion Hill', 'Addington Square', 'Camberwell New Road', 'Camberwell Road', 'Camberwell Church Street', 'Denmark Hill', 'Love Walk', 'De Crespigny Park', 'Camberwell Terrace', 'Grove Park', 'Kennington Park Road', 'Vassall Road', 'Knatchbull Road', 'Camberwell Green']);
const NO_SIGN = new Set(['bus', 'park', 'building', 'place', 'place_of_worship', 'school', 'hospital', 'kindergarten', 'charging_station', 'kick-scooter_parking', 'parcel_locker', 'taxi', 'waste_transfer_station', 'community_centre', 'childcare', 'clinic']);
const COMMERCIAL = new Set(['commercial', 'hospital', 'university', 'college', 'school', 'industrial', 'warehouse', 'office', 'retail', 'public', 'train_station', 'bus_garage', 'manufacture', 'dormitory', 'supermarket', 'civic']);
const SHEDS = new Set(['garage', 'garages', 'shed', 'hut', 'roof', 'service', 'greenhouse', 'carport', 'kiosk', 'bandstand', 'pavilion']);

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
function brickWall(g, x0, y0, w, h, base, o = {}) {
  const course = o.course || 5, len = o.len || 16, vary = o.vary ?? 0.12;
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.fillStyle = o.mortar || '#cfc6b0'; g.fillRect(x0, y0, w, h);
  for (let y = y0, row = 0; y < y0 + h; y += course, row++) {
    for (let x = x0 - (row % 2 ? len / 2 : 0); x < x0 + w; x += len) {
      const k = 1 + (Math.random() - 0.5) * vary * 2;
      let [r, gg, b] = base;
      if (o.grey && Math.random() < o.grey) { r *= 0.76; gg *= 0.78; b *= 0.86; }
      if (o.burnt && Math.random() < o.burnt) { r *= 0.86; gg *= 0.62; b *= 0.55; }
      g.fillStyle = rgb(r * k, gg * k, b * k);
      g.fillRect(x + 0.6, y + 0.6, len - 1.2, course - 1.1);
    }
  }
  const gr = g.createLinearGradient(0, y0, 0, y0 + h);
  gr.addColorStop(0, 'rgba(40,30,20,0.10)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,30,20,0.10)');
  g.fillStyle = gr; g.fillRect(x0, y0, w, h);
  g.restore();
}
function stucco(g, x0, y0, w, h, col, rustic) {
  g.fillStyle = col; g.fillRect(x0, y0, w, h);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(60,50,30,${Math.random() * 0.035})`; g.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, 2 + Math.random() * 8, 2 + Math.random() * 8); }
  if (rustic) {
    g.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = y0 + rustic, r = 0; y < y0 + h; y += rustic, r++) { g.fillRect(x0, y, w, 2); for (let x = x0 + (r % 2) * 40; x < x0 + w; x += 80) g.fillRect(x, y - rustic, 2, rustic); }
  }
}
function glass(g, x, y, w, h, variant) {
  const gr = g.createLinearGradient(x, y, x + w * 0.4, y + h);
  gr.addColorStop(0, '#7890a3'); gr.addColorStop(0.45, '#35424f'); gr.addColorStop(1, '#1c242c');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  if (variant === 1) { g.fillStyle = 'rgba(226,206,160,0.8)'; g.fillRect(x, y, w * 0.26, h); g.fillRect(x + w * 0.74, y, w * 0.26, h); }
  if (variant === 2) { g.fillStyle = 'rgba(238,234,224,0.88)'; g.fillRect(x, y, w, h * 0.38); }
  if (variant === 3) { g.fillStyle = 'rgba(255,208,130,0.32)'; g.fillRect(x, y + h * 0.35, w, h * 0.65); }
  g.fillStyle = 'rgba(255,255,255,0.13)';
  g.beginPath(); g.moveTo(x + w * 0.08, y + h); g.lineTo(x + w * 0.42, y); g.lineTo(x + w * 0.58, y); g.lineTo(x + w * 0.24, y + h); g.fill();
}
function sash(g, cx, top, w, h, o = {}) {
  const x = cx - w / 2, frame = o.frame || '#f2efe6', px = o.panesX || 3, py = o.panesY ?? 2;
  g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x - 4, top - 4, w + 8, h + 6);
  g.fillStyle = frame; g.fillRect(x, top, w, h);
  glass(g, x + 5, top + 5, w - 10, h - 10, o.variant || 0);
  g.fillStyle = frame; g.fillRect(x, top + h / 2 - 3, w, 6);
  for (let i = 1; i < px; i++) g.fillRect(x + (w * i) / px - 1.2, top, 2.4, h);
  for (const [s0, s1] of [[top, top + h / 2], [top + h / 2, top + h]]) for (let j = 1; j < py + 0; j++) g.fillRect(x, s0 + ((s1 - s0) * j) / py - 1.2, w, 2.4);
}
function lancet(g, cx, top, w, h) {
  g.beginPath(); g.moveTo(cx - w / 2, top + h); g.lineTo(cx - w / 2, top + w * 0.55);
  g.quadraticCurveTo(cx - w / 2, top + w * 0.05, cx, top); g.quadraticCurveTo(cx + w / 2, top + w * 0.05, cx + w / 2, top + w * 0.55);
  g.lineTo(cx + w / 2, top + h); g.closePath();
}

const STOCK = [200, 174, 124], RED = [158, 72, 52], ESTATE = [126, 78, 58];
const SHOP_FRAMES = ['#1f3d2b', '#22304a', '#6e1f24', '#161616', '#e7e2d4', '#2b6764', '#7b5b2e', '#3d2a4a'];
const AWNINGS = [0x2e6b4f, 0xb3262d, 0x21406b, 0xd59a22, 0x6b2a5e, 0x1d1d1d];

function makeKit() {
  const K = {};
  const tex = (w, h, draw, repeat = true) => { const [c, g] = canvas(w, h); draw(g); return toTex(c, repeat); };
  const T = (draw) => tex(512, 256, draw);
  const sill = (g, cx, y, w) => { g.fillStyle = '#e6e0d0'; g.fillRect(cx - w / 2 - 6, y, w + 12, 7); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(cx - w / 2 - 6, y + 7, w + 12, 3); };
  const gauged = (g, cx) => { g.fillStyle = '#b5644b'; g.fillRect(cx - 48, 34, 96, 18); g.fillStyle = 'rgba(255,255,255,.16)'; for (let x = cx - 48; x < cx + 48; x += 6) g.fillRect(x, 34, 1, 18); };
  const lintel = (g, cx) => { g.fillStyle = '#e2dccd'; g.fillRect(cx - 50, 34, 100, 18); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(cx - 50, 50, 100, 2); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(cx - 8, 34, 16, 18); };
  const hood = (g, cx) => { g.fillStyle = '#f6f2e8'; g.fillRect(cx - 52, 44, 104, 170); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(cx - 58, 42, 116, 6); g.fillStyle = '#f8f5ee'; g.fillRect(cx - 58, 32, 116, 10); };
  const windows = (g, head, so, seed, top = 52, h = 150, w = 84) => {
    for (let bay = 0; bay < 2; bay++) { const cx = bay * 256 + 128; head && head(g, cx); sash(g, cx, top, w, h, { ...so, variant: (bay * 3 + seed) % 4 }); sill(g, cx, top + h, w); }
  };
  K.stock = T((g) => { brickWall(g, 0, 0, 512, 256, STOCK, { grey: 0.3, burnt: 0.04 }); windows(g, gauged, { panesX: 3, panesY: 2 }, 0); });
  K.stock2 = T((g) => { brickWall(g, 0, 0, 512, 256, [186, 160, 116], { grey: 0.4, burnt: 0.05 }); windows(g, gauged, { panesX: 2, panesY: 1 }, 2); });
  K.red = T((g) => { brickWall(g, 0, 0, 512, 256, RED, { burnt: 0.12, mortar: '#c9bda6' }); windows(g, lintel, { panesX: 2, panesY: 1 }, 1); });
  K.stucco = T((g) => { stucco(g, 0, 0, 512, 256, '#ebe4d2'); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 246, 512, 4); windows(g, hood, { panesX: 3, panesY: 2 }, 2); });
  K.stuccoPink = T((g) => { stucco(g, 0, 0, 512, 256, '#eed9cc'); windows(g, hood, { panesX: 2, panesY: 1 }, 3); });
  K.estate = T((g) => {
    brickWall(g, 0, 0, 512, 256, ESTATE, { burnt: 0.06, mortar: '#b9b2a4' });
    for (let bay = 0; bay < 2; bay++) { const x = bay * 256 + 34; g.fillStyle = '#ecebe6'; g.fillRect(x, 50, 188, 104); glass(g, x + 5, 55, 178, 94, (bay * 2 + 1) % 4); g.fillStyle = '#ecebe6'; g.fillRect(x + 92, 50, 5, 104); g.fillRect(x, 86, 188, 4); }
    g.fillStyle = '#8f8c85'; g.fillRect(0, 172, 512, 4); for (let x = 0; x < 512; x += 14) g.fillRect(x, 172, 3, 24);
    g.fillStyle = '#cbc8bf'; g.fillRect(0, 196, 512, 36); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 232, 512, 6);
  });
  K.estate2 = T((g) => {
    brickWall(g, 0, 0, 512, 256, [170, 120, 86], { burnt: 0.1, mortar: '#bdb5a5' });
    for (let bay = 0; bay < 2; bay++) { const x = bay * 256 + 60; g.fillStyle = '#e9e7e0'; g.fillRect(x, 60, 136, 120); glass(g, x + 5, 65, 126, 110, (bay + 2) % 4); g.fillStyle = '#e9e7e0'; g.fillRect(x + 66, 60, 4, 120); }
    g.fillStyle = '#d8d5cc'; g.fillRect(0, 226, 512, 14);
  });
  K.modern = T((g) => {
    g.fillStyle = '#d6d4cd'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#bebbb3'; g.fillRect(0, 206, 512, 50);
    glass(g, 0, 26, 512, 176, 0); g.fillStyle = '#3b4148';
    for (let x = 0; x <= 512; x += 64) g.fillRect(x - 2, 26, 4, 176);
    g.fillRect(0, 24, 512, 4); g.fillRect(0, 200, 512, 6);
  });
  K.stone = T((g) => {
    g.fillStyle = '#c3b89e'; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(0,0,0,.12)';
    for (let y = 0, r = 0; y < 256; y += 22, r++) { g.fillRect(0, y, 512, 2); for (let x = (r % 2) * 30; x < 512; x += 60) g.fillRect(x, y, 2, 22); }
    for (let bay = 0; bay < 2; bay++) {
      const cx = bay * 256 + 128;
      g.fillStyle = '#a3977d'; lancet(g, cx, 30, 74, 196); g.fill();
      g.fillStyle = '#26303a'; lancet(g, cx, 38, 60, 184); g.fill();
      g.strokeStyle = 'rgba(190,175,140,.55)'; g.lineWidth = 2; g.save(); lancet(g, cx, 38, 60, 184); g.clip();
      for (let k = -200; k < 200; k += 16) { g.beginPath(); g.moveTo(cx + k, 20); g.lineTo(cx + k + 200, 240); g.stroke(); g.beginPath(); g.moveTo(cx + k, 20); g.lineTo(cx + k - 200, 240); g.stroke(); }
      g.restore();
    }
  });
  K.plain = T((g) => brickWall(g, 0, 0, 512, 256, STOCK, { grey: 0.3 }));
  K.plainRed = T((g) => brickWall(g, 0, 0, 512, 256, RED, { burnt: 0.1, mortar: '#c9bda6' }));

  // Ground floor: door + window unit (5 m)
  const doorUnit = (bg, doorCol, so) => T((g) => {
    bg(g);
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 228, 512, 28);
    const dx = 150, dw = 66, dtop = 82, dbot = 234;
    g.fillStyle = '#f3efe5'; g.fillRect(dx - dw / 2 - 14, dtop - 46, dw + 28, dbot - dtop + 46);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(dx - dw / 2 - 18, dtop - 50, dw + 36, 6);
    g.fillStyle = '#2b3540'; g.beginPath(); g.arc(dx, dtop, dw / 2, Math.PI, 0); g.fill();
    g.strokeStyle = '#f3efe5'; g.lineWidth = 2.5;
    for (let a = 1; a < 6; a++) { g.beginPath(); g.moveTo(dx, dtop); g.lineTo(dx + Math.cos(Math.PI + (a * Math.PI) / 6) * dw / 2, dtop + Math.sin(Math.PI + (a * Math.PI) / 6) * dw / 2); g.stroke(); }
    g.fillStyle = doorCol; g.fillRect(dx - dw / 2, dtop, dw, dbot - dtop);
    g.fillStyle = 'rgba(255,255,255,.09)';
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(dx - dw / 2 + 9 + i * 27, dtop + 10 + j * 72, 21, 62);
    g.fillStyle = '#d0aa45'; g.beginPath(); g.arc(dx + dw / 2 - 11, dtop + 78, 3.2, 0, 7); g.fill(); g.fillRect(dx - 9, dtop + 64, 18, 4);
    g.fillStyle = '#dcd8cc'; g.fillRect(dx - dw / 2 - 16, dbot, dw + 32, 11); g.fillStyle = '#c8c3b6'; g.fillRect(dx - dw / 2 - 24, dbot + 11, dw + 48, 11);
    sash(g, 362, 62, 116, 158, { ...so, variant: 1 }); sill(g, 362, 220, 116);
  });
  K.door_stock = doorUnit((g) => brickWall(g, 0, 0, 512, 256, STOCK, { grey: 0.3 }), '#15181c', { panesX: 3, panesY: 2 });
  K.door_stock_blue = doorUnit((g) => brickWall(g, 0, 0, 512, 256, [186, 160, 116], { grey: 0.4 }), '#1e2d4a', { panesX: 2, panesY: 1 });
  K.door_red = doorUnit((g) => brickWall(g, 0, 0, 512, 256, RED, { burnt: 0.1, mortar: '#c9bda6' }), '#1f4a32', { panesX: 2, panesY: 1 });
  K.door_stucco = doorUnit((g) => stucco(g, 0, 0, 512, 256, '#ece5d3', 23), '#14171a', { panesX: 3, panesY: 2 });
  K.door_stucco_red = doorUnit((g) => stucco(g, 0, 0, 512, 256, '#eee7d6', 23), '#6b1e22', { panesX: 3, panesY: 2 });

  // Shopfronts (6 m), painted timber in a range of colours, a few behind roller shutters
  const shopUnit = (frame, shutter) => T((g) => {
    g.fillStyle = frame; g.fillRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(14, 4, 484, 40); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 44, 512, 6);
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, 14, 256); g.fillRect(498, 0, 14, 256);
    if (shutter) {
      g.fillStyle = '#a6aaae'; g.fillRect(16, 52, 480, 176); g.fillStyle = 'rgba(0,0,0,.13)';
      for (let y = 52; y < 228; y += 5) g.fillRect(16, y, 480, 1.6);
      g.strokeStyle = ['#d23b6b', '#2f8fd6', '#1f1f1f'][Math.floor(Math.random() * 3)]; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); let x = 120 + Math.random() * 200, y = 150; g.moveTo(x, y);
      for (let i = 0; i < 7; i++) { x += 12 + Math.random() * 16; y = 130 + Math.random() * 40; g.quadraticCurveTo(x - 10, y - 30, x, y); }
      g.stroke();
    } else {
      glass(g, 20, 56, 472, 168, 0);
      for (let i = 0; i < 30; i++) { const x = 28 + Math.random() * 450; if (x > 86 && x < 164) continue; g.fillStyle = `hsl(${Math.random() * 360},45%,${42 + Math.random() * 28}%)`; g.fillRect(x, 176 + Math.random() * 30, 8 + Math.random() * 16, 14 + Math.random() * 22); }
      g.fillStyle = 'rgba(255,255,255,.78)'; g.fillRect(380, 80, 42, 58); g.fillStyle = 'rgba(200,40,40,.7)'; g.fillRect(384, 86, 34, 10);
      g.fillStyle = frame; g.fillRect(88, 56, 72, 170); g.fillStyle = '#1a2129'; g.fillRect(96, 62, 56, 164);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(100, 66, 48, 90);
      g.fillStyle = frame; g.fillRect(20, 96, 472, 5); g.fillRect(330, 56, 6, 168);
    }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(14, 224, 484, 32); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(30, 230, 250, 20); g.fillRect(300, 230, 180, 20);
  });
  SHOP_FRAMES.forEach((f, i) => { K['shop' + i] = shopUnit(f, false); });
  K.shutter0 = shopUnit('#3a3a3a', true); K.shutter1 = shopUnit('#22304a', true);

  // Roofs and street-level surfaces
  K.slate = tex(256, 256, (g) => {
    g.fillStyle = '#4a505b'; g.fillRect(0, 0, 256, 256);
    for (let y = 0, r = 0; y < 256; y += 16, r++) for (let x = -(r % 2) * 11; x < 256; x += 22) {
      const k = 0.85 + Math.random() * 0.3; g.fillStyle = rgb(78 * k, 84 * k, 96 * k); g.fillRect(x + 1, y + 1, 20, 14);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 1, y + 13, 20, 2);
    }
  });
  K.tiles = tex(256, 256, (g) => {
    g.fillStyle = '#7a3b2b'; g.fillRect(0, 0, 256, 256);
    for (let y = 0, r = 0; y < 256; y += 12, r++) for (let x = -(r % 2) * 8; x < 256; x += 16) {
      const k = 0.82 + Math.random() * 0.3; g.fillStyle = rgb(160 * k, 78 * k, 56 * k); g.fillRect(x + 1, y + 1, 14, 10); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 1, y + 9, 14, 2);
    }
  });
  K.flat = tex(256, 256, (g) => {
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2500; i++) { const v = 150 + Math.random() * 100; g.fillStyle = rgb(v, v, v); g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 12; i++) g.fillRect(0, Math.random() * 256, 256, 2);
  });
  K.noise = tex(256, 256, (g) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++) { const v = 200 + Math.random() * 55; g.fillStyle = rgb(v, v, v); g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 24, 0, 7); g.fill(); }
  });
  K.grass = tex(256, 256, (g) => {
    g.fillStyle = '#7f9a5a'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 7000; i++) { g.fillStyle = `hsl(${78 + Math.random() * 30},${30 + Math.random() * 25}%,${28 + Math.random() * 22}%)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 2.5); }
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(90,80,40,${Math.random() * 0.12})`; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 26, 0, 7); g.fill(); }
  });
  K.railing = tex(128, 64, (g) => {
    g.clearRect(0, 0, 128, 64); g.fillStyle = '#121212';
    for (let i = 0; i < 4; i++) { const x = 14 + i * 32; g.fillRect(x, 8, 4, 56); g.beginPath(); g.moveTo(x - 3, 9); g.lineTo(x + 2, 0); g.lineTo(x + 7, 9); g.fill(); }
    g.fillRect(0, 12, 128, 3); g.fillRect(0, 56, 128, 3);
  });
  K.awning = tex(64, 64, (g) => { for (let x = 0; x < 64; x += 16) { g.fillStyle = '#ffffff'; g.fillRect(x, 0, 8, 64); g.fillStyle = '#9a9a9a'; g.fillRect(x + 8, 0, 8, 64); } g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, 54, 64, 10); });
  return K;
}

// Shop sign atlas: 4 x 32 slots of 512 x 64 px
const SIGN_COLS = 4, SIGN_ROWS = 32;
function signStyle(name, kind) {
  const h = hashStr(name);
  const pick = (a) => a[Math.floor(h * a.length) % a.length];
  if (kind === 'pub' || kind === 'bar') return { bg: pick(['#1d3b2a', '#4a1418', '#111111', '#1f2c45']), fg: '#d9b45a', font: 'bold 36px Georgia, "Times New Roman", serif', upper: true, gold: true };
  if (['cafe', 'restaurant', 'bakery', 'ice_cream', 'deli', 'internet_cafe'].includes(kind)) return { bg: pick(['#2f5d50', '#efe8d6', '#7a2e2e', '#24323f', '#c8553d', '#f2c14e', '#111111']), font: '700 34px "Bricolage Grotesque", "Avenir Next", sans-serif' };
  if (['fast_food'].includes(kind)) return { bg: pick(['#d32f2f', '#f4b400', '#1b5e20', '#0d47a1', '#e65100']), font: '800 34px Overpass, Arial, sans-serif', upper: true };
  if (['pharmacy', 'dentist', 'doctors', 'optician'].includes(kind)) return { bg: pick(['#0b6e4f', '#ffffff', '#00539f']), font: '700 32px Overpass, Arial, sans-serif' };
  return { bg: pick(['#ffffff', '#1c1c1c', '#0f4c81', '#b71c1c', '#ffd23f', '#2e7d32', '#5e35b1', '#ececec', '#263238']), font: '800 32px Overpass, Arial, sans-serif', upper: h > 0.5 };
}
function drawSign(g, x, y, w, h, name, kind) {
  const s = signStyle(name, kind);
  g.fillStyle = s.bg; g.fillRect(x, y, w, h);
  const light = (() => { const c = new THREE.Color(s.bg); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.6; })();
  const fg = s.fg || (light ? '#161616' : '#fbf8ef');
  g.strokeStyle = s.gold ? '#b08a3a' : (light ? 'rgba(0,0,0,.25)' : 'rgba(255,255,255,.3)'); g.lineWidth = 3; g.strokeRect(x + 5, y + 5, w - 10, h - 10);
  let text = s.upper ? name.toUpperCase() : name;
  g.font = s.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  const m = g.measureText(text).width, maxW = w - 30;
  g.save(); g.translate(x + w / 2, y + h / 2 + 2);
  if (m > maxW) g.scale(maxW / m, 1);
  if (s.gold) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(text, 2, 2); g.fillStyle = fg; }
  g.fillText(text, 0, 0); g.restore();
}

// Emit a vertical quad along edge a→b, facing (nx,nz); u0..u1 horizontally, v0..v1 vertically.
function vquad(buf, a, b, y0, y1, nx, nz, col, u0, u1, v0, v1, off = 0) {
  const ax = a[0] + nx * off, az = a[1] + nz * off, bx = b[0] + nx * off, bz = b[1] + nz * off;
  buf.v(ax, y0, az, nx, 0, nz, col, u0, v0); buf.v(bx, y0, bz, nx, 0, nz, col, u1, v0); buf.v(bx, y1, bz, nx, 0, nz, col, u1, v1);
  buf.v(ax, y0, az, nx, 0, nz, col, u0, v0); buf.v(bx, y1, bz, nx, 0, nz, col, u1, v1); buf.v(ax, y1, az, nx, 0, nz, col, u0, v1);
}
function quad3(buf, A, B, Cc, Dd, col, uv) {
  const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Dd[0] - A[0], vy = Dd[1] - A[1], vz = Dd[2] - A[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
  const P = [A, B, Cc, A, Cc, Dd], U = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]];
  for (let i = 0; i < 6; i++) buf.v(P[i][0], P[i][1], P[i][2], nx, ny, nz, col, U[i][0], U[i][1]);
}
function tri3(buf, A, B, Cc, n, col, uv) { for (const [p, t] of [[A, uv[0]], [B, uv[1]], [Cc, uv[2]]]) buf.v(p[0], p[1], p[2], n[0], n[1], n[2], col, t[0], t[1]); }

function buildBuildings(W, D, N, grow) {
  const K = W.kit;
  const mats = {};
  const matFor = (key) => mats[key] || (mats[key] = new THREE.MeshLambertMaterial({ map: K[key], vertexColors: true, side: THREE.DoubleSide }));
  const bufs = new Map();
  const B = (key) => { let b = bufs.get(key); if (!b) bufs.set(key, b = new Buf(true)); return b; };
  const roofFlat = new Buf(false, 0.22), trim = new Buf(false), signB = new Buf(true), awnB = new Buf(true), railB = new Buf(true);
  const edgeGrid = new Grid(20);
  const blds = [];
  const nearestRoad = (x, z) => {
    let best = null, bd = 1e9, bx = 0, bz = 0;
    for (const s of W.roadGrid.near(x, z)) {
      const [ax, az, cx, cz, w] = s, dx = cx - ax, dz = cz - az, L = dx * dx + dz * dz;
      const t = L ? clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1) : 0, px = ax + dx * t, pz = az + dz * t;
      const d = Math.hypot(x - px, z - pz) - w / 2;
      if (d < bd) { bd = d; best = s; bx = px; bz = pz; }
    }
    return best ? { s: best, d: bd, x: bx, z: bz } : null;
  };

  // pass 1: footprints, edges, street frontage
  for (const [h, ni, st, f, bti, rsi] of D.buildings) {
    const P = pts(f); if (P.length < 3) continue;
    let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; }
    const sign = A > 0 ? 1 : -1, area = Math.abs(A) / 2;
    let minx = 1e9, minz = 1e9, maxx = -1e9, maxz = -1e9, cx = 0, cz = 0;
    const edges = [];
    const bi = blds.length;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1e-6;
      const nx = (dz / len) * sign, nz = (-dx / len) * sign, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const r = nearestRoad(mx + nx * 4, mz + nz * 4);
      const facing = !!r && ((r.x - mx) * nx + (r.z - mz) * nz) > 0.5 * Math.hypot(r.x - mx, r.z - mz);
      edges.push({ a, b, len, nx, nz, mx, mz, road: r ? r.s[5] : '', gap: r ? Math.max(0, Math.hypot(r.x - mx, r.z - mz) - r.s[4] / 2) : 99, facing, signs: [] });
      minx = Math.min(minx, a[0]); minz = Math.min(minz, a[1]); maxx = Math.max(maxx, a[0]); maxz = Math.max(maxz, a[1]); cx += a[0]; cz += a[1];
      edgeGrid.addBox(Math.min(a[0], b[0]) - 14, Math.min(a[1], b[1]) - 14, Math.max(a[0], b[0]) + 14, Math.max(a[1], b[1]) + 14, [bi, i]);
      W.wallGrid.addBox(Math.min(a[0], b[0]) - 1, Math.min(a[1], b[1]) - 1, Math.max(a[0], b[0]) + 1, Math.max(a[1], b[1]) + 1, [a[0], a[1], b[0], b[1]]);
      grow(a[0], a[1]);
    }
    const bt = bti >= 0 ? N[bti] : 'yes';
    blds.push({ P, h, st, bt, roofShape: rsi >= 0 ? N[rsi] : '', name: ni >= 0 ? N[ni] : '', area, sign, edges, cx: cx / P.length, cz: cz / P.length, bbox: [minx, minz, maxx, maxz], shop: false });
  }

  // pass 2: put real shop and pub names on the nearest street-facing wall
  const signs = [];
  for (const p of D.pois) {
    const [name, kind, x, z] = p;
    if (NO_SIGN.has(kind) || !name || name.length > 40) continue;
    let best = null, bs = 1e9;
    for (const [bi, i] of edgeGrid.near(x, z)) {
      const e = blds[bi].edges[i]; if (e.len < 2.6) continue;
      const d = segDist(x, z, e.a[0], e.a[1], e.b[0], e.b[1]);
      const score = d + (e.facing ? 0 : 10) + (e.gap > 18 ? 8 : 0);
      if (d < 16 && score < bs) { bs = score; best = [bi, i]; }
    }
    if (!best) continue;
    const b = blds[best[0]], e = b.edges[best[1]];
    const t = clamp(((x - e.a[0]) * (e.b[0] - e.a[0]) + (z - e.a[1]) * (e.b[1] - e.a[1])) / (e.len * e.len), 0, 1);
    e.signs.push({ name, kind, s: t * e.len });
    e.shopEdge = true; b.shop = true;
  }

  // pass 3: classify each building as a Camberwell type
  for (const b of blds) {
    const front = b.edges.filter((e) => e.facing && e.gap < 22).sort((p, q) => q.len - p.len)[0];
    b.front = front;
    const street = front ? front.road : '';
    const hasShopStreet = b.edges.some((e) => e.facing && SHOP_STREETS.has(e.road) && e.gap < 9);
    b.type = (b.st === 4 || b.bt === 'church' || b.bt === 'chapel') ? 'church'
      : (b.bt === 'bandstand' || b.bt === 'pavilion') ? 'pavilion'
      : (COMMERCIAL.has(b.bt) || b.area > 1400) ? 'modern'
      : (b.h < 4.6 || SHEDS.has(b.bt)) ? 'shed'
      : ((b.bt === 'apartments' && (b.h >= 11 || b.area > 380)) || b.h >= 14.5 || (b.area > 520 && b.h >= 9)) ? 'estate'
      : (b.shop || (hasShopStreet && b.area < 900)) ? 'shop'
      : (GEORGIAN.has(street)) ? 'georgian' : 'victorian';
    // neighbouring houses in a terrace share a look: hash street + 40 m block
    const blockKey = street + '|' + Math.round(b.cx / 40) + '|' + Math.round(b.cz / 40);
    const r = hashStr(blockKey), r2 = hashStr(blockKey + 'x');
    b.upper = b.type === 'georgian' ? (r < 0.55 ? 'stock' : r < 0.8 ? 'stucco' : 'stock2')
      : b.type === 'victorian' ? (r < 0.4 ? 'stock2' : r < 0.78 ? 'red' : r < 0.93 ? 'stucco' : 'stuccoPink')
      : b.type === 'shop' ? (r < 0.4 ? 'stock' : r < 0.72 ? 'red' : r < 0.9 ? 'stucco' : 'stock2')
      : b.type === 'estate' ? (r < 0.6 ? 'estate' : 'estate2')
      : b.type === 'modern' ? 'modern' : b.type === 'church' ? 'stone' : b.type === 'pavilion' ? 'stucco' : (r < 0.7 ? 'plain' : 'plainRed');
    b.door = b.upper === 'stucco' || b.upper === 'stuccoPink' ? (r2 < 0.6 ? 'door_stucco' : 'door_stucco_red')
      : b.upper === 'red' ? 'door_red' : b.type === 'georgian' ? (r2 < 0.5 ? 'door_stucco' : 'door_stock') : (r2 < 0.5 ? 'door_stock' : 'door_stock_blue');
    b.parapet = b.type === 'georgian' || b.type === 'shop';
  }

  // pass 4: geometry
  const chimneys = [], spires = [];
  const PLAIN_V0 = 0.87, PLAIN_V1 = 0.98;
  let signSlot = 0;
  const [sc, sg] = canvas(512 * SIGN_COLS, 64 * SIGN_ROWS);
  for (const b of blds) {
    const col = new THREE.Color().setScalar(0.9 + hashStr(b.cx + ',' + b.cz) * 0.14);
    const hh = b.h, isShed = b.type === 'shed' || b.type === 'pavilion';
    const gTop = Math.min(GF, hh), floors = Math.max(1, Math.round((hh - gTop) / FLOOR));
    for (let i = 0; i < b.edges.length; i++) {
      const e = b.edges[i], { a, b: c, len, nx, nz } = e;
      const nb = len < 2.2 ? len / BAY : Math.max(1, Math.round(len / BAY));
      if (isShed) { vquad(B(b.upper), a, c, 0, hh, nx, nz, col, 0, len / 7.2, 0, hh / 3.1); continue; }
      let gKey = b.upper, gu = nb / 2;
      const shopFront = e.shopEdge || (b.type === 'shop' && e.facing && e.gap < 10 && SHOP_STREETS.has(e.road));
      if (shopFront && len > 2.5 && b.type !== 'church') {
        const hsh = hashStr(e.mx + ':' + e.mz);
        gKey = !e.shopEdge && hsh < 0.22 ? (hsh < 0.11 ? 'shutter0' : 'shutter1') : 'shop' + Math.floor(hsh * SHOP_FRAMES.length);
        gu = Math.max(1, Math.round(len / 6));
      } else if ((b.type === 'georgian' || b.type === 'victorian') && e.facing && e.gap < 24 && len > 3.2) {
        gKey = b.door; gu = Math.max(1, Math.round(len / 5));
      }
      vquad(B(gKey), a, c, 0, gTop, nx, nz, col, 0, gu, 0, 1);
      if (hh > gTop + 0.2) vquad(B(b.upper), a, c, gTop, hh, nx, nz, col, 0, nb / 2, 0, floors);
      if (b.parapet) {
        vquad(B(b.upper), a, c, hh, hh + 0.9, nx, nz, col, 0, nb / 2, PLAIN_V0, PLAIN_V1);
        const cc = b.upper.startsWith('stucco') ? new THREE.Color(0xf3eee2) : new THREE.Color(0xe7e1d1);
        vquad(trim, a, c, hh - 0.25, hh + 0.02, nx, nz, cc, 0, 0, 0, 0, 0.12);
        vquad(trim, a, c, hh + 0.82, hh + 0.95, nx, nz, cc, 0, 0, 0, 0, 0.06);
      }
      if (gKey.startsWith('shop') || gKey.startsWith('shutter')) vquad(trim, a, c, gTop - 0.1, gTop + 0.08, nx, nz, new THREE.Color(0x3a3a3a), 0, 0, 0, 0, 0.15);
      // black iron railings in front of terraced houses that have a front area
      if ((b.type === 'georgian' || b.type === 'victorian') && e.facing && e.gap > 3.4 && e.gap < 14 && len > 2.5) {
        const o = 1.5;
        vquad(railB, [a[0] + nx * o, a[1] + nz * o], [c[0] + nx * o, c[1] + nz * o], 0, 1.05, nx, nz, col, 0, len / 0.55, 0, 1);
      }
      // shop signs and awnings
      if (e.signs.length) {
        e.signs.sort((p, q) => p.s - q.s);
        let cursor = 0.15;
        for (const s of e.signs) {
          if (signSlot >= SIGN_COLS * SIGN_ROWS) break;
          const want = clamp(s.name.length * 0.34 + 1.2, 2.6, 6.5);
          const w = Math.min(want, len - 0.3);
          let start = clamp(s.s - w / 2, cursor, len - w - 0.15);
          if (start < cursor - 1e-3 || w < 2) continue;
          cursor = start + w + 0.2;
          const ex = (c[0] - a[0]) / len, ez = (c[1] - a[1]) / len;
          // text must read left-to-right for someone facing the wall
          const rx = nz, rz = -nx, flip = ex * rx + ez * rz < 0;
          const p0 = [a[0] + ex * start, a[1] + ez * start], p1 = [a[0] + ex * (start + w), a[1] + ez * (start + w)];
          const col_ = signSlot % SIGN_COLS, row = Math.floor(signSlot / SIGN_COLS);
          drawSign(sg, col_ * 512, row * 64, 512, 64, s.name, s.kind);
          const u0 = col_ / SIGN_COLS, u1 = (col_ + 1) / SIGN_COLS, v1 = 1 - row / SIGN_ROWS, v0 = 1 - (row + 1) / SIGN_ROWS;
          const y0 = gTop - 0.62, y1 = gTop - 0.08;
          vquad(signB, p0, p1, y0, y1, nx, nz, new THREE.Color(1, 1, 1), flip ? u1 : u0, flip ? u0 : u1, v0, v1, 0.18);
          signSlot++;
          if (['cafe', 'restaurant', 'bakery', 'deli', 'ice_cream', 'greengrocer', 'butcher', 'convenience', 'grocery'].includes(s.kind)) {
            const acol = new THREE.Color(AWNINGS[Math.floor(hashStr(s.name + 'a') * AWNINGS.length)]);
            const out = 1.5, top = y0 - 0.05, bot = top - 0.55;
            quad3(awnB, [p0[0] + nx * 0.2, top, p0[1] + nz * 0.2], [p1[0] + nx * 0.2, top, p1[1] + nz * 0.2], [p1[0] + nx * out, bot, p1[1] + nz * out], [p0[0] + nx * out, bot, p0[1] + nz * out], acol, [[0, 1], [w / 1.2, 1], [w / 1.2, 0], [0, 0]]);
          }
        }
      }
    }
    // roofs
    const roof = roofFor(b);
    if (roof) emitPitched(b, roof, col); else {
      const rc = new THREE.Color().setScalar(b.type === 'modern' || b.type === 'estate' ? 0.62 : 0.5);
      polyFill(roofFlat, b.P, hh + (isShed ? 0 : 0.02), rc);
      if (b.parapet || b.type === 'victorian') addChimneys(b, axisFor(b), hh, hh, 1.7);
    }
    if (b.type === 'church' && (/giles/i.test(b.name) || b.area > 900)) spires.push(b);
    const poly = { P: b.P, h: b.h + (roof ? roof.rh : 0), name: b.name, cx: (b.bbox[0] + b.bbox[2]) / 2, cz: (b.bbox[1] + b.bbox[3]) / 2 };
    W.bldGrid.addBox(b.bbox[0], b.bbox[1], b.bbox[2], b.bbox[3], poly);
    W.polys.push(poly);
  }

  function axisFor(b) {
    if (b.front && b.front.len > 2.5) return Math.atan2(b.front.b[1] - b.front.a[1], b.front.b[0] - b.front.a[0]);
    let best = 0, ba = 1e18;
    for (const e of b.edges) {
      const th = Math.atan2(e.b[1] - e.a[1], e.b[0] - e.a[0]), ux = Math.cos(th), uz = Math.sin(th);
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (const [x, z] of b.P) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const ar = (u1 - u0) * (v1 - v0); if (ar < ba) { ba = ar; best = (u1 - u0) >= (v1 - v0) ? th : th + Math.PI / 2; }
    }
    return best;
  }
  function frame(b, th) {
    const ux = Math.cos(th), uz = Math.sin(th);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (const [x, z] of b.P) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const Wp = (u, v) => [u * ux - v * uz, u * uz + v * ux];
    return { ux, uz, u0, u1, v0, v1, Wp, rect: b.area / Math.max(1, (u1 - u0) * (v1 - v0)) };
  }
  function roofFor(b) {
    const rs = b.roofShape;
    if (rs === 'flat' || b.type === 'modern' || b.type === 'estate' || b.type === 'shed' || b.parapet) return null;
    if (b.type === 'pavilion') return null;
    const th = b.type === 'church' ? axisFor({ ...b, front: null }) : axisFor(b);
    const F = frame(b, th);
    if (F.rect < 0.7 || b.area > 700 && b.type !== 'church') return null;
    const depth = F.v1 - F.v0;
    const rh = b.type === 'church' ? Math.min(depth * 0.75, 10) : Math.min(depth * (rs === 'hipped' ? 0.32 : 0.38), 3.6);
    return { th, F, rh, hipped: rs === 'hipped' || rs === 'half-hipped' || (b.type === 'victorian' && !b.front && b.area > 120), tiles: b.upper === 'red' && hashStr(b.cx + 'r') < 0.3 };
  }
  function emitPitched(b, R, col) {
    const { F, rh } = R, hh = b.h, ov = 0.3, vm = (F.v0 + F.v1) / 2, half = (F.v1 - F.v0) / 2;
    const eaveDrop = (ov * rh) / half;
    const Y = (u, v, y) => { const [x, z] = F.Wp(u, v); return [x, y, z]; };
    const key = R.tiles ? 'tiles' : 'slate';
    const rc = new THREE.Color().setScalar(0.92 + hashStr(b.cx + 's') * 0.12);
    const slopeLen = Math.hypot(half + ov, rh + eaveDrop) / 4;
    const hipIn = R.hipped ? Math.min(half, (F.u1 - F.u0) / 2) : 0;
    const ra = F.u0 + hipIn, rb = F.u1 - hipIn; // ridge ends
    const L = (F.u1 - F.u0) / 4;
    for (const side of [-1, 1]) {
      const ve = side < 0 ? F.v0 - ov : F.v1 + ov;
      quad3(B(key), Y(F.u0 - (R.hipped ? ov : 0), ve, hh - eaveDrop), Y(F.u1 + (R.hipped ? ov : 0), ve, hh - eaveDrop), Y(rb, vm, hh + rh), Y(ra, vm, hh + rh), rc, [[0, 0], [L, 0], [L - hipIn / 4, slopeLen], [hipIn / 4, slopeLen]]);
    }
    for (const [ue, uRidge, dir] of [[F.u0, ra, -1], [F.u1, rb, 1]]) {
      if (R.hipped) {
        const ux = ue + dir * ov;
        quad3(B(key), Y(ux, F.v0 - ov, hh - eaveDrop), Y(ux, F.v1 + ov, hh - eaveDrop), Y(uRidge, vm, hh + rh), Y(uRidge, vm, hh + rh), rc, [[0, 0], [(half * 2) / 4, 0], [half / 4, slopeLen], [half / 4, slopeLen]]);
      } else {
        const n = [F.ux * dir, 0, F.uz * dir];
        tri3(B(b.upper), Y(ue, F.v0, hh), Y(ue, F.v1, hh), Y(ue, vm, hh + rh), n, col, [[0, PLAIN_V0], [(half * 2) / BAY / 2, PLAIN_V0], [half / BAY / 2, PLAIN_V1]]);
      }
    }
    if (b.type !== 'church') addChimneys(b, R.th, hh + rh - 0.55, hh, 1.3, F);
  }
  function addChimneys(b, th, baseY, hh, height, F0) {
    const F = F0 || frame(b, th);
    if (F.rect < 0.6 || F.u1 - F.u0 < 3) return;
    const vm = (F.v0 + F.v1) / 2, us = [];
    const n = Math.max(1, Math.round((F.u1 - F.u0) / 5.2));
    for (let k = 0; k <= n; k++) us.push(lerp(F.u0 + 0.35, F.u1 - 0.35, k / n));
    for (const u of us) { const [x, z] = F.Wp(u, vm); chimneys.push([x, baseY, z, th, height, b.upper]); }
  }

  // chimney stacks with clay pots
  const stackG = new THREE.BoxGeometry(0.6, 1, 1.25); stackG.translate(0, 0.5, 0);
  const potG = new THREE.CylinderGeometry(0.11, 0.13, 0.5, 8); potG.translate(0, 0.25, 0);
  const stacks = new THREE.InstancedMesh(stackG, new THREE.MeshLambertMaterial({ color: 0xffffff }), chimneys.length);
  const pots = new THREE.InstancedMesh(potG, new THREE.MeshLambertMaterial({ color: 0xb4603e }), chimneys.length * 3);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0), tc = new THREE.Color();
  chimneys.forEach(([x, y, z, th, height, up], i) => {
    q.setFromAxisAngle(yAxis, -th); M.compose(p.set(x, y, z), q, s.set(1, height, 1)); stacks.setMatrixAt(i, M);
    stacks.setColorAt(i, up.startsWith('red') ? tc.setRGB(0.6, 0.3, 0.22) : up.startsWith('stucco') ? tc.setRGB(0.9, 0.87, 0.8) : tc.setRGB(0.75, 0.66, 0.48));
    for (let k = 0; k < 3; k++) {
      const off = (k - 1) * 0.36, ox = -Math.sin(th) * off, oz = Math.cos(th) * off;
      M.compose(p.set(x + ox, y + height, z + oz), q.identity(), s.set(1, 0.8 + ((i + k) % 3) * 0.2, 1)); pots.setMatrixAt(i * 3 + k, M);
    }
  });
  for (const m of [stacks, pots]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }

  // St Giles' Church: tower and broach spire, about 64 m tall
  for (const b of spires.slice(0, 2)) {
    const stone = lam(0xb9ad92), dark = lam(0x2a2f36);
    const g = new THREE.Group(); g.position.set(b.cx, 0, b.cz); g.rotation.y = -axisFor({ ...b, front: null });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(7.5, 30, 7.5), stone); tower.position.y = 15; g.add(tower);
    for (const [x, z, ry] of [[3.78, 0, 0], [-3.78, 0, 0], [0, 3.78, Math.PI / 2], [0, -3.78, Math.PI / 2]]) {
      const louvre = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.5, 1.8), dark); louvre.position.set(x, 24, z); louvre.rotation.y = ry; g.add(louvre);
      const louvre2 = louvre.clone(); louvre2.position.set(x * 1, 24, z * 1); louvre2.position.x += ry ? 1.6 : 0; louvre2.position.z += ry ? 0 : 1.6; g.add(louvre2);
    }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 34, 8), lam(0xa79c84)); spire.position.y = 30 + 17; spire.rotation.y = Math.PI / 8; g.add(spire);
    for (const [x, z] of [[3.3, 3.3], [-3.3, 3.3], [3.3, -3.3], [-3.3, -3.3]]) { const pin = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4, 4), stone); pin.position.set(x, 32, z); g.add(pin); }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g);
  }

  // build meshes
  const signTex = toTex(sc, false);
  for (const [key, buf] of bufs) { const m = new THREE.Mesh(buf.geo(), matFor(key)); m.castShadow = m.receiveShadow = true; scene.add(m); }
  const extra = [
    [roofFlat, new THREE.MeshLambertMaterial({ map: K.flat, vertexColors: true, side: THREE.DoubleSide })],
    [trim, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })],
    [signB, new THREE.MeshLambertMaterial({ map: signTex, vertexColors: true, side: THREE.DoubleSide })],
    [awnB, new THREE.MeshLambertMaterial({ map: K.awning, vertexColors: true, side: THREE.DoubleSide })],
    [railB, new THREE.MeshLambertMaterial({ map: K.railing, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.5, transparent: false })],
  ];
  for (const [buf, mat] of extra) if (buf.p.length) { const m = new THREE.Mesh(buf.geo(), mat); m.castShadow = buf !== signB; m.receiveShadow = true; scene.add(m); }
  W.blds = blds;
  W.stats = { signs: signSlot, chimneys: chimneys.length, types: blds.reduce((o, b) => ((o[b.type] = (o[b.type] || 0) + 1), o), {}) };
}

// Street furniture: lamp posts on main roads, bus stop flags and shelters
function buildStreetFurniture(W, roads, pois) {
  const lamps = [];
  for (const r of roads) if (r.kind === 0 && r.P.length > 1) {
    let side = 1;
    walkPath(r.P, r.w >= 10 ? 26 : 34, (x, z, dx, dz) => {
      side = -side; const off = r.w / 2 + 0.55, lx = x + dz * off * side, lz = z - dx * off * side;
      if (!W.insideBuilding(lx, lz)) lamps.push([lx, lz, Math.atan2(-dx * side, -dz * side), r.w >= 10]);
    });
  }
  const postG = new THREE.CylinderGeometry(0.07, 0.11, 1, 8); postG.translate(0, 0.5, 0);
  const headG = new THREE.BoxGeometry(0.9, 0.16, 0.34); headG.translate(0.35, 0, 0);
  const posts = new THREE.InstancedMesh(postG, lam(0x3c4146), lamps.length);
  const heads = new THREE.InstancedMesh(headG, lam(0x2c3034), lamps.length);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  lamps.forEach(([x, z, a, tall], i) => {
    const h = tall ? 8 : 6;
    q.setFromAxisAngle(Y, a); M.compose(p.set(x, 0, z), q, s.set(1, h, 1)); posts.setMatrixAt(i, M);
    M.compose(p.set(x, h, z), q, s.set(1, 1, 1)); heads.setMatrixAt(i, M);
    W.wallGrid.addBox(x - 0.2, z - 0.2, x + 0.2, z + 0.2, [x, z, x, z]);
  });
  for (const m of [posts, heads]) { m.castShadow = true; scene.add(m); }

  const stops = pois.filter((p) => p.kind === 'bus');
  const [c, g] = canvas(128, 128);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#dc241f'; g.lineWidth = 18; g.beginPath(); g.arc(64, 64, 42, 0, 7); g.stroke();
  g.fillStyle = '#0019a8'; g.fillRect(8, 52, 112, 24); g.fillStyle = '#fff'; g.font = 'bold 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BUS STOP', 64, 65);
  const flagMat = new THREE.MeshLambertMaterial({ map: toTex(c, false), side: THREE.DoubleSide });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0xbcd3e0, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
  const frameMat = lam(0x30343a);
  for (const st of stops) {
    const rd = streetNearest(W, st.x, st.z); if (!rd) continue;
    const grp = new THREE.Group(); grp.position.set(st.x, 0, st.z); grp.rotation.y = Math.atan2(rd.dx, rd.dz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), lam(0xdc241f)); pole.position.y = 1.5; grp.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), flagMat); flag.position.set(0, 2.75, 0); flag.rotation.y = Math.PI / 2; grp.add(flag);
    // shelter beside the flag, set back from the kerb, glass panel on the building side
    const shelter = new THREE.Group(); shelter.position.set(0.6 * rd.side, 0, -2.6);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), glassMat); back.rotation.y = Math.PI / 2; back.position.set(0.75 * rd.side, 1.2, 0); shelter.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 3.4), frameMat); roof.position.y = 2.4; shelter.add(roof);
    for (const z of [-1.6, 1.6]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08), frameMat); leg.position.set(0.75 * rd.side, 1.2, z); shelter.add(leg); }
    grp.add(shelter);
    grp.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(grp);
  }
}
function streetNearest(W, x, z) {
  let best = null, bd = 1e9;
  for (const s of W.roadGrid.near(x, z)) {
    const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    const d = segDist(x, z, ax, az, bx, bz);
    if (d < bd) { bd = d; const side = ((x - ax) * dz - (z - az) * dx) > 0 ? 1 : -1; best = { dx: dx / L, dz: dz / L, side }; }
  }
  return best;
}
