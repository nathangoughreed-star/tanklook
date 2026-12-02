// Dev-only page-side overlays for the VR0 harness (V36). Injected by scripts/vr0-shots.mjs (overlays=attach,support,collide); never imported by src/,
// so it costs the first-tank budget nothing. Everything lives in one THREE.Group on the active viewport's scene and is removed by set({}).
//   attach  : a dot where each piece is anchored (x, depth, ground + lift) and a stem up to the piece's own lowest point (a long stem = lifted / floating)
//   support : rays down from the lowest quarter of each solid piece's vertices; green = touching (<0.25 in), amber = 0.25..1 in, red = more
//   collide : orange box where two solid pieces' bounding boxes overlap (a cue, not an exact test: boxes over-report on diagonal pieces)
// Usage (page): await window.__vr0ov.set({ attach: true, support: true, collide: true }); window.__vr0ov.set({}) clears.
(async () => {
  const url = performance.getEntriesByType('resource').map(r => r.name).find(n => /deps\/three\.js/.test(n));
  const THREE = await import(url), IN = 25.4;
  let group = null;
  const clear = () => { if (group) { group.parent?.remove(group); group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); group = null; } };
  const mat = (c) => new THREE.LineBasicMaterial({ color: c, depthTest: false, transparent: true });
  const KIND_COL = { stone: 0xffffff, wood: 0xc08040, cave: 0x40c0ff, coral: 0xff60c0, plant: 0x60ff60, artificial: 0xffff40, ornament: 0xffff40 };
  const set = async (on) => {
    clear();
    const vp = window.__gb.viewer.current, S = vp.S, kindOf = new Map(S.items.map(i => [i.id, i]));
    if (!on || !(on.attach || on.support || on.collide)) { window.__gb.viewer.draw(); return { items: 0 }; }
    group = new THREE.Group(); group.renderOrder = 9999; vp.scene.add(group); vp.scene.updateMatrixWorld(true);
    const ground = []; vp.scene.traverse(o => { if (o.userData?.ground && !o.userData.grains && o.isMesh) ground.push(o); });
    const meshes = vp.itemMeshes.filter(m => kindOf.get(m.userData.item));
    const solids = meshes.filter(m => kindOf.get(m.userData.item).kind !== 'plant');
    const rc = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), v = new THREE.Vector3();
    const seg = (pts, c) => { const g = new THREE.BufferGeometry().setFromPoints(pts); const l = new THREE.LineSegments(g, mat(c)); l.renderOrder = 9999; group.add(l); };
    const boxes = [];
    let nAttach = 0, nSupport = 0, nCollide = 0;
    for (const m of meshes) {
      const it = kindOf.get(m.userData.item), p = m.geometry.attributes.position, ws = [];
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); ws.push([v.x, v.y, v.z]); }
      ws.sort((a, b) => a[1] - b[1]);
      const lowY = ws[0][1];
      if (on.attach) { // anchor = the item's own (x, depth) at its lift; the mesh's lowest vertex is where it really sits
        const wp = new THREE.Vector3(); m.getWorldPosition(wp);
        const c = KIND_COL[it.kind] ?? 0xffffff, r = 6;
        seg([new THREE.Vector3(wp.x - r, wp.y, wp.z), new THREE.Vector3(wp.x + r, wp.y, wp.z), new THREE.Vector3(wp.x, wp.y - r, wp.z), new THREE.Vector3(wp.x, wp.y + r, wp.z), new THREE.Vector3(wp.x, wp.y, wp.z - r), new THREE.Vector3(wp.x, wp.y, wp.z + r)], c);
        seg([wp.clone(), new THREE.Vector3(wp.x, lowY, wp.z)], c); nAttach++;
      }
      if (on.support && it.kind !== 'plant') {
        const low = ws.slice(0, Math.max(8, Math.floor(ws.length * 0.25))), step = Math.max(1, Math.floor(low.length / 40)), others = [...ground, ...solids.filter(o => o !== m)];
        for (let i = 0; i < low.length; i += step) {
          const [x, y, z] = low[i]; rc.set(new THREE.Vector3(x, y + 0.5, z), down); const h = rc.intersectObjects(others, false)[0], gap = h ? y - h.point.y : y;
          seg([new THREE.Vector3(x, y, z), new THREE.Vector3(x, y - gap, z)], gap < 0.25 * IN ? 0x30e060 : gap < IN ? 0xffb020 : 0xff3030); nSupport++;
        }
      }
      if (on.collide && it.kind !== 'plant') boxes.push({ id: it.id, b: new THREE.Box3().setFromObject(m) });
    }
    if (on.collide) for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].b, b = boxes[j].b; if (!a.intersectsBox(b)) continue;
      const o = a.clone().intersect(b), s = o.getSize(new THREE.Vector3()); if (Math.min(s.x, s.y, s.z) < 0.5 * IN) continue; // under half an inch of overlap is a touch, not a collision (boxes over-report anyway)
      const bh = new THREE.Box3Helper(o, 0xff8000); bh.material.depthTest = false; bh.renderOrder = 9999; group.add(bh); nCollide++;
    }
    window.__gb.viewer.draw();
    return { items: meshes.length, attach: nAttach, support: nSupport, collide: nCollide };
  };
  window.__vr0ov = { set, clear: () => set({}) };
})()
