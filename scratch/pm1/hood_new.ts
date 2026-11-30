export function addHood(sc: THREE.Scene, S: TankSetup, T: Tank) {
  const { L, D } = T, t = glassThickness(T, S.render.glass), rim = S.render.rim, look = hoodOf(S)?.look;
  const o = rim ? t + 8 : t, inset = 6, base = rim ? T.H + RIM_DROP : T.H, bev = 3;
  const x0 = -o + inset + bev, x1 = L + o - inset - bev;
  // profile in (u, y): u = -z (front of the hood has the smallest u), y up from the rim top. PM1: `look.riseMm` sets the height at the back (38 = the classic dome, ~14 = a flat lid)
  const uf = -(o - inset - bev), ub = D + o - inset - bev, hb = (look?.riseMm ?? HOOD_H) - bev, hf = Math.min(22, hb - 2), um = (uf + ub) / 2;
  const p0 = new THREE.Vector2(uf + hf, hf), c = new THREE.Vector2(um, hb), p1 = new THREE.Vector2(ub, hb);
  const bow = shapeOf(T) === 'bow';
  const profile = (back: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(uf, 0); shape.lineTo(uf, hf * 0.45);
    shape.quadraticCurveTo(uf, hf, p0.x, p0.y);               // rounded front nose
    shape.quadraticCurveTo(c.x, c.y, back, hb);               // gently domed top rising to the back
    shape.lineTo(back, 0); shape.closePath();
    return shape;
  };
  const warp = (x: number, u: number) => { if (!bow) return u; const f = chord(T, 0, clamp(x, 0, L))?.[0] ?? 0; return ub - (ub - u) * (ub - (f + uf)) / (ub - uf); };
  // PM1: a stepped cut-out in the rear edge (Top Fin, Imagitarium, Marineland) splits the hood into three runs along the length; the middle one is shallower
  const nt = !bow ? look?.notch : undefined, span = x1 - x0;
  const runs: [number, number, number][] = nt ? (() => {
    const a0 = clamp(x0 + span * (nt.at - nt.w / 2), x0 + 20, x1 - 40), a1 = clamp(x0 + span * (nt.at + nt.w / 2), a0 + 20, x1 - 20);
    return [[x0, a0, ub], [a0, a1, ub - nt.dMm], [a1, x1, ub]];
  })() : [[x0, x1, ub]];
  const shade = new THREE.Color(look?.color ?? '#1b1d21'), matte = look?.sheen === 'matte', gloss = look?.sheen === 'gloss';
  const light = new THREE.Vector3(-0.35, 1, 0.6).normalize(), kLo = matte ? 0.8 : gloss ? 0.5 : 0.62, kHi = matte ? 0.4 : gloss ? 1.1 : 0.75;
  for (const [ra, rb, back] of runs) {
    const geo = new THREE.ExtrudeGeometry(profile(back), { depth: rb - ra, steps: bow ? 32 : 1, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 14 });
    geo.rotateY(Math.PI / 2); geo.translate(ra, base, 0);     // local (u, y, e) -> world (ra + e, base + y, -u)
    // bowfront: the profile's front follows the bow (stretched toward the back, which stays straight)
    if (bow) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -warp(p.getX(i), -p.getZ(i))); }
    geo.computeVertexNormals();
    const n = geo.attributes.normal, cols: number[] = [];
    for (let i = 0; i < n.count; i++) {
      const k = kLo + kHi * Math.max(0, n.getX(i) * light.x + n.getY(i) * light.y + n.getZ(i) * light.z);
      cols.push(shade.r * k, shade.g * k, shade.b * k);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const hood = new THREE.Mesh(geo, basic(0xffffff, { vertexColors: true })); hood.userData.room = true; sc.add(hood);
  }
  // feeding hatch: a rectangle on the top, front-centre, following the dome
  const topY = (u: number) => {                             // height of the top curve at u (sampled Bezier)
    let best = hb, err = Infinity;
    for (let i = 0; i <= 64; i++) {
      const s = i / 64, x = (1 - s) ** 2 * p0.x + 2 * (1 - s) * s * c.x + s * s * p1.x;
      if (Math.abs(x - u) < err) { err = Math.abs(x - u); best = (1 - s) ** 2 * p0.y + 2 * (1 - s) * s * c.y + s * s * p1.y; }
    }
    return base + best + bev + 0.8;
  };
  const ua = uf + (ub - uf) * 0.2, ubh = uf + (ub - uf) * 0.42, hx0 = L / 2 - L * 0.13, hx1 = L / 2 + L * 0.13;
  const ya = topY(ua), yb = topY(ubh);
  const hp: number[] = [], seg = bow ? 12 : 1, W = (x: number, y: number, u: number) => [x, y, -warp(x, u)];
  for (let i = 0; i < seg; i++) { const xa = hx0 + (hx1 - hx0) * i / seg, xb = hx0 + (hx1 - hx0) * (i + 1) / seg; hp.push(...W(xa, ya, ua), ...W(xb, ya, ua), ...W(xa, yb, ubh), ...W(xb, yb, ubh)); }
  hp.push(...W(hx0, ya, ua), ...W(hx0, yb, ubh), ...W(hx1, ya, ua), ...W(hx1, yb, ubh));
  sc.add(lines(hp, matte || !look ? 0x45484e : 0x5a5e66, 0.95));
  if (look && !bow) {
    // the soft highlight a satin or gloss lid shows (the same band the product stands use)
    const sh = sheenQuad(look.sheen, span * 0.8, (ub - uf) * 0.5);
    if (sh) { sh.rotation.x = -Math.PI / 2; sh.position.set(L / 2, topY(um) + 0.5, -(um + (ub - um) * 0.1)); sc.add(sh); }
    if (look.label) {                                       // Tetra: the light panel at the rear
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.16, (ub - uf) * 0.1), basic(look.label, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      lb.rotation.x = -Math.PI / 2; lb.position.set(L / 2, topY(ub - (ub - uf) * 0.2) + 0.2, -(ub - (ub - uf) * 0.2)); lb.userData.room = true; sc.add(lb);
    }
    if (look.clips || look.tabs) for (const s of [-1, 1]) {   // Tetra: two hinge clips on the rear edge; Aqueon: small tabs at the ends
      const cl = shadedBox(look.clips ? 22 : 16, look.clips ? 14 : 8, look.clips ? 12 : 30, new THREE.Color(look.color ?? '#222222').multiplyScalar(0.8).getHex());
      cl.position.set(L / 2 + s * (look.clips ? L * 0.38 : span / 2 + 2), look.clips ? base + hb + 6 : base + 8, look.clips ? -(ub - 6) : -(um + 20)); cl.userData.room = true; sc.add(cl);
    }
    if (look.cable) {                                       // Imagitarium: a thin cord from the rear-right corner out over the back, with a small inline switch
      const cx = x1 - 30, cz = -(ub - 12), sw = shadedBox(26, 10, 14, 0x111111);
      sw.position.set(cx, topY(ub - 12) + 4, cz); sw.userData.room = true; sc.add(sw);
      sc.add(lines([cx + 13, topY(ub - 12) + 4, cz, x1 + 40, base + 4, cz - 40, x1 + 40, base + 4, cz - 40, x1 + 80, base - 40, cz - 80], 0x0d0d0d, 1));
    }
  }
  addHoodLamps(sc, T, S.light, base - bev);                 // the lamps on the hood's underside (its bevel's lowest face)
}
