/* Carro 3D interativo: modelo esquemático feito com primitivas do three.js. */
window.Carro3D = (() => {
  const T = window.THREE;
  const PI = Math.PI;
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer, scene, camera, controls, raf, ro, box, label, onPick, dados;
  let corpo = [], vidro, comps = {}, fluxos = {}, girando = [];
  let selecionado = null, fluxoAtivo = null, raioX = true, autoGiro = !calma;
  let voo = null; const clock = new T.Clock();

  // ---------- materiais ----------
  const mat = (cor, o = {}) => new T.MeshStandardMaterial({ color: cor, roughness: .55, metalness: .25, ...o });
  const CORES = { metal: 0x8d939b, escuro: 0x2b2f35, bloco: 0x6f757d, tampa: 0xb5302a, plast: 0x1f2226, borracha: 0x16181b, cobre: 0xb87333, azul: 0x2f7de1, amarelo: 0xd9a21b };

  function regista(id, obj) {
    obj.traverse(m => { if (m.isMesh) { m.userData.comp = id; m.material = m.material.clone(); m.userData.base = { cor: m.material.color.getHex(), op: m.material.opacity }; } });
    obj.userData.y0 = obj.position.y;
    comps[id] = obj; scene.add(obj);
  }
  const caixa = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const cil = (r, h, m, x, y, z, rx = 0, rz = 0, seg = 24) => { const o = new T.Mesh(new T.CylinderGeometry(r, r, h, seg), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); return o; };
  const tubo = (pts, r, m) => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 64, r, 10, false), m);
  const grupo = (...f) => { const g = new T.Group(); f.forEach(x => g.add(x)); return g; };

  // ---------- carroceria ----------
  function carroceria() {
    const s = new T.Shape();
    s.moveTo(-2.0, 0.3); s.lineTo(-2.04, 0.62); s.quadraticCurveTo(-2.02, 0.92, -1.86, 0.98);
    s.lineTo(-1.32, 1.04); s.quadraticCurveTo(-1.05, 1.36, -0.82, 1.44); s.lineTo(0.42, 1.46);
    s.quadraticCurveTo(0.72, 1.4, 1.08, 1.06); s.lineTo(1.86, 0.94); s.quadraticCurveTo(2.08, 0.88, 2.08, 0.62);
    s.lineTo(2.06, 0.3); s.lineTo(1.66, 0.3); s.absarc(1.25, 0.3, 0.41, 0, PI, false);
    s.lineTo(-0.84, 0.3); s.absarc(-1.25, 0.3, 0.41, 0, PI, false); s.lineTo(-2.0, 0.3);
    const g = new T.ExtrudeGeometry(s, { depth: 1.62, bevelEnabled: true, bevelThickness: .08, bevelSize: .07, bevelSegments: 4, curveSegments: 24 });
    g.translate(0, 0, -0.81);
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: 0xd7261e, roughness: .3, metalness: .45, transparent: true, opacity: .16, depthWrite: false, side: T.DoubleSide }));
    const w = new T.Shape();
    w.moveTo(-1.24, 1.06); w.quadraticCurveTo(-1.02, 1.33, -0.8, 1.41); w.lineTo(0.4, 1.43); w.quadraticCurveTo(0.68, 1.37, 1.0, 1.07);
    const vg = new T.ExtrudeGeometry(w, { depth: 1.7, bevelEnabled: false }); vg.translate(0, 0, -0.85);
    vidro = new T.Mesh(vg, new T.MeshStandardMaterial({ color: 0x0d1a26, roughness: .1, metalness: .6, transparent: true, opacity: .25, depthWrite: false }));
    corpo = [m, vidro]; scene.add(m, vidro);
    // rodas
    [[1.25, .76], [1.25, -.76], [-1.25, .76], [-1.25, -.76]].forEach(([x, z]) => {
      const pneu = new T.Mesh(new T.TorusGeometry(0.25, 0.085, 16, 40), mat(CORES.borracha, { roughness: .9, metalness: 0 }));
      const aro = cil(0.2, 0.16, mat(0xc9cdd2, { metalness: .8, roughness: .25 }), 0, 0, 0, PI / 2);
      const r = grupo(pneu, aro); r.position.set(x, 0.33, z); scene.add(r); girando.push({ o: r, eixo: 'z', v: -2, roda: true });
    });
  }

  // ---------- componentes ----------
  function componentes() {
    const tampa = caixa(0.42, 0.1, 0.62, mat(CORES.tampa), 1.36, 0.98, 0);
    regista('motor', grupo(caixa(0.46, 0.42, 0.66, mat(CORES.bloco), 1.36, 0.6, 0), caixa(0.44, 0.16, 0.64, mat(CORES.metal), 1.36, 0.88, 0), tampa, caixa(0.5, 0.1, 0.7, mat(CORES.escuro), 1.36, 0.36, 0)));
    const vel = new T.Group(); [-0.22, -0.075, 0.075, 0.22].forEach(z => vel.add(cil(0.035, 0.14, mat(CORES.plast), 1.36, 1.1, z)));
    regista('velas', vel);
    regista('bicos', grupo(cil(0.025, 0.66, mat(CORES.metal), 1.17, 0.9, 0, PI / 2), ...[-0.22, -0.075, 0.075, 0.22].map(z => cil(0.018, 0.09, mat(CORES.amarelo), 1.17, 0.85, z))));
    regista('tbi', grupo(cil(0.07, 0.1, mat(CORES.metal), 1.08, 0.98, 0.34, 0, PI / 2)));
    regista('filtroar', grupo(caixa(0.32, 0.13, 0.34, mat(CORES.plast), 0.98, 1.02, 0.5)));
    regista('ecu', grupo(caixa(0.2, 0.05, 0.16, mat(0x3c434c), 1.62, 0.96, -0.6)));
    regista('partida', grupo(cil(0.06, 0.2, mat(CORES.escuro), 1.15, 0.42, -0.3, 0, 0, 20)));
    const bat = grupo(caixa(0.26, 0.2, 0.18, mat(0x26292e), 1.66, 0.92, 0.52), cil(0.02, 0.04, mat(0xd7261e), 1.6, 1.04, 0.47), cil(0.02, 0.04, mat(0x222222), 1.72, 1.04, 0.47));
    regista('bateria', bat);
    const alt = grupo(cil(0.08, 0.13, mat(CORES.metal), 1.6, 0.62, 0.42, PI / 2)); regista('alternador', alt);
    const cor = new T.Mesh(new T.TorusGeometry(0.17, 0.012, 8, 48), mat(CORES.borracha)); cor.position.set(1.52, 0.55, 0.37); cor.scale.set(1, 1.4, 1);
    regista('correia', grupo(cor));
    regista('radiador', grupo(caixa(0.05, 0.42, 1.1, mat(0x9aa4ad, { metalness: .6 }), 1.94, 0.62, 0), caixa(0.07, 0.46, 0.08, mat(CORES.plast), 1.94, 0.62, 0.58), caixa(0.07, 0.46, 0.08, mat(CORES.plast), 1.94, 0.62, -0.58)));
    const helice = new T.Group(); for (let i = 0; i < 5; i++) { const p = caixa(0.015, 0.16, 0.05, mat(CORES.plast), 0, 0.08, 0); const piv = new T.Group(); piv.rotation.x = i * 2 * PI / 5; piv.add(p); helice.add(piv); }
    helice.position.set(1.86, 0.62, 0);
    const vent = grupo(cil(0.2, 0.03, mat(CORES.escuro, { transparent: true, opacity: .7 }), 1.87, 0.62, 0, 0, PI / 2, 32), helice);
    regista('ventoinha', vent); girando.push({ o: helice, eixo: 'x', v: 0, vent: true });
    regista('termostatica', grupo(cil(0.06, 0.08, mat(CORES.metal), 1.62, 0.7, -0.12, 0, PI / 2), cil(0.035, 0.08, mat(CORES.cobre), 1.62, 0.84, 0.05)));
    regista('cambio', grupo(caixa(0.36, 0.36, 0.34, mat(0x7d838a), 1.3, 0.55, -0.48), cil(0.17, 0.1, mat(0x6a7078), 1.3, 0.55, -0.3, PI / 2)));
    regista('semieixos', grupo(cil(0.025, 0.42, mat(CORES.metal), 1.27, 0.38, 0.46, PI / 2), cil(0.025, 0.2, mat(CORES.metal), 1.27, 0.38, -0.6, PI / 2),
      ...[0.31, 0.64, -0.52, -0.69].map(z => cil(0.05, 0.08, mat(CORES.borracha), 1.27, 0.38, z, PI / 2))));
    regista('direcao', grupo(cil(0.035, 1.1, mat(CORES.metal), 1.02, 0.42, 0, PI / 2), cil(0.06, 0.18, mat(CORES.escuro), 1.02, 0.42, 0.25, PI / 2), cil(0.02, 0.9, mat(CORES.metal), 0.6, 0.78, -0.35, 0, 1.0)));
    const amort = new T.Group();
    [[1.25, .6], [1.25, -.6], [-1.25, .6], [-1.25, -.6]].forEach(([x, z]) => {
      amort.add(cil(0.035, 0.55, mat(CORES.amarelo), x, 0.66, z));
      const hel = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * PI * 2 * 6; hel.push(new T.Vector3(x + Math.cos(a) * 0.08, 0.5 + i / 60 * 0.4, z + Math.sin(a) * 0.08)); }
      amort.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hel), 160, 0.013, 6, false), mat(0x2f7de1)));
    });
    regista('amortecedores', amort);
    const band = new T.Group(); [1, -1].forEach(sz => { band.add(caixa(0.34, 0.04, 0.42, mat(CORES.escuro), 1.2, 0.34, sz * 0.42)); band.add(cil(0.012, 0.26, mat(CORES.metal), 1.38, 0.55, sz * 0.5)); });
    band.add(cil(0.02, 1.0, mat(CORES.escuro), 1.45, 0.42, 0, PI / 2)); band.add(caixa(0.06, 0.06, 1.3, mat(CORES.escuro), -1.25, 0.36, 0));
    regista('bandejas', band);
    const fr = new T.Group();
    [[1.25, .64], [1.25, -.64], [-1.25, .64], [-1.25, -.64]].forEach(([x, z]) => { fr.add(cil(0.19, 0.03, mat(0xa7adb4, { metalness: .8 }), x, 0.33, z, PI / 2)); fr.add(caixa(0.12, 0.14, 0.07, mat(0xd7261e), x + 0.12, 0.42, z)); });
    regista('freios', fr);
    regista('cilmestre', grupo(cil(0.13, 0.08, mat(CORES.escuro), 0.98, 0.86, -0.52, 0, PI / 2, 32), cil(0.035, 0.2, mat(CORES.metal), 1.1, 0.86, -0.52, 0, PI / 2), caixa(0.08, 0.07, 0.08, mat(0xe8e2c8, { transparent: true, opacity: .9 }), 1.12, 0.94, -0.52)));
    regista('tanque', grupo(caixa(0.6, 0.22, 0.9, mat(0x30353c, { transparent: true, opacity: .85 }), -0.95, 0.42, 0)));
    regista('bomba', grupo(cil(0.06, 0.24, mat(0xf2a516), -0.95, 0.47, 0.22), cil(0.09, 0.03, mat(CORES.escuro), -0.95, 0.57, 0.22)));
    const fl = [[-0.95, 0.58, 0.22], [-0.6, 0.3, 0.4], [0.3, 0.28, 0.45], [0.9, 0.38, 0.5], [1.1, 0.75, 0.4], [1.17, 0.9, 0.33]];
    regista('linha', grupo(tubo(fl, 0.014, mat(CORES.metal)), cil(0.04, 0.16, mat(CORES.escuro), 0.0, 0.29, 0.45, 0, PI / 2)));
    const ex = [[1.45, 0.45, 0.1], [1.15, 0.3, 0.12], [0.8, 0.27, 0.15], [0.2, 0.26, 0.18], [-1.5, 0.3, 0.35], [-2.1, 0.3, 0.38]];
    regista('escapamento', grupo(tubo(ex, 0.03, mat(0x7a7f86, { metalness: .7 })), cil(0.12, 0.42, mat(0x6d7278, { metalness: .7 }), -1.6, 0.31, 0.35, 0, PI / 2)));
    regista('catalisador', grupo(cil(0.08, 0.3, mat(0x9aa1aa, { metalness: .8 }), 0.75, 0.27, 0.15, 0, PI / 2)));
    regista('sonda', grupo(cil(0.015, 0.1, mat(CORES.cobre), 1.08, 0.35, 0.12)));
    fluxos = {
      combustivel: fl, escape: ex,
      arrefecimento: [[1.55, 0.75, -0.1], [1.75, 0.85, 0.2], [1.92, 0.8, 0.45], [1.92, 0.45, 0.45], [1.75, 0.45, -0.2], [1.55, 0.55, -0.2]],
      freio: [[1.0, 0.86, -0.52], [1.2, 0.6, -0.6], [1.37, 0.42, -0.64], [1.2, 0.5, 0], [1.37, 0.42, 0.64], [0, 0.3, 0.3], [-1.13, 0.42, 0.64]],
      eletrica: [[1.15, 0.42, -0.3], [1.4, 0.7, 0], [1.66, 1.0, 0.52], [1.6, 0.7, 0.42]]
    };
  }

  // ---------- partículas de fluxo ----------
  let particulas = null;
  function mostraFluxo(id) {
    if (particulas) { scene.remove(particulas.g); particulas = null; }
    fluxoAtivo = id; if (!id || !fluxos[id]) return;
    const curva = new T.CatmullRomCurve3(fluxos[id].map(p => new T.Vector3(...p)));
    const cor = new T.Color(dados.fluxos[id].cor); const g = new T.Group(); const pts = [];
    for (let i = 0; i < 26; i++) { const m = new T.Mesh(new T.SphereGeometry(0.022, 10, 8), new T.MeshBasicMaterial({ color: cor })); g.add(m); pts.push({ m, t: i / 26 }); }
    g.add(new T.Mesh(new T.TubeGeometry(curva, 80, 0.006, 6, false), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: .45 })));
    scene.add(g); particulas = { g, pts, curva };
  }

  // ---------- destaque ----------
  function aplicaEstado() {
    Object.entries(comps).forEach(([id, o]) => {
      const ativo = (!selecionado && !fluxoAtivo) || id === selecionado || (fluxoAtivo && dados.componentes.find(c => c.id === id)?.f === fluxoAtivo);
      o.traverse(m => {
        if (!m.isMesh) return; const b = m.userData.base;
        m.material.transparent = !ativo || b.op < 1; m.material.opacity = ativo ? b.op : 0.12; m.material.depthWrite = ativo;
        m.material.emissive = new T.Color(id === selecionado ? 0xff3b2f : 0x000000); m.material.emissiveIntensity = 0;
      });
      if (id !== selecionado) o.position.y = o.userData.y0;
    });
    corpo[0].material.opacity = raioX ? (selecionado ? .08 : .16) : .96; corpo[0].material.depthWrite = !raioX;
    vidro.material.opacity = raioX ? .12 : .6;
  }
  function centro(id) { const b = new T.Box3().setFromObject(comps[id]); return { c: b.getCenter(new T.Vector3()), r: b.getSize(new T.Vector3()).length() }; }
  function voar(alvo, pos) {
    if (calma) { controls.target.copy(alvo); camera.position.copy(pos); controls.update(); return; }
    voo = { t: 0, a0: controls.target.clone(), p0: camera.position.clone(), a1: alvo, p1: pos };
  }
  function selecionar(id) {
    selecionado = comps[id] ? id : null;
    const info = selecionado && dados.componentes.find(c => c.id === id);
    mostraFluxo(info && info.f ? info.f : null);
    aplicaEstado();
    if (selecionado) {
      autoGiro = false;
      const { c, r } = centro(id); const dir = camera.position.clone().sub(controls.target).normalize();
      if (dir.y < 0.25) dir.y = 0.35; dir.normalize();
      voar(c, c.clone().add(dir.multiplyScalar(Math.max(2.2, r * 2.6))));
    }
  }
  function vista(nome) {
    const v = { lado: [0, 0.9, 6.2], frente: [6, 1.4, 0.2], cima: [0.01, 6.4, 0.01], baixo: [0.4, -3.6, 2.4], tres: [3.7, 2.3, 3.7] }[nome] || [3.7, 2.3, 3.7];
    voar(new T.Vector3(0, 0.6, 0), new T.Vector3(...v));
  }

  // ---------- laço ----------
  function quadro() {
    raf = requestAnimationFrame(quadro);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (voo) { voo.t = Math.min(1, voo.t + dt / 0.9); const k = 1 - Math.pow(1 - voo.t, 3); controls.target.lerpVectors(voo.a0, voo.a1, k); camera.position.lerpVectors(voo.p0, voo.p1, k); if (voo.t >= 1) voo = null; }
    controls.autoRotate = autoGiro && !voo; controls.update();
    if (selecionado && !calma) {
      const o = comps[selecionado]; o.position.y = o.userData.y0 + 0.03 + Math.sin(t * 3) * 0.02;
      o.traverse(m => { if (m.isMesh) m.material.emissiveIntensity = 0.35 + 0.35 * Math.sin(t * 4); });
    } else if (selecionado) comps[selecionado].traverse(m => { if (m.isMesh) m.material.emissiveIntensity = 0.5; });
    girando.forEach(g => { const v = g.vent ? ((selecionado === 'ventoinha' || fluxoAtivo === 'arrefecimento') ? 14 : 0) : (g.roda ? (autoGiro ? -1.2 : 0) : g.v); g.o.rotation[g.eixo] += v * dt * (calma ? 0 : 1); });
    if (particulas) particulas.pts.forEach(p => { p.t = (p.t + dt * 0.18 * (calma ? 0 : 1)) % 1; p.m.position.copy(particulas.curva.getPointAt(p.t)); });
    renderer.render(scene, camera);
    if (label && selecionado) {
      const p = centro(selecionado).c.project(camera); const w = box.clientWidth, h = box.clientHeight;
      label.style.transform = `translate(${(p.x * .5 + .5) * w}px,${(-p.y * .5 + .5) * h}px)`; label.hidden = p.z > 1;
    } else if (label) label.hidden = true;
  }

  // ---------- início e fim ----------
  function iniciar(el, d, cb) {
    parar(); box = el; dados = d; onPick = cb; comps = {}; girando = []; selecionado = null; fluxoAtivo = null;
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputEncoding = T.sRGBEncoding;
    box.prepend(renderer.domElement);
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(38, 1, 0.05, 60); camera.position.set(3.7, 2.3, 3.7);
    controls = new T.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.6, 0); controls.enableDamping = true; controls.minDistance = 0.8; controls.maxDistance = 11; controls.autoRotateSpeed = 0.8;
    controls.addEventListener('start', () => { voo = null; autoGiro = false; });
    scene.add(new T.HemisphereLight(0xffffff, 0x3a3f47, 0.9));
    const sol = new T.DirectionalLight(0xffffff, 1.1); sol.position.set(3, 6, 4); scene.add(sol);
    const contra = new T.DirectionalLight(0x9fc4ff, 0.4); contra.position.set(-4, 3, -3); scene.add(contra);
    const chao = new T.Mesh(new T.CircleGeometry(3.4, 64), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .14 })); chao.rotation.x = -PI / 2; chao.position.y = 0.001; scene.add(chao);
    carroceria(); componentes(); aplicaEstado();
    label = box.querySelector('.rot3d');
    const ray = new T.Raycaster(), ptr = new T.Vector2(); let dn = null;
    renderer.domElement.addEventListener('pointerdown', e => dn = [e.clientX, e.clientY]);
    renderer.domElement.addEventListener('pointerup', e => {
      if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 6) return;
      const r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ptr, camera);
      const hit = ray.intersectObjects(Object.values(comps), true).find(h => h.object.material.opacity > 0.2 || !selecionado);
      onPick(hit ? hit.object.userData.comp : null);
    });
    ro = new ResizeObserver(() => { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); });
    ro.observe(box);
    clock.start(); quadro();
  }
  function parar() {
    if (raf) cancelAnimationFrame(raf); raf = null;
    if (ro) ro.disconnect(); ro = null;
    if (controls) controls.dispose();
    if (scene) scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    if (renderer) { renderer.dispose(); renderer.domElement.remove(); } renderer = scene = null;
  }
  return {
    iniciar, parar, selecionar, vista,
    raioX: v => { raioX = v; aplicaEstado(); },
    girar: v => { autoGiro = v; },
    fluxo: id => { selecionado = null; mostraFluxo(id); aplicaEstado(); },
    ativo: () => !!renderer
  };
})();
