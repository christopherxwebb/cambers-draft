// ---------- traffic: buses with real route numbers, cars, parked cars ----------
const BUS_ROUTES = {
  'Camberwell Church Street': ['12', '36', '171', '436'], 'Peckham Road': ['12', '36', '171', '345'],
  'Denmark Hill': ['40', '176', '185', '484'], 'Camberwell Road': ['12', '35', '40', '68', '148', '176'],
  'Camberwell New Road': ['36', '185', '436'], 'Coldharbour Lane': ['35', '45', '345'],
  'Camberwell Green': ['35', '45', '68'], 'Camberwell Station Road': ['35'],
};
function blindTexture(num) {
  const [c, g] = canvas(128, 32);
  g.fillStyle = '#111'; g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#ffb400'; g.font = 'bold 26px Overpass, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(num, 64, 17);
  return toTex(c, false);
}
function makeBus(num) {
  const g = new THREE.Group();
  const red = lam(0xd3271b), glass = lam(0x23272e), black = lam(0x161616), cream = lam(0xf1efe8);
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.9, 10.2), red); body.position.y = 2.35; g.add(body);
  for (const y of [1.95, 3.45]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.85, 9.2), glass); w.position.set(0, y, 0.2); g.add(w); }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 10), cream); roof.position.y = 4.33; g.add(roof);
  const front = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.6, 0.05), glass); front.position.set(0, 2.6, 5.12); g.add(front);
  const blindMat = new THREE.MeshBasicMaterial({ map: blindTexture(num) });
  for (const z of [5.13, -5.13]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), blindMat); b.position.set(0, 3.95, z); if (z < 0) b.rotation.y = Math.PI; g.add(b); }
  const wg = new THREE.BoxGeometry(0.3, 1, 1);
  for (const [x, z] of [[-1.15, 3.4], [1.15, 3.4], [-1.15, -3.2], [1.15, -3.2]]) { const w = new THREE.Mesh(wg, black); w.position.set(x, 0.5, z); g.add(w); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const CAR_COLS = [0xc9ccd1, 0x1d1f24, 0xf2f2f0, 0x24344f, 0x8c1c1c, 0x5d6066, 0x2f4a3a, 0x9fb4c8, 0x6b4a2a, 0xd9c27a];
function makeCar(col) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.72, 4.3), lam(col)); body.position.y = 0.62; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.58, 2.2), lam(0x262b31)); cabin.position.set(0, 1.26, -0.25); g.add(cabin);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.9), lam(col)); top.position.set(0, 1.58, -0.3); g.add(top);
  const wg = new THREE.BoxGeometry(0.24, 0.6, 0.6), black = lam(0x141414);
  for (const [x, z] of [[-0.85, 1.35], [0.85, 1.35], [-0.85, -1.35], [0.85, -1.35]]) { const w = new THREE.Mesh(wg, black); w.position.set(x, 0.32, z); g.add(w); }
  const lightM = lam(0xfff6d8), tailM = lam(0xb3141b);
  for (const x of [-0.6, 0.6]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.04), lightM); h.position.set(x, 0.78, 2.16); g.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.04), tailM); t.position.set(x, 0.78, -2.16); g.add(t);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// carriageway lookup over every road (named or not), so street furniture keeps off the tarmac
function buildCarGrid(W, roads) {
  W.carGrid = new Grid(20);
  roads.forEach((r, ri) => {
    if (r.kind > 1) return;
    for (let i = 0; i < r.P.length - 1; i++) {
      const [ax, az] = r.P[i], [bx, bz] = r.P[i + 1], pad = r.w / 2 + 2;
      W.carGrid.addBox(Math.min(ax, bx) - pad, Math.min(az, bz) - pad, Math.max(ax, bx) + pad, Math.max(az, bz) + pad, [ax, az, bx, bz, r.w, ri]);
    }
  });
  W.onCarriageway = (x, z, margin = 0, except = -1) => {
    for (const s of W.carGrid.near(x, z)) if (s[5] !== except && segDist(x, z, s[0], s[1], s[2], s[3]) < s[4] / 2 + margin) return true;
    return false;
  };
}
function buildParkedCars(W, roads) {
  const spots = [];
  roads.forEach((r, ri) => {
    if (r.kind !== 0 || !['residential', 'unclassified', 'living_street'].includes(r.hw) || r.P.length < 2) return;
    const cum = pathLen(r.P), L = cum[cum.length - 1]; if (L < 30) return;
    let d = 0;
    walkPath(r.P, 5.6, (x, z, dx, dz) => {
      d += 5.6;
      if (d < 11 || d > L - 11) return;
      for (const side of [-1, 1]) {
        if (rnd() < 0.3) continue;
        const off = r.w / 2 - 1.05, px = x + dz * off * side, pz = z - dx * off * side;
        if (W.onCarriageway(px, pz, 1.2, ri) || W.insideBuilding(px, pz)) continue;
        spots.push([px, pz, Math.atan2(dx * side, dz * side), CAR_COLS[Math.floor(rnd() * CAR_COLS.length)]]);
      }
    });
  });
  const bodyG = new THREE.BoxGeometry(1.8, 0.72, 4.2); bodyG.translate(0, 0.62, 0);
  const cabG = new THREE.BoxGeometry(1.6, 0.6, 2.2); cabG.translate(0, 1.27, -0.25);
  const wheelG = new THREE.BoxGeometry(1.86, 0.56, 0.56); wheelG.translate(0, 0.3, 0);
  const bodies = new THREE.InstancedMesh(bodyG, new THREE.MeshLambertMaterial({ color: 0xffffff }), spots.length);
  const cabs = new THREE.InstancedMesh(cabG, lam(0x262b31), spots.length);
  const wheels = new THREE.InstancedMesh(wheelG, lam(0x141414), spots.length * 2);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  spots.forEach(([x, z, a, col], i) => {
    q.setFromAxisAngle(Y, a);
    M.compose(p.set(x, 0, z), q, s1); bodies.setMatrixAt(i, M); cabs.setMatrixAt(i, M); bodies.setColorAt(i, c.setHex(col));
    for (const k of [0, 1]) { const off = k ? 1.35 : -1.35; M.compose(p.set(x + Math.sin(a) * off, 0, z + Math.cos(a) * off), q, s1); wheels.setMatrixAt(i * 2 + k, M); }
    // solid: four sides of the car's footprint
    const fx = Math.sin(a), fz = Math.cos(a), rx = fz, rz = -fx, hx = 0.92, hz = 2.12;
    const C = [[hx, hz], [hx, -hz], [-hx, -hz], [-hx, hz]].map(([u, v]) => [x + rx * u + fx * v, z + rz * u + fz * v]);
    for (let k = 0; k < 4; k++) { const A = C[k], B = C[(k + 1) % 4]; W.wallGrid.addBox(Math.min(A[0], B[0]) - 1, Math.min(A[1], B[1]) - 1, Math.max(A[0], B[0]) + 1, Math.max(A[1], B[1]) + 1, [A[0], A[1], B[0], B[1]]); }
  });
  for (const m of [bodies, cabs, wheels]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  W.parked = spots.length;
}

// ---------- physical contact with people and vehicles ----------
function toLocal(o, heading, x, z) {
  const fx = Math.sin(heading), fz = Math.cos(heading), rx = x - o.x, rz = z - o.z;
  return [rx * fz - rz * fx, rx * fx + rz * fz]; // [lateral, along]
}
function resolveContacts(dt) {
  for (const mv of movers) {
    const o = mv.mesh.position;
    if (mv.kind === 'ped') {
      const dx = player.x - o.x, dz = player.z - o.z, d = Math.hypot(dx, dz), r = RADIUS + 0.34;
      if (d < r && d > 1e-4) { player.x = o.x + (dx / d) * r; player.z = o.z + (dz / d) * r; }
      continue;
    }
    const [hx, hz] = mv.half, [lx, lz] = toLocal(o, mv.heading, player.x, player.z);
    const ex = hx + RADIUS, ez = hz + RADIUS;
    if (Math.abs(lx) >= ex || Math.abs(lz) >= ez) continue;
    // hit by the front of a moving vehicle: knocked over
    if (mv.cur > 2.5 && lz > hz - 1.2 && player.down <= 0) knockDown(mv);
    let nlx = lx, nlz = lz;
    if (ex - Math.abs(lx) < ez - Math.abs(lz)) nlx = Math.sign(lx || 1) * ex; else nlz = Math.sign(lz || 1) * ez;
    const fx = Math.sin(mv.heading), fz = Math.cos(mv.heading);
    player.x = o.x + nlx * fz + nlz * fx; player.z = o.z - nlx * fx + nlz * fz;
  }
  [player.x, player.z] = collide(world, player.x, player.z);
}
function knockDown(mv) {
  player.down = 1.8; player.speed = 0;
  const fx = Math.sin(mv.heading), fz = Math.cos(mv.heading), [lx] = toLocal(mv.mesh.position, mv.heading, player.x, player.z);
  const side = Math.sign(lx || 1);
  player.vx = fx * mv.cur * 0.5 + fz * side * 4; player.vz = fz * mv.cur * 0.5 - fx * side * 4;
  game.onHit(mv);
}
function updateVehicleSpeed(mv, dt) {
  let target = mv.speed;
  const o = mv.mesh.position;
  const [pl, pa] = toLocal(o, mv.heading, player.x, player.z);
  if (pa > 0 && pa < mv.half[1] + 8 && Math.abs(pl) < mv.half[0] + 1.1) target = 0; // brake for the player
  for (const o2 of movers) {
    if (o2 === mv || o2.kind === 'ped') continue;
    const [l, a] = toLocal(o, mv.heading, o2.mesh.position.x, o2.mesh.position.z);
    if (a > 0 && a < mv.half[1] + o2.half[1] + 3.5 && Math.abs(l) < 1.5) { target = 0; break; }
  }
  mv.cur = lerp(mv.cur, target, 1 - Math.exp(-dt * (target < mv.cur ? 5 : 0.9)));
}

// ---------- the delivery game ----------
const SHIFT_SIZE = 5;
const game = {
  money: +(store.get('money') || 0), best: +(store.get('best') || 0), total: +(store.get('delivered') || 0),
  phase: 'depot', bag: 0, done: 0, shiftEarn: 0, streak: 0, job: null, clock: 0,
};
const fmtMoney = (v) => '£' + v.toFixed(2);
function doorPoint(e, along, out = 1.4) {
  const ex = (e.b[0] - e.a[0]) / e.len, ez = (e.b[1] - e.a[1]) / e.len, s = along ?? e.len / 2;
  return [e.a[0] + ex * s + e.nx * out, e.a[1] + ez * s + e.nz * out];
}
function setupGame(W) {
  const dep = W.blds.find((b) => /delivery office/i.test(b.name)) || W.blds.find((b) => /post office/i.test(b.name));
  if (dep) {
    const e = dep.front || dep.edges.reduce((p, q) => (q.len > p.len ? q : p));
    const [x, z] = doorPoint(e, undefined, 2);
    game.depot = { x, z, name: dep.name || 'Delivery office', street: e.road };
  } else { const [x, z] = toXZ(51.47425, -0.09238); game.depot = { x, z, name: 'Camberwell Green', street: '' }; }
  game.shops = []; game.houses = [];
  for (const b of W.blds) {
    for (const e of b.edges) for (const s of e.signs) {
      const [x, z] = doorPoint(e, s.s);
      if (!W.insideBuilding(x, z)) game.shops.push({ name: s.name, kind: s.kind, street: e.road, x, z });
    }
    if ((b.type === 'victorian' || b.type === 'georgian') && b.front && b.front.road && b.front.gap < 24) {
      const [x, z] = doorPoint(b.front);
      if (!W.insideBuilding(x, z)) game.houses.push({ name: '', kind: 'house', street: b.front.road, x, z });
    }
  }
  // markers: a tall beam you can see over the rooftops, and a floating parcel
  const beamG = new THREE.CylinderGeometry(0.7, 0.7, 70, 10, 1, true); beamG.translate(0, 35, 0);
  const mk = (col) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide })));
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.7, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; g.add(ring);
    const box = new THREE.Group();
    box.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), lam(0xb37a45)));
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.14), lam(0xe8d9b0)); box.add(tape);
    box.position.y = 2.6; g.add(box); g.userData.box = box;
    scene.add(g); return g;
  };
  game.depotMarker = mk(0x3fa0ff); game.jobMarker = mk(0xffb000);
  game.depotMarker.position.set(game.depot.x, 0, game.depot.z);
  game.jobMarker.visible = false;
  updateMoney();
}
function newJob() {
  const pool = (rnd() < 0.55 && game.shops.length) || !game.houses.length ? game.shops : game.houses;
  let pickd = null;
  for (let i = 0; i < 60; i++) {
    const c = pool[Math.floor(rnd() * pool.length)], d = Math.hypot(c.x - player.x, c.z - player.z);
    if (d > 110 && d < 520) { pickd = c; break; }
    if (!pickd || Math.abs(d - 300) < Math.abs(Math.hypot(pickd.x - player.x, pickd.z - player.z) - 300)) pickd = c;
  }
  const d = Math.hypot(pickd.x - player.x, pickd.z - player.z);
  game.job = { ...pickd, start: game.clock, allow: Math.round(20 + d / 4.2), damaged: false };
  game.jobMarker.position.set(pickd.x, 0, pickd.z); game.jobMarker.visible = true;
}
const jobTitle = (j) => j.name || `A house on ${j.street}`;
function gameTick(dt) {
  game.clock += dt;
  for (const m of [game.depotMarker, game.jobMarker]) { const b = m.userData.box; b.rotation.y += dt * 1.6; b.position.y = 2.6 + Math.sin(game.clock * 2.4) * 0.2; }
  game.depotMarker.visible = game.phase === 'depot';
  if (player.down > 0) return;
  if (game.phase === 'depot') {
    if (Math.hypot(player.x - game.depot.x, player.z - game.depot.z) < 3) {
      game.phase = 'deliver'; game.bag = SHIFT_SIZE; game.done = 0; game.shiftEarn = 0;
      newJob();
      toast(`<b>Shift started</b>${SHIFT_SIZE} parcels in the bag. First stop: ${escapeHtml(jobTitle(game.job))}`, 3200);
    }
  } else if (game.job && Math.hypot(player.x - game.job.x, player.z - game.job.z) < 2.4) deliver();
}
function deliver() {
  const j = game.job, left = j.allow - (game.clock - j.start), late = left < 0;
  const mult = 1 + Math.min(game.streak, 4) * 0.25;
  let pay = late ? 1 : (2.5 + left * 0.05) * mult;
  if (j.damaged) pay *= 0.4;
  pay = Math.round(pay * 20) / 20;
  game.money += pay; game.shiftEarn += pay; game.total++; game.done++; game.bag--;
  game.streak = late || j.damaged ? 0 : game.streak + 1;
  store.set('money', game.money); store.set('delivered', game.total);
  const note = j.damaged ? 'Parcel a bit squashed' : late ? 'Late, no tip' : game.streak > 1 ? `On time · streak ×${game.streak}` : 'On time';
  if (game.bag > 0) {
    newJob();
    toast(`<b>+${fmtMoney(pay)}</b>${note}. Next: ${escapeHtml(jobTitle(game.job))}`, 2800);
  } else {
    game.job = null; game.jobMarker.visible = false; game.phase = 'depot';
    const pb = game.shiftEarn > game.best; if (pb) { game.best = game.shiftEarn; store.set('best', game.best); }
    toast(`<b>Shift done: ${fmtMoney(game.shiftEarn)}</b>${pb ? 'New best shift! ' : ''}Head back to the depot for more parcels.`, 4500);
  }
  updateMoney();
}
game.onHit = (mv) => {
  const who = mv.kind === 'bus' ? `the ${mv.num} bus` : 'a car';
  if (game.phase === 'deliver' && game.job) { game.job.damaged = true; game.streak = 0; toast(`<b>Knocked over by ${who}!</b>Parcel damaged, streak lost. Look both ways.`, 3000); }
  else toast(`<b>Knocked over by ${who}!</b>Look both ways.`, 2600);
};
function updateMoney() { $('money').textContent = fmtMoney(game.money); $('streak').textContent = game.streak > 1 ? '×' + Math.min(game.streak, 5) : ''; }
function updateJobHud() {
  const card = $('job');
  if (!started) { card.hidden = true; return; }
  card.hidden = false;
  const t = game.phase === 'depot' ? { ...game.depot, title: game.depot.name, sub: game.depot.street } : { ...game.job, title: jobTitle(game.job), sub: game.job.name ? (KIND_LABEL[game.job.kind] || 'Shop') + ' · ' + game.job.street : 'Residential' };
  const dx = t.x - player.x, dz = t.z - player.z, d = Math.hypot(dx, dz);
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  $('jobArrow').style.transform = `rotate(${Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz)}rad)`;
  $('jobKind').textContent = game.phase === 'depot' ? (game.done ? 'COLLECT MORE PARCELS' : 'COLLECT PARCELS') : `PARCEL ${game.done + 1} OF ${SHIFT_SIZE}`;
  $('jobName').textContent = t.title;
  $('jobMeta').textContent = `${t.sub ? t.sub + ' · ' : ''}${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}`;
  const timeEl = $('jobTime');
  if (game.phase === 'deliver') {
    const left = Math.ceil(game.job.allow - (game.clock - game.job.start));
    timeEl.textContent = left >= 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'LATE';
    timeEl.classList.toggle('late', left < 10);
  } else timeEl.textContent = '';
  updateMoney();
}
