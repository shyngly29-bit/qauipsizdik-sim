// 3D-просмотр устройств: процедурные модели, анимация движущихся частей, метки опасных зон, манекен для ЖҚҚ
import * as THREE from './vendor/three.module.min.js';

const host = document.getElementById('v3d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function hasGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
if (!host || !hasGL()) { document.documentElement.classList.add('no-3d'); }
else init();

function init() {
  const canvas = host.querySelector('canvas'), layer = host.querySelector('.hs-layer'), cap = host.querySelector('.v3d-cap');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#E9E3D6');
  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 60);
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#B8AE98', 1.1));
  const sun = new THREE.DirectionalLight('#FFF4E0', 2.2); sun.position.set(3, 6, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); sun.shadow.bias = -0.0008; scene.add(sun);
  const alarm = new THREE.PointLight('#FF3B30', 0, 8); alarm.position.set(0, 2.5, 1.5); scene.add(alarm);
  // Пол с жёлто-чёрной разметкой зоны безопасности
  const fc = document.createElement('canvas'); fc.width = fc.height = 512; const fg = fc.getContext('2d');
  fg.fillStyle = '#D8D0BF'; fg.fillRect(0, 0, 512, 512); fg.save(); fg.beginPath(); fg.rect(40, 40, 432, 432); fg.rect(64, 64, 384, 384); fg.clip('evenodd');
  for (let i = -512; i < 1024; i += 36) { fg.fillStyle = (i / 36) % 2 ? '#FFC72C' : '#1E1E1E'; fg.beginPath(); fg.moveTo(i, 0); fg.lineTo(i + 18, 0); fg.lineTo(i + 18 + 512, 512); fg.lineTo(i + 512, 512); fg.fill(); }
  fg.restore();
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // ---- Материалы и помощники ----
  const M = {
    yellow: new THREE.MeshStandardMaterial({ color: '#F2B707', roughness: 0.45, metalness: 0.1 }),
    green: new THREE.MeshStandardMaterial({ color: '#3F6E5A', roughness: 0.5, metalness: 0.2 }),
    grey: new THREE.MeshStandardMaterial({ color: '#8C9196', roughness: 0.35, metalness: 0.8 }),
    steel: new THREE.MeshStandardMaterial({ color: '#C9CED3', roughness: 0.2, metalness: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: '#2A2C30', roughness: 0.55, metalness: 0.3 }),
    black: new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.7 }),
    wood: new THREE.MeshStandardMaterial({ color: '#C8955C', roughness: 0.75 }),
    wood2: new THREE.MeshStandardMaterial({ color: '#E3C08E', roughness: 0.8 }),
    red: new THREE.MeshStandardMaterial({ color: '#C62828', roughness: 0.4 }),
    white: new THREE.MeshStandardMaterial({ color: '#F3F1EC', roughness: 0.5 }),
    blue: new THREE.MeshStandardMaterial({ color: '#3C6FB0', roughness: 0.6 }),
    cloth: new THREE.MeshStandardMaterial({ color: '#7E57C2', roughness: 0.9 }),
    mat: new THREE.MeshStandardMaterial({ color: '#2F6B4F', roughness: 0.9 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#FF9800', transparent: true, opacity: 0.35, roughness: 0.1, transmission: 0.3 }),
    beam: new THREE.MeshBasicMaterial({ color: '#FF2A1A' }),
    glue: new THREE.MeshPhysicalMaterial({ color: '#F5F0DC', transparent: true, opacity: 0.85, roughness: 0.15 }),
  };
  const sh = m => { m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return m; };
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return o; };
  const cyl = (r1, r2, h, m, x = 0, y = 0, z = 0, ax = 'y', seg = 32) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; return o; };
  const sph = (r, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); o.position.set(x, y, z); return o; };
  const grp = (...ch) => { const g = new THREE.Group(); ch.forEach(c => g.add(c)); return g; };
  const bench = (w = 2.2, d = 0.9, h = 0.7) => grp(box(w, 0.08, d, M.wood, 0, h, 0), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.08, h, 0.08, M.wood, a * (w / 2 - 0.1), h / 2, b * (d / 2 - 0.1))));
  const pistol = (bodyM) => { // корпус электроинструмента
    const g = new THREE.Group();
    g.add(cyl(0.12, 0.12, 0.5, bodyM, 0, 0, 0, 'x'));
    const grip = box(0.14, 0.42, 0.2, bodyM, -0.08, -0.25, 0); grip.rotation.z = -0.2; g.add(grip);
    g.add(box(0.06, 0.1, 0.06, M.black, 0.02, -0.12, 0));
    return g;
  };
  function teethShape(len, h, n) { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i < n; i++) { s.lineTo((i + .5) * len / n, -h); s.lineTo((i + 1) * len / n, 0); } return s; }

  // ---- Модели ----
  const MODELS = {
    lathe() {
      const g = new THREE.Group();
      g.add(box(3, 0.22, 0.6, M.green, 0, 0.9, 0), box(0.4, 0.8, 0.5, M.green, -1.2, 0.4, 0), box(0.4, 0.8, 0.5, M.green, 1.2, 0.4, 0));
      g.add(box(0.8, 0.7, 0.62, M.green, -1.1, 1.36, 0), box(0.4, 0.45, 0.45, M.green, 1.2, 1.24, 0), cyl(0.06, 0.06, 0.35, M.steel, 0.88, 1.35, 0, 'x'));
      const carriage = grp(box(0.5, 0.14, 0.62, M.dark, 0, 1.08, 0), box(0.16, 0.16, 0.16, M.dark, 0, 1.23, 0.18), box(0.05, 0.05, 0.25, M.steel, 0, 1.33, 0.06)); carriage.position.x = 0.1; g.add(carriage);
      const rot = new THREE.Group(); rot.position.set(-0.6, 1.35, 0);
      rot.add(cyl(0.28, 0.28, 0.2, M.steel, 0, 0, 0, 'x', 40));
      for (let i = 0; i < 3; i++) { const j = box(0.12, 0.1, 0.06, M.dark, 0.1, 0, 0); j.position.set(0.12, Math.cos(i * 2.09) * 0.18, Math.sin(i * 2.09) * 0.18); rot.add(j); }
      rot.add(cyl(0.08, 0.08, 1.2, M.wood2, 0.7, 0, 0, 'x'));
      g.add(rot);
      return { g, hot: [[-0.6, 1.62, 0.2, 'Айналатын патрон', 'Шаш, жең, қолғап оралып қалуы мүмкін. Жұмыс кезінде жақындамаңыз, кілтті міндетті түрде алыңыз.'], [0.1, 1.4, 0.3, 'Кескіш және жоңқа', 'Өткір, ыстық жоңқа ұшады — көзілдірік міндетті. Жоңқаны щеткамен тазалаңыз.']],
        tick: (t, dt) => { rot.rotation.x += dt * 9; carriage.position.x = 0.1 + Math.sin(t * .6) * 0.25; } };
    },
    mill() {
      const g = new THREE.Group();
      g.add(box(1.3, 0.15, 1.0, M.green, 0, 0.075, 0), box(0.5, 1.9, 0.5, M.green, -0.45, 1.1, -0.1), box(0.95, 0.42, 0.5, M.green, 0, 1.85, -0.05), box(0.55, 0.5, 0.5, M.green, -0.05, 0.5, 0.05));
      const table = grp(box(1.2, 0.1, 0.5, M.grey, 0, 0, 0), box(0.4, 0.12, 0.3, M.dark, 0.2, 0.11, 0), box(0.24, 0.1, 0.2, M.wood2, 0.2, 0.22, 0)); table.position.set(0.15, 0.82, 0.08); g.add(table);
      g.add(cyl(0.09, 0.09, 0.35, M.steel, 0.35, 1.5, 0.05));
      const cut = new THREE.Group(); cut.position.set(0.35, 1.25, 0.05); cut.add(cyl(0.11, 0.11, 0.16, M.steel)); for (let i = 0; i < 4; i++) { const f = box(0.24, 0.12, 0.03, M.grey); f.rotation.y = i * Math.PI / 4; cut.add(f); }
      g.add(cut);
      g.add(box(0.5, 0.35, 0.02, M.glass, 0.35, 1.25, 0.32));
      return { g, hot: [[0.35, 1.28, 0.25, 'Айналатын фреза', 'Саусақты жарақаттайды. Фреза айналып тұрғанда өлшемеңіз, жоңқаны алмаңыз.'], [0.4, 1.1, 0.4, 'Қорғаныс экраны', 'Экранды түсіріп жұмыс істеңіз — ол жоңқаны ұстап қалады.'], [0.35, 1.05, -0.1, 'Тиск', 'Дайындаманы тискіге мықтап қысыңыз.']],
        tick: (t, dt) => { cut.rotation.y += dt * 14; table.position.x = 0.15 + Math.sin(t * .5) * 0.15; } };
    },
    saw() {
      const g = grp(bench()); g.add(box(1.6, 0.1, 0.35, M.wood2, -0.1, 0.79, 0));
      const clamp = grp(box(0.06, 0.32, 0.12, M.red, 0, 0, 0), box(0.2, 0.05, 0.12, M.red, 0.07, 0.14, 0), cyl(0.015, 0.015, 0.3, M.steel, 0.12, 0, 0)); clamp.position.set(-0.75, 0.75, 0.25); g.add(clamp);
      const saw = new THREE.Group();
      const blade = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const s = teethShape(1.1, 0.04, 30); s.lineTo(1.1, 0.0); s.lineTo(1.1, 0.12); s.lineTo(0, 0.28); s.lineTo(0, 0); return s; })(), { depth: 0.01, bevelEnabled: false }), M.steel);
      saw.add(blade);
      const handle = grp(box(0.32, 0.26, 0.06, M.wood, -0.14, 0.18, 0.005)); saw.add(handle);
      saw.rotation.z = -0.5; const sawPivot = new THREE.Group(); sawPivot.add(saw); sawPivot.position.set(0.35, 1.25, 0); g.add(sawPivot);
      return { g, hot: [[0.6, 0.95, 0.05, 'Өткір тістер', 'Қолды кесу сызығынан алыс ұстаңыз. Араны тісін төмен қаратып сақтаңыз.'], [-0.75, 0.95, 0.3, 'Қысқыш', 'Дайындама қысқышпен бекітілген — тізеге қойып кеспеңіз.']],
        tick: t => { sawPivot.position.x = 0.35 + Math.sin(t * 3.2) * 0.22; sawPivot.position.y = 1.25 + Math.sin(t * 3.2) * 0.12; } };
    },
    hammer() {
      const g = grp(bench()); g.add(box(1.2, 0.1, 0.5, M.wood2, 0, 0.79, 0));
      g.add(cyl(0.012, 0.012, 0.16, M.steel, 0.1, 0.9, 0), cyl(0.03, 0.03, 0.01, M.steel, 0.1, 0.98, 0));
      const ham = new THREE.Group(); ham.position.set(0.85, 0.95, 0);
      const arm = new THREE.Group(); arm.add(box(0.75, 0.06, 0.08, M.wood, -0.38, 0, 0)); arm.add(box(0.12, 0.12, 0.28, M.grey, -0.75, 0.03, 0)); ham.add(arm); g.add(ham);
      return { g, hot: [[0.1, 1.15, 0.1, 'Балға басы', 'Басы сабына берік бекітілуі керек. Шайқалса — жұмысты тоқтатыңыз.'], [0.1, 0.98, 0.25, 'Шеге', 'Алдымен жеңіл соғып орнатыңыз, содан кейін саусақты алыңыз.']],
        tick: t => { arm.rotation.z = -Math.abs(Math.sin(t * 2.2)) * 0.6; } };
    },
    knife() {
      const g = grp(bench()); g.add(box(1.6, 0.02, 1.0, M.mat, 0, 0.75, 0), box(1.5, 0.02, 0.11, M.steel, 0, 0.77, 0.05), box(1.3, 0.01, 0.7, M.white, 0, 0.765, -0.1));
      const k = new THREE.Group(); k.add(box(0.5, 0.07, 0.12, M.yellow, 0, 0, 0), box(0.12, 0.012, 0.08, M.steel, 0.3, -0.01, 0), box(0.06, 0.04, 0.04, M.black, -0.05, 0.05, 0)); k.rotation.y = 0; k.position.set(0, 0.83, -0.05); k.rotation.z = -0.4; g.add(k);
      return { g, hot: [[0.3, 0.86, -0.05, 'Өткір жүз', 'Өзіңнен ары кесіңіз, жүзді шамалы ғана шығарыңыз. Жұмыс біткенде ішіне жасырыңыз.'], [-0.5, 0.8, 0.12, 'Металл сызғыш', 'Сызғыш пен төсеніш қолды жүзден қорғайды.']],
        tick: t => { k.position.x = Math.sin(t * 1.4) * 0.45; } };
    },
    drill() {
      const g = grp(bench()); g.add(box(1.2, 0.12, 0.45, M.wood2, -0.2, 0.8, 0));
      const tool = pistol(M.yellow); const chuck = cyl(0.06, 0.05, 0.12, M.dark, 0.31, 0, 0, 'x'); tool.add(chuck);
      const bit = new THREE.Group(); bit.position.x = 0.37; bit.add(cyl(0.012, 0.012, 0.32, M.steel, 0.16, 0, 0, 'x', 8)); tool.add(bit);
      tool.rotation.z = -Math.PI / 2; tool.position.set(-0.2, 1.45, 0); g.add(tool);
      const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.32, 1.72, 0), new THREE.Vector3(-0.6, 1.4, 0.2), new THREE.Vector3(-0.9, 0.9, 0.3), new THREE.Vector3(-1.2, 0.05, 0.4)]), 30, 0.015, 8), M.black); g.add(cord);
      return { g, hot: [[-0.2, 1.0, 0.12, 'Айналатын бұрғы', 'Шаш пен қолғапты орап алады. Бұрғыны ауыстырарда розеткадан ажыратыңыз.'], [-0.8, 1.0, 0.3, 'Сым', 'Сым мен аша бүтін болуы керек — жарылған сыммен жұмыс істемеңіз.']],
        tick: (t, dt) => { bit.rotation.x += dt * 20; tool.position.y = 1.45 - (Math.sin(t * .8) * .5 + .5) * 0.1; } };
    },
    screw() {
      const g = grp(bench()); g.add(box(1.2, 0.12, 0.45, M.wood2, 0, 0.8, 0), cyl(0.03, 0.03, 0.02, M.steel, 0.1, 0.87, 0));
      const tool = pistol(M.blue); tool.add(box(0.22, 0.12, 0.22, M.black, -0.16, -0.48, 0));
      const bit = new THREE.Group(); bit.position.x = 0.3; bit.add(cyl(0.01, 0.01, 0.18, M.steel, 0.09, 0, 0, 'x', 6)); tool.add(bit);
      tool.rotation.z = -Math.PI / 2; tool.position.set(0.1, 1.33, 0); g.add(tool);
      return { g, hot: [[0.1, 0.95, 0.1, 'Бита', 'Бұрандаға сәйкес битаны таңдаңыз; саусақты бұрандадан алыс ұстаңыз.'], [0.1, 1.9, 0.15, 'Батарея', 'Бита ауыстырарда батареяны шешіңіз немесе құрылғыны құлыптаңыз.']],
        tick: (t, dt) => { bit.rotation.x += dt * 8; } };
    },
    sewing() {
      const g = grp(bench(2.0, 0.9, 0.7));
      g.add(box(1.4, 0.1, 0.6, M.white, 0, 0.79, 0), box(0.26, 0.6, 0.4, M.white, 0.5, 1.12, 0), box(1.2, 0.24, 0.4, M.white, -0.05, 1.5, 0), box(0.28, 0.36, 0.42, M.white, -0.55, 1.34, 0));
      g.add(box(0.9, 0.006, 0.5, M.cloth, -0.3, 0.845, 0.1));
      const wheel = cyl(0.17, 0.17, 0.06, M.grey, 0.66, 1.4, 0, 'x'); g.add(wheel);
      const needle = grp(cyl(0.012, 0.012, 0.25, M.steel, 0, 0, 0, 'y', 8), cyl(0.004, 0.004, 0.12, M.steel, 0, -0.18, 0, 'y', 6)); needle.position.set(-0.55, 1.05, 0.08); g.add(needle);
      g.add(box(0.1, 0.015, 0.08, M.steel, -0.55, 0.86, 0.08));
      return { g, hot: [[-0.55, 1.0, 0.25, 'Ине', 'Саусақты ине астына салмаңыз. Жіп өткізгенде машинаны сөндіріңіз.'], [0.7, 1.6, 0.05, 'Маховик', 'Маховикті тек өзіңізге қарай бұраңыз.']],
        tick: (t, dt) => { needle.position.y = 1.05 + Math.sin(t * 10) * 0.06; wheel.rotation.x += dt * 6; } };
    },
    needle() {
      const g = grp(bench(1.6, 0.8, 0.7));
      const cush = sph(0.2, M.red, -0.45, 0.82, 0); cush.scale.y = 0.55; g.add(cush, cyl(0.2, 0.22, 0.06, M.wood, -0.45, 0.76, 0));
      const nd = new THREE.Group(); nd.add(cyl(0.008, 0.002, 0.7, M.steel, 0, 0, 0, 'y', 8)); const eye = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 12), M.steel); eye.position.y = 0.36; nd.add(eye);
      nd.rotation.z = 1.0; nd.position.set(0.25, 0.95, 0); g.add(nd);
      const thread = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, 1.14, 0), new THREE.Vector3(-0.2, 1.25, 0.1), new THREE.Vector3(-0.1, 0.9, 0.25), new THREE.Vector3(0.3, 0.76, 0.3)]), 40, 0.004, 6), M.red); g.add(thread);
      g.add(cyl(0.05, 0.055, 0.1, M.grey, 0.45, 0.8, 0.25));
      return { g, hot: [[0.55, 0.78, 0.05, 'Үшкір ұшы', 'Инені аузыңызға салмаңыз, киімге қадамаңыз — тек жастықшада сақтаңыз.'], [0.45, 0.92, 0.25, 'Оймақ', 'Инені оймақпен итеріңіз — саусақ тесілмейді.'], [-0.45, 0.98, 0, 'Ине жастықшасы', 'Ине жоғалмауы үшін әрдайым осында қадаңыз.']],
        tick: t => { nd.rotation.z = 1.0 + Math.sin(t * 1.5) * 0.08; } };
    },
    scissors() {
      const g = grp(bench(1.6, 0.8, 0.7)); g.add(box(1.0, 0.004, 0.6, M.cloth, 0, 0.745, 0));
      const mk = (s) => { const b = new THREE.Group(); const bl = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const sh2 = new THREE.Shape(); sh2.moveTo(0, 0); sh2.lineTo(0.55, 0.01 * s); sh2.lineTo(0, 0.05 * s); sh2.lineTo(0, 0); return sh2; })(), { depth: 0.012, bevelEnabled: false }), M.steel); b.add(bl); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 20), s > 0 ? M.red : M.blue); ring.position.set(-0.14, 0.03 * s, 0.006); b.add(ring); b.add(box(0.1, 0.03, 0.012, s > 0 ? M.red : M.blue, -0.05, 0.02 * s, 0.006)); return b; };
      const a = mk(1), b = mk(-1); const sc = grp(a, b); sc.rotation.x = -Math.PI / 2; sc.position.set(-0.1, 0.77, 0); g.add(sc);
      g.add(cyl(0.012, 0.012, 0.04, M.dark, -0.1, 0.78, 0));
      return { g, hot: [[0.42, 0.8, 0, 'Өткір ұшы мен жүздер', 'Қайшыны жабық күйде, сақинасын алға беріп ұсыныңыз. Ашық күйде қалдырмаңыз.'], [-0.25, 0.8, 0.05, 'Сақиналар', 'Саусақты тек сақинаға салыңыз, жүзден алыс ұстаңыз.']],
        tick: t => { const o = (Math.sin(t * 2) * .5 + .5) * 0.28; a.rotation.z = o; b.rotation.z = -o; } };
    },
    press() {
      const g = new THREE.Group();
      g.add(box(0.9, 0.1, 0.7, M.green, 0, 0.05, 0), cyl(0.07, 0.07, 1.9, M.steel, -0.25, 1.0, -0.15), box(0.55, 0.38, 0.6, M.green, -0.05, 1.75, -0.05), box(0.6, 0.06, 0.5, M.grey, 0, 0.78, 0.05));
      g.add(box(0.3, 0.1, 0.22, M.dark, 0.05, 0.86, 0.08), box(0.16, 0.08, 0.14, M.wood2, 0.05, 0.95, 0.08));
      const spindle = new THREE.Group(); spindle.position.set(0.05, 1.45, 0.08); spindle.add(cyl(0.05, 0.05, 0.15, M.dark)); const bit = cyl(0.01, 0.01, 0.28, M.steel, 0, -0.2, 0, 'y', 8); spindle.add(bit); g.add(spindle);
      for (let i = 0; i < 3; i++) { const h = cyl(0.012, 0.012, 0.28, M.steel, 0.32, 1.7, -0.05, 'x', 6); h.rotation.y = i * 2.1; g.add(h); }
      return { g, hot: [[0.05, 1.3, 0.2, 'Айналатын бұрғы мен шпиндель', 'Шашты, жеңді, қолғапты орап алады — қолғап кимеңіз, шашты жинаңыз.'], [0.05, 0.95, 0.25, 'Машина тискісі', 'Дайындаманы қолмен ұстамаңыз — тек тискіге бекітіңіз.']],
        tick: (t, dt) => { spindle.rotation.y += dt * 18; spindle.position.y = 1.45 - (Math.sin(t * .9) * .5 + .5) * 0.12; } };
    },
    laser() {
      const g = new THREE.Group();
      g.add(box(1.9, 0.75, 1.15, M.dark, 0, 0.375, 0), box(1.75, 0.02, 1.0, M.black, 0, 0.76, 0), box(1.3, 0.02, 0.8, M.wood2, 0, 0.775, 0));
      const lid = new THREE.Group(); lid.position.set(0, 0.78, -0.55); lid.add(box(1.9, 0.04, 1.15, M.glass, 0, 0.18, 0.575)); lid.add(box(1.9, 0.2, 0.04, M.dark, 0, 0.08, 1.13)); lid.rotation.x = -0.04; g.add(lid);
      const gantry = new THREE.Group(); gantry.add(box(1.6, 0.04, 0.06, M.grey, 0, 0.88, 0)); const head = grp(box(0.1, 0.12, 0.1, M.red, 0, 0.84, 0.06)); const beam = cyl(0.006, 0.006, 0.05, M.beam, 0, 0.8, 0.06, 'y', 6); head.add(beam); gantry.add(head); g.add(gantry);
      g.add(cyl(0.08, 0.08, 0.7, M.grey, 0.7, 0.9, -0.7), box(0.25, 0.12, 0.25, M.dark, 0.7, 1.3, -0.7));
      return { g, hot: [[0, 1.02, 0.3, 'Қақпақ', 'Кесу кезінде қақпақты ашпаңыз — ол көзді лазер сәулесінен қорғайды.'], [0.2, 0.86, 0.1, 'Лазер сәулесі', 'Көзге зиян, материалды жағады. Кесуді соңына дейін бақылаңыз.'], [0.7, 1.4, -0.7, 'Сорғыш желдеткіш', 'Түтін мен газды шығарады. ПВХ кесуге болмайды — улы газ.']],
        tick: t => { gantry.position.z = Math.sin(t * 0.7) * 0.3; head.position.x = Math.sin(t * 2.1) * 0.55; beam.visible = Math.sin(t * 9) > -0.6; } };
    },
    glue() {
      const g = grp(bench(1.6, 0.8, 0.7)); g.add(box(1.0, 0.02, 0.7, M.mat, 0, 0.75, 0));
      const gun = pistol(M.green); gun.add(cyl(0.045, 0.015, 0.16, M.steel, 0.32, 0, 0, 'x'), cyl(0.035, 0.035, 0.35, M.glue, -0.38, 0.02, 0, 'x'));
      gun.position.set(-0.05, 1.12, 0); gun.rotation.z = -0.25; g.add(gun);
      const stand = grp(box(0.05, 0.25, 0.05, M.steel, 0.2, 0.88, 0), box(0.16, 0.02, 0.12, M.steel, 0.2, 0.76, 0)); g.add(stand);
      const drop = sph(0.028, M.glue, 0.33, 0.95, 0); g.add(drop);
      return { g, hot: [[0.35, 1.08, 0.08, 'Ыстық ұшы', 'Ұшы мен желім өте ыстық — күйдіреді. Қол тигізбеңіз.'], [0.2, 0.95, 0.12, 'Тұғыр', 'Тапаншаны тек тұғырына тік қойыңыз, бүйірімен жатқызбаңыз.']],
        tick: t => { const p = (t * .6) % 1; drop.position.y = 1.0 - p * 0.24; drop.scale.setScalar(0.4 + p * 0.8); } };
    },
  };

  // ---- Манекен ученика для этапа ЖҚҚ ----
  const skin = new THREE.MeshStandardMaterial({ color: '#E2B48F', roughness: 0.7 }), hairM = new THREE.MeshStandardMaterial({ color: '#2B1D14', roughness: 0.8 });
  function mannequin() {
    const g = new THREE.Group();
    g.add(cyl(0.3, 0.26, 0.85, M.blue, 0, 1.0, 0), cyl(0.12, 0.12, 0.6, M.dark, -0.12, 0.3, 0), cyl(0.12, 0.12, 0.6, M.dark, 0.12, 0.3, 0), cyl(0.08, 0.08, 0.12, skin, 0, 1.47, 0), sph(0.21, skin, 0, 1.7, 0));
    [-1, 1].forEach(s => { const a = cyl(0.075, 0.07, 0.62, M.blue, s * 0.37, 1.08, 0.1); a.rotation.x = -0.5; a.rotation.z = s * 0.12; g.add(a); g.add(sph(0.075, skin, s * 0.4, 0.82, 0.27)); });
    const hair = grp(sph(0.225, hairM, 0, 1.74, -0.03), cyl(0.09, 0.05, 0.4, hairM, 0, 1.45, -0.2)); g.add(hair);
    [-0.075, 0.075].forEach(x => g.add(sph(0.02, M.black, x, 1.72, 0.19)));
    const ppe = {
      eyes: grp(box(0.36, 0.05, 0.02, M.black, 0, 1.73, 0.2), box(0.13, 0.08, 0.03, new THREE.MeshPhysicalMaterial({ color: '#90CAF9', transparent: true, opacity: 0.6, roughness: 0.1 }), -0.075, 1.72, 0.215), box(0.13, 0.08, 0.03, new THREE.MeshPhysicalMaterial({ color: '#90CAF9', transparent: true, opacity: 0.6, roughness: 0.1 }), 0.075, 1.72, 0.215)),
      apron: grp(box(0.5, 0.75, 0.03, M.yellow, 0, 0.95, 0.29), box(0.3, 0.02, 0.02, M.yellow, 0, 1.36, 0.22)),
      cap: (() => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.235, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.yellow); c.position.set(0, 1.74, -0.01); return grp(c, box(0.3, 0.02, 0.14, M.yellow, 0, 1.75, 0.24)); })(),
      gloves: grp(sph(0.095, M.yellow, -0.4, 0.82, 0.27), sph(0.095, M.yellow, 0.4, 0.82, 0.27)),
      thimble: cyl(0.025, 0.03, 0.05, M.grey, 0.45, 0.86, 0.33),
    };
    Object.values(ppe).forEach(p => { p.visible = false; g.add(p); });
    return { g, ppe, hair, hot: [], tick: t => { g.rotation.y = Math.sin(t * .6) * 0.35; } };
  }

  // ---- Управление ----
  let cur = null, curId = '', yaw = 0.6, pitch = 0.32, dist = 4, target = new THREE.Vector3(), userT = 0, man = null;
  const hsEls = [];
  function fit(g) {
    const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    const r = Math.max(s.x, s.y * 1.2, s.z); target.set(c.x, c.y * 0.95, c.z); dist = r * 2.3 + 0.7;
  }
  function clearHs() { hsEls.forEach(e => e.remove()); hsEls.length = 0; cap.innerHTML = '<b>3D модель</b><span>Тартып айналдырыңыз, «!» белгісін басыңыз.</span>'; }
  function setModel(m, id) {
    if (cur) scene.remove(cur.g);
    cur = m; curId = id; sh(m.g); scene.add(m.g); fit(m.g); clearHs();
    m.hot.forEach(([x, y, z, t, d]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'hs'; b.textContent = '!'; b.setAttribute('aria-label', 'Қауіпті аймақ: ' + t);
      b.addEventListener('click', () => { hsEls.forEach(e => e.classList.remove('on')); b.classList.add('on'); cap.innerHTML = `<b>⚠ ${t}</b><span>${d}</span>`; });
      b._p = new THREE.Vector3(x, y, z); layer.appendChild(b); hsEls.push(b);
    });
  }
  window.V3 = {
    show(id) { if (curId === id && cur && !man) return; man = null; if (MODELS[id]) setModel(MODELS[id](), id); },
    mannequin() { man = mannequin(); setModel(man, 'man'); cap.innerHTML = '<b>Оқушы</b><span>Таңдаған қорғаныс құралдарыңыз манекенде көрінеді.</span>'; },
    wear(list) { if (!man) return; Object.entries(man.ppe).forEach(([k, o]) => (o.visible = list.includes(k))); man.hair.children[1].visible = !list.includes('cap'); },
    pulse(ok) { alarm.color.set(ok ? '#2E7D32' : '#FF3B30'); alarm.intensity = 30; if (cur && !ok) cur.shake = 0.5; },
  };

  // Вращение мышью / пальцем, колесо — масштаб
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); userT = 4; });
  canvas.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag[0]) * 0.008; pitch = Math.min(1.2, Math.max(0.05, pitch + (e.clientY - drag[1]) * 0.006)); drag = [e.clientX, e.clientY]; userT = 4; });
  ['pointerup', 'pointercancel'].forEach(ev => canvas.addEventListener(ev, () => (drag = null)));
  canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.min(9, Math.max(1.5, dist * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });

  const ro = new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); });
  ro.observe(host);
  const clock = new THREE.Clock(), V = new THREE.Vector3();
  function loop() {
    requestAnimationFrame(loop);
    if (!host.offsetParent || document.hidden || !cur) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    if (!reduce) { if (userT > 0) userT -= dt; else yaw += dt * 0.25; cur.tick(t, dt); }
    let sx = 0; if (cur.shake > 0) { cur.shake -= dt; sx = Math.sin(t * 60) * 0.05 * cur.shake; }
    camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist + sx, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(target);
    alarm.intensity *= 0.93;
    renderer.render(scene, camera);
    const w = host.clientWidth, h = host.clientHeight;
    hsEls.forEach(b => { V.copy(b._p).applyMatrix4(cur.g.matrixWorld).project(camera); const vis = V.z < 1 && Math.abs(V.x) < 1.05 && Math.abs(V.y) < 1.05; b.style.display = vis ? '' : 'none'; b.style.transform = `translate(${(V.x * .5 + .5) * w - 15}px,${(-V.y * .5 + .5) * h - 15}px)`; });
  }
  loop();
  window.dispatchEvent(new Event('v3-ready'));
}
