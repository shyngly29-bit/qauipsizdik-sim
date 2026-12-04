// 3D: модели устройств (скруглённые формы, отражения), ученик-аватар, травма / поломка, манекен ЖҚҚ
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/addons/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/addons/RoomEnvironment.js';

const host = document.getElementById('v3d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
if (!host || !hasGL()) document.documentElement.classList.add('no-3d'); else init();

function init() {
  const canvas = host.querySelector('canvas'), layer = host.querySelector('.hs-layer'), cap = host.querySelector('.v3d-cap'), banner = host.querySelector('.v3d-banner');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#E4DED2');
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#B8AE98', 0.5));
  const sun = new THREE.DirectionalLight('#FFF4E0', 2.0); sun.position.set(3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5 }); sun.shadow.bias = -0.0006; sun.shadow.radius = 4; scene.add(sun);
  const alarm = new THREE.PointLight('#FF3B30', 0, 9); alarm.position.set(0, 2.5, 1.8); scene.add(alarm);
  // Пол мастерской с разметкой и фон-циклорама
  const fc = document.createElement('canvas'); fc.width = fc.height = 1024; const fg = fc.getContext('2d');
  fg.fillStyle = '#CFC7B6'; fg.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { fg.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '90,80,60'},${Math.random() * .06})`; fg.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
  fg.save(); fg.beginPath(); fg.rect(120, 120, 784, 784); fg.rect(150, 150, 724, 724); fg.clip('evenodd');
  for (let i = -1024; i < 2048; i += 50) { fg.fillStyle = (Math.round(i / 50) & 1) ? '#F2B707' : '#1E1E1E'; fg.beginPath(); fg.moveTo(i, 0); fg.lineTo(i + 25, 0); fg.lineTo(i + 25 + 1024, 1024); fg.lineTo(i + 1024, 1024); fg.fill(); }
  fg.restore();
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 6, 48, 1, true, Math.PI * 0.75, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: '#E9E4DA', side: THREE.BackSide, roughness: 1 }));
  wall.position.y = 3; scene.add(wall);

  // ---- Материалы ----
  const std = (c, r = .5, m = 0, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, ...o });
  const M = {
    paintG: std('#3E6B58', .38, .2, { clearcoat: .6, clearcoatRoughness: .3 }), paintY: std('#F2B707', .35, .15, { clearcoat: .7 }), paintB: std('#2F5E9E', .35, .2, { clearcoat: .6 }),
    enamel: std('#F2EEE4', .25, 0, { clearcoat: 1, clearcoatRoughness: .15 }), steel: std('#D6DBE0', .18, 1), grey: std('#8C9196', .35, .85), dark: std('#2A2C30', .5, .4), black: std('#151515', .6, 0),
    rubber: std('#1C1C1C', .9, 0), red: std('#C62828', .35, .1, { clearcoat: .5 }), white: std('#F5F3EE', .5), cloth: std('#7E57C2', .95), mat: std('#2F6B4F', .9),
    glass: std('#FF9800', .05, 0, { transparent: true, opacity: .32 }), beam: new THREE.MeshBasicMaterial({ color: '#FF2A1A' }), glue: std('#F5F0DC', .15, 0, { transparent: true, opacity: .85, clearcoat: 1 }),
  };
  const woodTex = (base, dark) => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 40; i++) { const y = Math.random() * 128; g.strokeStyle = `rgba(${i % 2 ? '90,55,25' : '255,225,180'},${.1 + Math.random() * .15})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 50 + i) * 3); g.stroke(); }
    g.fillStyle = dark; g.globalAlpha = .2; g.beginPath(); g.ellipse(340, 60, 16, 7, 0, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  M.wood = std('#FFFFFF', .7, 0, { map: woodTex('#B9824C', '#6E4523') }); M.wood2 = std('#FFFFFF', .75, 0, { map: woodTex('#E3C08E', '#A07040') });

  // ---- Помощники: скруглённые формы вместо кубиков ----
  const sh = m => { m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };
  const box = (w, h, d, m, x = 0, y = 0, z = 0, r) => { const rad = r ?? Math.min(w, h, d) * 0.18; const o = new THREE.Mesh(rad > 0.002 ? new RoundedBoxGeometry(w, h, d, 3, rad) : new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, ax = 'y', seg = 40) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; return o; };
  const sph = (r, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), m); o.position.set(x, y, z); return o; };
  const tor = (r, t, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 36), m); o.position.set(x, y, z); return o; };
  const grp = (...ch) => { const g = new THREE.Group(); ch.forEach(c => g.add(c)); return g; };
  const wheel = (r, m, ax = 'x') => { const g = new THREE.Group(); const t = tor(r, r * 0.09, m); g.add(t); for (let i = 0; i < 3; i++) { const s = box(r * 1.9, r * 0.1, r * 0.1, m, 0, 0, 0, 0.004); s.rotation.z = i * Math.PI / 3; g.add(s); } g.add(cyl(r * .2, r * .2, r * .3, M.steel, 0, 0, 0, 'z')); const k = cyl(r * .08, r * .08, r * .5, M.black, r * .8, 0, r * .25, 'z'); g.add(k); if (ax === 'x') g.rotation.y = Math.PI / 2; return g; };
  const bench = (w = 2.2, d = 0.9, h = 0.72) => grp(box(w, 0.07, d, M.wood, 0, h, 0, 0.015), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.07, h, 0.07, M.dark, a * (w / 2 - 0.1), h / 2, b * (d / 2 - 0.1), 0.01)), box(w - 0.2, 0.04, 0.05, M.dark, 0, 0.18, d / 2 - 0.1, 0.01), box(w - 0.2, 0.04, 0.05, M.dark, 0, 0.18, -d / 2 + 0.1, 0.01));
  const pistol = bodyM => { const g = new THREE.Group(); g.add(cyl(0.11, 0.12, 0.42, bodyM, 0, 0, 0, 'x'), cyl(0.12, 0.1, 0.1, M.black, -0.24, 0, 0, 'x')); const grip = box(0.13, 0.4, 0.17, bodyM, -0.07, -0.24, 0, 0.05); grip.rotation.z = -0.22; g.add(grip); const rub = box(0.14, 0.26, 0.18, M.rubber, -0.09, -0.27, 0, 0.05); rub.rotation.z = -0.22; rub.scale.set(1.02, 1, 1.02); g.add(rub); g.add(box(0.05, 0.1, 0.06, M.black, 0.03, -0.12, 0, 0.015)); return g; };
  const teeth = (len, h, n) => { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i < n; i++) { s.lineTo((i + .5) * len / n, -h); s.lineTo((i + 1) * len / n, 0); } return s; };

  // ---- Модели: tick(t, dt, on) — движение только когда устройство «работает» ----
  const MODELS = {
    lathe() {
      const g = new THREE.Group();
      g.add(box(0.55, 0.85, 0.55, M.paintG, -1.15, 0.425, 0), box(0.55, 0.85, 0.55, M.paintG, 1.15, 0.425, 0), box(2.9, 0.06, 0.7, M.grey, 0, 0.86, 0, 0.02));
      g.add(box(2.9, 0.16, 0.18, M.grey, 0, 0.97, 0.13, 0.02), box(2.9, 0.16, 0.18, M.grey, 0, 0.97, -0.13, 0.02), cyl(0.025, 0.025, 2.7, M.steel, 0, 0.8, 0.33, 'x'));
      g.add(box(0.75, 0.62, 0.66, M.paintG, -1.05, 1.35, 0, 0.06), box(0.5, 0.3, 0.05, M.dark, -1.05, 1.42, 0.34, 0.02), cyl(0.04, 0.04, 0.05, M.red, -1.2, 1.25, 0.35, 'z'), cyl(0.04, 0.04, 0.05, M.steel, -0.92, 1.25, 0.35, 'z'));
      const tail = grp(box(0.34, 0.36, 0.4, M.paintG, 0, 0, 0, 0.05), cyl(0.06, 0.06, 0.32, M.steel, -0.3, 0.05, 0, 'x')); const tw = wheel(0.1, M.steel); tw.position.set(0.22, 0.05, 0); tail.add(tw); tail.position.set(1.15, 1.23, 0); g.add(tail);
      const carriage = new THREE.Group(); carriage.add(box(0.42, 0.12, 0.66, M.dark, 0, 0, 0, 0.03), box(0.3, 0.08, 0.38, M.grey, 0, 0.1, 0.05, 0.02), box(0.14, 0.14, 0.14, M.dark, 0, 0.21, 0.13, 0.02), box(0.04, 0.04, 0.26, M.steel, 0, 0.25, 0.02, 0.008));
      const cw = wheel(0.1, M.steel, 'z'); cw.position.set(0, -0.05, 0.4); carriage.add(cw); carriage.position.set(0.15, 1.11, 0); g.add(carriage);
      const rot = new THREE.Group(); rot.position.set(-0.55, 1.35, 0);
      rot.add(cyl(0.26, 0.26, 0.16, M.steel, 0, 0, 0, 'x', 48), cyl(0.2, 0.22, 0.05, M.grey, -0.1, 0, 0, 'x', 48));
      for (let i = 0; i < 3; i++) { const j = box(0.11, 0.09, 0.06, M.dark, 0.12, Math.cos(i * 2.094) * 0.15, Math.sin(i * 2.094) * 0.15, 0.012); j.rotation.x = -i * 2.094; rot.add(j); }
      rot.add(cyl(0.075, 0.075, 1.18, M.wood2, 0.7, 0, 0, 'x'));
      g.add(rot); g.add(box(2.6, 0.03, 0.55, M.grey, 0, 0.9, 0, 0.01));
      return { g, label: 'Станок', hot: [[-0.55, 1.62, 0.2, 'Айналатын патрон', 'Шаш, жең, қолғап оралып қалуы мүмкін. Жұмыс кезінде жақындамаңыз, кілтті міндетті түрде алыңыз.'], [0.15, 1.42, 0.3, 'Кескіш және жоңқа', 'Өткір, ыстық жоңқа ұшады — көзілдірік міндетті. Жоңқаны щеткамен тазалаңыз.']],
        tick: (t, dt, on) => { if (!on) return; rot.rotation.x += dt * 9; carriage.position.x = 0.15 + Math.sin(t * .6) * 0.25; } };
    },
    mill() {
      const g = new THREE.Group();
      g.add(box(1.3, 0.14, 1.0, M.paintG, 0, 0.07, 0, 0.03), box(0.5, 1.9, 0.5, M.paintG, -0.45, 1.09, -0.1, 0.06), box(0.95, 0.42, 0.5, M.paintG, 0, 1.85, -0.05, 0.07), box(0.55, 0.5, 0.5, M.paintG, -0.05, 0.5, 0.05, 0.05));
      const table = grp(box(1.2, 0.1, 0.5, M.grey, 0, 0, 0, 0.02), box(0.4, 0.12, 0.3, M.dark, 0.2, 0.11, 0, 0.02), box(0.24, 0.1, 0.2, M.wood2, 0.2, 0.22, 0, 0.01)); const tw = wheel(0.09, M.steel); tw.position.set(0.68, 0, 0); table.add(tw); table.position.set(0.15, 0.82, 0.08); g.add(table);
      g.add(cyl(0.09, 0.09, 0.35, M.steel, 0.35, 1.5, 0.05));
      const cut = new THREE.Group(); cut.position.set(0.35, 1.25, 0.05); cut.add(cyl(0.1, 0.1, 0.16, M.steel)); for (let i = 0; i < 4; i++) { const f = box(0.23, 0.12, 0.025, M.grey, 0, 0, 0, 0.006); f.rotation.y = i * Math.PI / 4; cut.add(f); } g.add(cut);
      g.add(box(0.5, 0.35, 0.015, M.glass, 0.35, 1.25, 0.32, 0.005));
      return { g, label: 'Станок', hot: [[0.35, 1.28, 0.25, 'Айналатын фреза', 'Саусақты жарақаттайды. Фреза айналып тұрғанда өлшемеңіз, жоңқаны алмаңыз.'], [0.4, 1.1, 0.4, 'Қорғаныс экраны', 'Экранды түсіріп жұмыс істеңіз — ол жоңқаны ұстап қалады.'], [0.35, 1.05, -0.1, 'Тиск', 'Дайындаманы тискіге мықтап қысыңыз.']],
        tick: (t, dt, on) => { if (!on) return; cut.rotation.y += dt * 14; table.position.x = 0.15 + Math.sin(t * .5) * 0.15; } };
    },
    saw() {
      const g = grp(bench()); g.add(box(1.6, 0.08, 0.34, M.wood2, -0.1, 0.79, 0, 0.01));
      const clamp = grp(box(0.05, 0.3, 0.1, M.red, 0, 0, 0, 0.01), box(0.18, 0.05, 0.1, M.red, 0.07, 0.13, 0, 0.01), cyl(0.012, 0.012, 0.3, M.steel, 0.12, 0, 0)); clamp.position.set(-0.75, 0.75, 0.22); g.add(clamp);
      const saw = new THREE.Group();
      const s = teeth(1.1, 0.035, 34); s.lineTo(1.1, 0.12); s.lineTo(0, 0.26); s.lineTo(0, 0);
      saw.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }), M.steel));
      const hs = new THREE.Shape(); hs.moveTo(0, 0); hs.lineTo(0.05, 0.3); hs.quadraticCurveTo(-0.15, 0.38, -0.28, 0.25); hs.lineTo(-0.22, 0.02); hs.lineTo(0, 0);
      const hh = new THREE.Path(); hh.moveTo(-0.05, 0.08); hh.lineTo(-0.02, 0.22); hh.quadraticCurveTo(-0.12, 0.26, -0.18, 0.18); hh.lineTo(-0.16, 0.08); hh.lineTo(-0.05, 0.08); hs.holes.push(hh);
      const handle = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.05, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3 }), M.wood); handle.position.z = -0.022; saw.add(handle);
      saw.rotation.z = -0.5; const piv = new THREE.Group(); piv.add(saw); piv.position.set(0.35, 1.22, 0); g.add(piv);
      return { g, label: 'Құрал', hot: [[0.6, 0.95, 0.05, 'Өткір тістер', 'Қолды кесу сызығынан алыс ұстаңыз. Араны тісін төмен қаратып сақтаңыз.'], [-0.75, 0.95, 0.3, 'Қысқыш', 'Дайындама қысқышпен бекітілген — тізеге қойып кеспеңіз.']],
        tick: (t, dt, on) => { if (!on) return; piv.position.x = 0.35 + Math.sin(t * 3.2) * 0.22; piv.position.y = 1.22 + Math.sin(t * 3.2) * 0.12; } };
    },
    hammer() {
      const g = grp(bench()); g.add(box(1.2, 0.08, 0.5, M.wood2, 0, 0.79, 0, 0.01));
      g.add(cyl(0.012, 0.012, 0.16, M.steel, 0.1, 0.9, 0), cyl(0.03, 0.03, 0.01, M.steel, 0.1, 0.98, 0));
      const ham = new THREE.Group(); ham.position.set(0.85, 0.95, 0);
      const arm = new THREE.Group(); arm.add(box(0.75, 0.05, 0.07, M.wood, -0.38, 0, 0, 0.02), box(0.22, 0.06, 0.08, M.rubber, -0.08, 0, 0, 0.02), cyl(0.06, 0.06, 0.26, M.steel, -0.75, 0.03, 0, 'z'));
      ham.add(arm); g.add(ham);
      return { g, label: 'Құрал', hot: [[0.1, 1.15, 0.1, 'Балға басы', 'Басы сабына берік бекітілуі керек. Шайқалса — жұмысты тоқтатыңыз.'], [0.1, 0.98, 0.25, 'Шеге', 'Алдымен жеңіл соғып орнатыңыз, содан кейін саусақты алыңыз.']],
        tick: (t, dt, on) => { if (!on) return; arm.rotation.z = -Math.abs(Math.sin(t * 2.2)) * 0.6; } };
    },
    knife() {
      const g = grp(bench()); g.add(box(1.6, 0.02, 1.0, M.mat, 0, 0.75, 0, 0.005), box(1.5, 0.015, 0.1, M.steel, 0, 0.77, 0.05, 0.003), box(1.3, 0.01, 0.7, M.white, 0, 0.765, -0.1, 0.002));
      const k = new THREE.Group(); k.add(box(0.5, 0.07, 0.12, M.paintY, 0, 0, 0, 0.03), box(0.3, 0.075, 0.125, M.rubber, -0.1, 0, 0, 0.03), box(0.12, 0.012, 0.07, M.steel, 0.3, -0.01, 0, 0.003), box(0.05, 0.035, 0.04, M.black, 0.02, 0.05, 0, 0.01)); k.position.set(0, 0.83, -0.05); k.rotation.z = -0.4; g.add(k);
      return { g, label: 'Құрал', hot: [[0.3, 0.86, -0.05, 'Өткір жүз', 'Өзіңнен ары кесіңіз, жүзді шамалы ғана шығарыңыз. Жұмыс біткенде ішіне жасырыңыз.'], [-0.5, 0.8, 0.12, 'Металл сызғыш', 'Сызғыш пен төсеніш қолды жүзден қорғайды.']],
        tick: (t, dt, on) => { if (!on) return; k.position.x = Math.sin(t * 1.4) * 0.45; } };
    },
    drill() {
      const g = grp(bench()); g.add(box(1.2, 0.1, 0.45, M.wood2, -0.2, 0.79, 0, 0.01));
      const tool = pistol(M.paintY); tool.add(cyl(0.055, 0.045, 0.12, M.dark, 0.27, 0, 0, 'x'));
      const bit = new THREE.Group(); bit.position.x = 0.33; bit.add(cyl(0.011, 0.011, 0.32, M.steel, 0.16, 0, 0, 'x', 10)); tool.add(bit);
      tool.rotation.z = -Math.PI / 2; tool.position.set(-0.2, 1.42, 0); g.add(tool);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.2, 1.72, 0), new THREE.Vector3(-0.55, 1.45, 0.2), new THREE.Vector3(-0.9, 0.95, 0.3), new THREE.Vector3(-1.2, 0.05, 0.4)]), 40, 0.013, 8), M.black));
      return { g, label: 'Құрал', hot: [[-0.2, 1.0, 0.12, 'Айналатын бұрғы', 'Шаш пен қолғапты орап алады. Бұрғыны ауыстырарда розеткадан ажыратыңыз.'], [-0.8, 1.0, 0.3, 'Сым', 'Сым мен аша бүтін болуы керек — жарылған сыммен жұмыс істемеңіз.']],
        tick: (t, dt, on) => { if (!on) return; bit.rotation.x += dt * 20; tool.position.y = 1.42 - (Math.sin(t * .8) * .5 + .5) * 0.1; } };
    },
    screw() {
      const g = grp(bench()); g.add(box(1.2, 0.1, 0.45, M.wood2, 0, 0.79, 0, 0.01), cyl(0.03, 0.03, 0.02, M.steel, 0.1, 0.85, 0));
      const tool = pistol(M.paintB); tool.add(box(0.22, 0.12, 0.22, M.black, -0.15, -0.47, 0, 0.03));
      const bit = new THREE.Group(); bit.position.x = 0.26; bit.add(cyl(0.05, 0.04, 0.08, M.dark, 0, 0, 0, 'x'), cyl(0.009, 0.009, 0.18, M.steel, 0.1, 0, 0, 'x', 6)); tool.add(bit);
      tool.rotation.z = -Math.PI / 2; tool.position.set(0.1, 1.32, 0); g.add(tool);
      return { g, label: 'Құрал', hot: [[0.1, 0.95, 0.1, 'Бита', 'Бұрандаға сәйкес битаны таңдаңыз; саусақты бұрандадан алыс ұстаңыз.'], [0.1, 1.85, 0.15, 'Батарея', 'Бита ауыстырарда батареяны шешіңіз немесе құрылғыны құлыптаңыз.']],
        tick: (t, dt, on) => { if (!on) return; bit.rotation.x += dt * 8; } };
    },
    sewing() {
      const g = grp(bench(2.0, 0.9, 0.72));
      // Корпус: силуэт швейной машины сбоку, выдавленный с фаской
      const s = new THREE.Shape();
      s.moveTo(0.42, 0); s.lineTo(0.62, 0); s.lineTo(0.62, 0.62); s.quadraticCurveTo(0.62, 0.78, 0.46, 0.78); s.lineTo(-0.5, 0.78); s.quadraticCurveTo(-0.66, 0.78, -0.66, 0.62);
      s.lineTo(-0.66, 0.38); s.quadraticCurveTo(-0.66, 0.3, -0.58, 0.3); s.lineTo(-0.42, 0.3); s.quadraticCurveTo(-0.36, 0.3, -0.36, 0.38); s.lineTo(-0.36, 0.52); s.lineTo(0.3, 0.52); s.quadraticCurveTo(0.42, 0.52, 0.42, 0.4); s.lineTo(0.42, 0);
      const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 5, curveSegments: 24 }), M.enamel);
      body.position.set(0, 0.84, -0.15); g.add(body);
      g.add(box(1.5, 0.1, 0.62, M.enamel, -0.02, 0.8, 0, 0.05), box(0.32, 0.012, 0.24, M.steel, -0.5, 0.858, 0.06, 0.004));
      g.add(box(0.7, 0.05, 0.02, M.paintB, -0.05, 1.45, 0.205, 0.01), box(0.18, 0.12, 0.02, M.dark, 0.25, 1.3, 0.205, 0.01));
      const wheelG = new THREE.Group(); wheelG.add(cyl(0.18, 0.18, 0.07, M.enamel, 0, 0, 0, 'x', 48), cyl(0.1, 0.1, 0.08, M.steel, 0, 0, 0, 'x')); wheelG.position.set(0.72, 1.36, 0.03); g.add(wheelG);
      g.add(cyl(0.008, 0.008, 0.18, M.steel, 0.1, 1.73, 0), cyl(0.05, 0.05, 0.1, M.red, 0.1, 1.71, 0));
      const needle = grp(cyl(0.014, 0.014, 0.2, M.steel, 0, 0, 0, 'y', 12), cyl(0.004, 0.003, 0.12, M.steel, 0, -0.15, 0, 'y', 8), box(0.08, 0.015, 0.06, M.steel, 0.02, -0.16, 0.02, 0.004)); needle.position.set(-0.5, 1.07, 0.06); g.add(needle);
      g.add(box(0.95, 0.004, 0.5, M.cloth, -0.3, 0.862, 0.12, 0.001));
      return { g, label: 'Машина', hot: [[-0.5, 1.0, 0.28, 'Ине', 'Саусақты ине астына салмаңыз. Жіп өткізгенде машинаны сөндіріңіз.'], [0.76, 1.5, 0.08, 'Маховик', 'Маховикті тек өзіңізге қарай бұраңыз.']],
        tick: (t, dt, on) => { if (!on) return; needle.position.y = 1.07 + Math.sin(t * 10) * 0.05; wheelG.rotation.x += dt * 6; } };
    },
    needle() {
      const g = grp(bench(1.6, 0.8, 0.72));
      const cush = sph(0.2, M.red, -0.45, 0.82, 0); cush.scale.y = 0.55; g.add(cush, cyl(0.2, 0.22, 0.06, M.wood, -0.45, 0.76, 0));
      const nd = new THREE.Group(); nd.add(cyl(0.007, 0.002, 0.7, M.steel, 0, 0, 0, 'y', 10)); const eye = tor(0.013, 0.004, M.steel, 0, 0.36, 0); nd.add(eye); nd.rotation.z = 1.0; nd.position.set(0.25, 0.95, 0); g.add(nd);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, 1.14, 0), new THREE.Vector3(-0.2, 1.25, 0.1), new THREE.Vector3(-0.1, 0.9, 0.25), new THREE.Vector3(0.3, 0.76, 0.3)]), 40, 0.004, 6), M.red));
      g.add(cyl(0.05, 0.055, 0.1, M.grey, 0.45, 0.8, 0.25));
      return { g, label: 'Құрал', hot: [[0.55, 0.78, 0.05, 'Үшкір ұшы', 'Инені аузыңызға салмаңыз, киімге қадамаңыз — тек жастықшада сақтаңыз.'], [0.45, 0.92, 0.25, 'Оймақ', 'Инені оймақпен итеріңіз — саусақ тесілмейді.'], [-0.45, 0.98, 0, 'Ине жастықшасы', 'Ине жоғалмауы үшін әрдайым осында қадаңыз.']],
        tick: (t, dt, on) => { if (!on) return; nd.rotation.z = 1.0 + Math.sin(t * 1.5) * 0.08; } };
    },
    scissors() {
      const g = grp(bench(1.6, 0.8, 0.72)); g.add(box(1.0, 0.004, 0.6, M.cloth, 0, 0.758, 0, 0.001));
      const mk = s => { const b = new THREE.Group(); const sh2 = new THREE.Shape(); sh2.moveTo(0, 0); sh2.quadraticCurveTo(0.3, 0.02 * s, 0.55, 0.008 * s); sh2.lineTo(0, 0.05 * s); sh2.lineTo(0, 0);
        b.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh2, { depth: 0.01, bevelEnabled: false }), M.steel)); const ring = tor(0.07, 0.02, s > 0 ? M.red : M.paintB, -0.14, 0.03 * s, 0.006); b.add(ring); b.add(box(0.1, 0.03, 0.02, s > 0 ? M.red : M.paintB, -0.05, 0.02 * s, 0.006, 0.008)); return b; };
      const a = mk(1), b = mk(-1); const sc = grp(a, b); sc.rotation.x = -Math.PI / 2; sc.position.set(-0.1, 0.78, 0); g.add(sc); g.add(cyl(0.012, 0.012, 0.04, M.dark, -0.1, 0.79, 0));
      return { g, label: 'Құрал', hot: [[0.42, 0.81, 0, 'Өткір ұшы мен жүздер', 'Қайшыны жабық күйде, сақинасын алға беріп ұсыныңыз. Ашық күйде қалдырмаңыз.'], [-0.25, 0.81, 0.05, 'Сақиналар', 'Саусақты тек сақинаға салыңыз, жүзден алыс ұстаңыз.']],
        tick: (t, dt, on) => { if (!on) return; const o = (Math.sin(t * 2) * .5 + .5) * 0.28; a.rotation.z = o; b.rotation.z = -o; } };
    },
    press() {
      const g = new THREE.Group();
      g.add(box(0.9, 0.1, 0.7, M.paintG, 0, 0.05, 0, 0.03), cyl(0.07, 0.07, 1.9, M.steel, -0.25, 1.0, -0.15), box(0.55, 0.4, 0.62, M.paintG, -0.05, 1.75, -0.05, 0.08), box(0.6, 0.05, 0.5, M.grey, 0, 0.78, 0.05, 0.015));
      g.add(box(0.3, 0.1, 0.22, M.dark, 0.05, 0.86, 0.08, 0.02), box(0.16, 0.08, 0.14, M.wood2, 0.05, 0.95, 0.08, 0.01), cyl(0.035, 0.035, 0.05, M.red, 0.15, 1.75, 0.27, 'z'));
      const sp = new THREE.Group(); sp.position.set(0.05, 1.45, 0.08); sp.add(cyl(0.05, 0.05, 0.15, M.dark), cyl(0.01, 0.01, 0.28, M.steel, 0, -0.2, 0, 'y', 10)); g.add(sp);
      for (let i = 0; i < 3; i++) { const h = grp(cyl(0.012, 0.012, 0.3, M.steel, 0.15, 0, 0, 'x', 8), sph(0.03, M.black, 0.3, 0, 0)); h.position.set(0.23, 1.68, 0.05); h.rotation.y = i * 2.1; g.add(h); }
      return { g, label: 'Станок', hot: [[0.05, 1.3, 0.2, 'Айналатын бұрғы мен шпиндель', 'Шашты, жеңді, қолғапты орап алады — қолғап кимеңіз, шашты жинаңыз.'], [0.05, 0.95, 0.25, 'Машина тискісі', 'Дайындаманы қолмен ұстамаңыз — тек тискіге бекітіңіз.']],
        tick: (t, dt, on) => { if (!on) return; sp.rotation.y += dt * 18; sp.position.y = 1.45 - (Math.sin(t * .9) * .5 + .5) * 0.12; } };
    },
    laser() {
      const g = new THREE.Group();
      g.add(box(1.9, 0.75, 1.15, M.dark, 0, 0.375, 0, 0.04), box(1.75, 0.02, 1.0, M.black, 0, 0.76, 0, 0.005), box(1.3, 0.015, 0.8, M.wood2, 0, 0.775, 0, 0.004), box(0.35, 0.2, 0.03, M.grey, 0.6, 0.55, 0.58, 0.01), cyl(0.04, 0.04, 0.04, M.red, 0.85, 0.55, 0.59, 'z'));
      const lid = new THREE.Group(); lid.position.set(0, 0.78, -0.55); lid.add(box(1.9, 0.03, 1.15, M.glass, 0, 0.2, 0.575, 0.01), box(1.9, 0.22, 0.04, M.dark, 0, 0.09, 1.13, 0.01)); lid.rotation.x = -0.04; g.add(lid);
      const gantry = new THREE.Group(); gantry.add(box(1.6, 0.04, 0.06, M.grey, 0, 0.88, 0, 0.01)); const head = grp(box(0.1, 0.12, 0.1, M.red, 0, 0.84, 0.06, 0.02)); const beam = cyl(0.006, 0.006, 0.05, M.beam, 0, 0.8, 0.06, 'y', 6); head.add(beam); gantry.add(head); g.add(gantry);
      g.add(cyl(0.08, 0.08, 0.7, M.grey, 0.7, 0.9, -0.7), box(0.25, 0.12, 0.25, M.dark, 0.7, 1.3, -0.7, 0.03));
      return { g, label: 'Станок', hot: [[0, 1.02, 0.3, 'Қақпақ', 'Кесу кезінде қақпақты ашпаңыз — ол көзді лазер сәулесінен қорғайды.'], [0.2, 0.86, 0.1, 'Лазер сәулесі', 'Көзге зиян, материалды жағады. Кесуді соңына дейін бақылаңыз.'], [0.7, 1.4, -0.7, 'Сорғыш желдеткіш', 'Түтін мен газды шығарады. ПВХ кесуге болмайды — улы газ.']],
        tick: (t, dt, on) => { beam.visible = on && Math.sin(t * 9) > -0.6; if (!on) return; gantry.position.z = Math.sin(t * 0.7) * 0.3; head.position.x = Math.sin(t * 2.1) * 0.55; } };
    },
    glue() {
      const g = grp(bench(1.6, 0.8, 0.72)); g.add(box(1.0, 0.02, 0.7, M.mat, 0, 0.75, 0, 0.005));
      const gun = pistol(M.paintG); gun.add(cyl(0.04, 0.012, 0.16, M.steel, 0.29, 0, 0, 'x'), cyl(0.032, 0.032, 0.35, M.glue, -0.36, 0.02, 0, 'x'));
      gun.position.set(-0.05, 1.1, 0); gun.rotation.z = -0.25; g.add(gun);
      g.add(grp(box(0.04, 0.25, 0.04, M.steel, 0.2, 0.88, 0, 0.01), box(0.16, 0.02, 0.12, M.steel, 0.2, 0.765, 0, 0.005)));
      const drop = sph(0.026, M.glue, 0.33, 0.95, 0); g.add(drop);
      return { g, label: 'Құрал', hot: [[0.35, 1.06, 0.08, 'Ыстық ұшы', 'Ұшы мен желім өте ыстық — күйдіреді. Қол тигізбеңіз.'], [0.2, 0.95, 0.14, 'Тұғыр', 'Тапаншаны тек тұғырына тік қойыңыз, бүйірімен жатқызбаңыз.']],
        tick: (t, dt, on) => { drop.visible = on; if (!on) return; const p = (t * .6) % 1; drop.position.y = 1.0 - p * 0.24; drop.scale.setScalar(0.4 + p * 0.8); } };
    },
  };

  // ---- Ученик-аватар (капсулы, лицо, руки на шарнирах) ----
  const skin = std('#E2B48F', .6), hairM = std('#2B1D14', .7), shirt = std('#3C6FB0', .8), pants = std('#2E3440', .8), shoe = std('#1A1A1A', .6);
  const goggleM = std('#90CAF9', .05, 0, { transparent: true, opacity: .55, clearcoat: 1 });
  function avatar() {
    const g = new THREE.Group();
    const cap = (r, l, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 20), m); o.position.set(x, y, z); return o; };
    const body = new THREE.Group(); g.add(body);
    body.add(cap(0.075, 0.5, pants, -0.1, 0.38, 0), cap(0.075, 0.5, pants, 0.1, 0.38, 0), box(0.12, 0.07, 0.22, shoe, -0.1, 0.04, 0.04, 0.03), box(0.12, 0.07, 0.22, shoe, 0.1, 0.04, 0.04, 0.03));
    const torso = cap(0.2, 0.42, shirt, 0, 1.0, 0); torso.scale.z = 0.7; body.add(torso);
    body.add(cyl(0.06, 0.07, 0.1, skin, 0, 1.36, 0));
    const head = new THREE.Group(); head.position.set(0, 1.55, 0); body.add(head);
    const face = sph(0.16, skin); face.scale.set(0.95, 1.08, 1); head.add(face);
    const hair = grp(sph(0.168, hairM, 0, 0.03, -0.02)); hair.children[0].scale.set(1, 1, 1); const tail = cap(0.05, 0.18, hairM, 0, -0.12, -0.15); hair.add(tail); head.add(hair);
    [-0.055, 0.055].forEach(x => { head.add(sph(0.018, M.black, x, 0.02, 0.145)); head.add(sph(0.025, M.white, x, 0.02, 0.135)); });
    const mouth = box(0.06, 0.012, 0.01, std('#A0524A', .6), 0, -0.07, 0.15, 0.005); head.add(mouth);
    const arms = [-1, 1].map(s => { const sh0 = new THREE.Group(); sh0.position.set(s * 0.25, 1.26, 0); const up = cap(0.055, 0.25, shirt, 0, -0.17, 0); const fore = new THREE.Group(); fore.position.y = -0.34; fore.add(cap(0.048, 0.22, skin, 0, -0.14, 0)); const hand = sph(0.06, skin, 0, -0.3, 0); fore.add(hand); sh0.add(up, fore); body.add(sh0); return { sh: sh0, fore, hand }; });
    const ppe = {
      eyes: grp(box(0.32, 0.035, 0.03, M.black, 0, 0.02, 0.12, 0.01), box(0.11, 0.07, 0.03, goggleM, -0.055, 0.02, 0.15, 0.015), box(0.11, 0.07, 0.03, goggleM, 0.055, 0.02, 0.15, 0.015)),
      apron: grp(box(0.38, 0.62, 0.02, M.paintY, 0, -0.55, 0.16, 0.01), box(0.24, 0.02, 0.02, M.paintY, 0, -0.23, 0.14, 0.005)),
      cap: (() => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.175, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.paintY); c.position.set(0, 0.03, -0.01); return grp(c, box(0.24, 0.02, 0.12, M.paintY, 0, 0.04, 0.17, 0.008)); })(),
      gloves: grp(), thimble: grp(),
    };
    head.add(ppe.eyes, ppe.cap); body.add(ppe.apron); ppe.apron.position.y = 1.55;
    arms.forEach(a => { const gl = sph(0.072, M.paintY, 0, -0.3, 0); ppe.gloves.add(gl); a.fore.add(gl); });
    const th = cyl(0.02, 0.025, 0.04, M.grey, 0.03, -0.35, 0.03); arms[1].fore.add(th); ppe.thimble.add(th);
    Object.values(ppe).forEach(p => (p.visible = false));
    ppe.gloves.children.forEach(c => (c.visible = false)); ppe.thimble.children.forEach(c => (c.visible = false));
    const wear = list => { ppe.eyes.visible = list.includes('eyes'); ppe.apron.visible = list.includes('apron'); ppe.cap.visible = list.includes('cap'); tail.visible = !list.includes('cap');
      ppe.gloves.children.forEach(c => (c.visible = list.includes('gloves'))); ppe.thimble.children.forEach(c => (c.visible = list.includes('thimble'))); };
    return { g, body, head, arms, wear, hands: arms.map(a => a.hand) };
  }

  // ---- Дым при поломке ----
  const smokeM = new THREE.MeshStandardMaterial({ color: '#6B6B6B', transparent: true, opacity: .6, roughness: 1 });
  const puffs = Array.from({ length: 14 }, () => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), smokeM.clone()); p.visible = false; scene.add(p); return { m: p, life: 0 }; });

  // ---- Состояние сцены ----
  let cur = null, curId = '', av = null, running = true, mode = 'demo', yaw = 0.6, pitch = 0.3, dist = 4, userT = 0, act = null, smokeAt = null, smokeT = 0;
  const target = new THREE.Vector3(), hsEls = [], root = new THREE.Group(); scene.add(root);
  const hurtM = std('#E53935', .5);
  function fit() { const b = new THREE.Box3().setFromObject(root), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()); const r = Math.max(s.x, s.y * 1.15, s.z); target.set(c.x, c.y * 0.92, c.z); dist = r * 2.2 + 0.6; }
  function clearHs() { hsEls.forEach(e => e.remove()); hsEls.length = 0; }
  function capDefault() { cap.innerHTML = '<b>3D модель</b><span>Тартып айналдырыңыз, «!» белгісін басыңыз.</span>'; }
  function hideBanner() { banner.hidden = true; banner.className = 'v3d-banner'; }
  function build(id, withAvatar) {
    root.clear(); clearHs(); hideBanner(); act = null; smokeT = 0; puffs.forEach(p => (p.m.visible = false));
    cur = id === 'man' ? null : MODELS[id](); curId = id; av = null;
    if (cur) { sh(cur.g); root.add(cur.g); }
    if (withAvatar) {
      av = avatar(); sh(av.g); root.add(av.g);
      if (cur) { const b = new THREE.Box3().setFromObject(cur.g); av.g.position.set(b.min.x + (b.max.x - b.min.x) * 0.35, 0, b.max.z + 0.42); av.g.rotation.y = Math.PI; }
    }
    fit();
    if (cur && mode === 'demo') cur.hot.forEach(([x, y, z, t, d]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hs'; b.textContent = '!'; b.setAttribute('aria-label', 'Қауіпті аймақ: ' + t);
      b.addEventListener('click', () => { hsEls.forEach(e => e.classList.remove('on')); b.classList.add('on'); cap.innerHTML = `<b>⚠ ${t}</b><span>${d}</span>`; });
      b._p = new THREE.Vector3(x, y, z); layer.appendChild(b); hsEls.push(b);
    });
  }
  window.V3 = {
    show(id) { if (mode === 'demo' && curId === id) return; mode = 'demo'; running = true; yaw = 0.6; build(id, false); capDefault(); },
    mannequin() { mode = 'man'; build('man', true); av.g.rotation.y = 0; yaw = 0.3; pitch = 0.15; cap.innerHTML = '<b>Оқушы</b><span>Таңдаған қорғаныс құралдарыңыз оқушыда көрінеді.</span>'; },
    wear(list) { av && av.wear(list); },
    practice(id, ppe) { mode = 'practice'; running = false; build(id, true); av.wear(ppe || []); yaw = 1.05; pitch = 0.3; cap.innerHTML = '<b>Әрекет</b><span>Оқушы құралдың алдында тұр. Дұрыс әрекетті таңдаңыз.</span>'; },
    act(kind, on, text) {
      if (!av) return; hideBanner(); act = { kind, t: 0 };
      if (kind === 'ok') { running = !!on; alarm.color.set('#2E7D32'); alarm.intensity = 18; cap.innerHTML = `<b>✓ Дұрыс</b><span>${text || ''}</span>`; }
      else {
        alarm.color.set(kind === 'injury' ? '#FF3B30' : '#FF8F00'); alarm.intensity = 45; running = false;
        banner.hidden = false; banner.className = 'v3d-banner ' + kind;
        banner.innerHTML = kind === 'injury' ? `<b>Сен жарақаттандың!</b><span>${text || ''}</span>` : `<b>${cur ? cur.label : 'Құрал'} бұзылды!</b><span>${text || ''}</span>`;
        cap.innerHTML = '<b>Қайта көріңіз</b><span>Осы қадамды дұрыс орындаңыз.</span>';
        if (kind === 'break' && cur) { const b = new THREE.Box3().setFromObject(cur.g); smokeAt = b.getCenter(new THREE.Vector3()); smokeAt.y = b.max.y; smokeT = 3.5; }
        if (kind === 'injury') av.hands.forEach(h => (h.material = hurtM));
      }
    },
    recover() { hideBanner(); if (av) av.hands.forEach(h => (h.material = skin)); act = null; },
    pulse(ok) { alarm.color.set(ok ? '#2E7D32' : '#FF3B30'); alarm.intensity = 30; if (!ok) act = act || { kind: 'shake', t: 0 }; },
  };

  // Управление камерой
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); userT = 4; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag[0]) * 0.008; pitch = Math.min(1.2, Math.max(0.05, pitch + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; userT = 4; });
  ['pointerup', 'pointercancel'].forEach(ev => canvas.addEventListener(ev, () => (drag = null)));
  canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.min(10, Math.max(1.5, dist * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });
  new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(host);

  const clock = new THREE.Clock(), V = new THREE.Vector3();
  function loop() {
    requestAnimationFrame(loop);
    if (!host.offsetParent || document.hidden || (!cur && !av)) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (!reduce && userT > 0) userT -= dt; else if (!reduce && mode === 'demo') yaw += dt * 0.25;
    if (cur && !reduce) cur.tick(t, dt, running);
    // Аватар: дыхание, тянется к устройству, отшатывается при травме
    if (av) {
      const a = av.arms; let reach = mode === 'practice' && running ? 0.9 : 0, lean = 0, shake = 0;
      if (act) { act.t += dt; const k = act.t;
        if (act.kind === 'ok') reach = Math.max(reach, Math.sin(Math.min(k, 1.2) / 1.2 * Math.PI) * 1.1);
        if (act.kind === 'injury') { lean = -Math.min(k * 3, 1) * 0.35; shake = k < 1 ? Math.sin(k * 50) * 0.04 : 0; a[0].sh.rotation.x = a[1].sh.rotation.x = -0.4; a[1].sh.rotation.z = -0.6; }
        if (act.kind === 'break') { lean = -Math.min(k * 2, 1) * 0.15; }
        if (act.kind === 'shake') { shake = k < .5 ? Math.sin(k * 60) * 0.03 : 0; if (k > .5) act = null; }
      }
      if (!act || act.kind === 'ok') { a.forEach(x => { x.sh.rotation.x += (-reach - x.sh.rotation.x) * 0.15; x.sh.rotation.z *= 0.85; x.fore.rotation.x += (-reach * 0.5 - x.fore.rotation.x) * 0.15; }); }
      av.body.rotation.x += (lean - av.body.rotation.x) * 0.15; av.body.position.x = shake;
      av.body.position.y = reduce ? 0 : Math.sin(t * 2) * 0.006; av.head.rotation.y = reduce ? 0 : Math.sin(t * .7) * 0.15;
      if (mode === 'man') av.g.rotation.y = reduce ? 0 : Math.sin(t * .6) * 0.4;
    }
    // Дым
    if (smokeT > 0 && smokeAt) { smokeT -= dt; const p = puffs.find(q => q.life <= 0); if (p && Math.random() < 0.4) { p.life = 1.6; p.m.visible = true; p.m.position.set(smokeAt.x + (Math.random() - .5) * .3, smokeAt.y, smokeAt.z + (Math.random() - .5) * .3); } }
    puffs.forEach(p => { if (p.life <= 0) return; p.life -= dt; p.m.position.y += dt * 0.5; p.m.scale.setScalar(1 + (1.6 - p.life) * 1.5); p.m.material.opacity = Math.max(0, p.life / 1.6 * 0.6); if (p.life <= 0) p.m.visible = false; });
    camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(target);
    alarm.intensity *= 0.94;
    renderer.render(scene, camera);
    const w = host.clientWidth, h = host.clientHeight;
    hsEls.forEach(b => { V.copy(b._p).applyMatrix4(cur.g.matrixWorld).project(camera); const vis = V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1.05; b.style.display = vis ? '' : 'none'; b.style.transform = `translate(${(V.x * .5 + .5) * w - 15}px,${(-V.y * .5 + .5) * h - 15}px)`; });
  }
  loop();
  window.dispatchEvent(new Event('v3-ready'));
}
