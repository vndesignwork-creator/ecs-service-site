/* =========================================================
   ECS Service — Cena Three.js
   Placa de circuito com impulsos de dados + núcleo flutuante.
   Uso: <div class="hero-canvas" data-scene="hero|page"></div>
   ========================================================= */
import * as THREE from "three";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function rand(seed) {
  // PRNG determinístico (mulberry32) para um desenho estável
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildTraces(count, size, rnd) {
  const positions = [];
  const dists = [];
  const offsets = [];
  const pads = [];
  const step = 0.6;
  const dirs = [
    [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
  ];

  for (let i = 0; i < count; i++) {
    let x = Math.round(((rnd() - 0.5) * size) / step) * step;
    let z = Math.round(((rnd() - 0.5) * size) / step) * step;
    let d = Math.floor(rnd() * 4) * 2; // começa numa direcção ortogonal
    const len = 6 + Math.floor(rnd() * 22);
    const offset = rnd() * 50;
    let dist = 0;
    pads.push(x, 0, z);

    for (let s = 0; s < len; s++) {
      if (rnd() < 0.22) d = (d + (rnd() < 0.5 ? 1 : 7)) % 8; // curvas a 45°
      const [dx, dz] = dirs[d];
      const segLen = step * (dx && dz ? Math.SQRT2 : 1);
      const nx = x + dx * step;
      const nz = z + dz * step;
      if (Math.abs(nx) > size / 2 || Math.abs(nz) > size / 2) break;
      positions.push(x, 0, z, nx, 0, nz);
      dists.push(dist, dist + segLen);
      offsets.push(offset, offset);
      dist += segLen;
      x = nx; z = nz;
    }
    pads.push(x, 0, z);
  }
  return { positions, dists, offsets, pads };
}

function init(container) {
  const variant = container.dataset.scene || "hero";
  const isHero = variant === "hero";
  // Telemóvel / ecrã tátil: menos geometria, sem antialias e resolução limitada
  const lite = window.innerWidth < 900 || matchMedia("(pointer: coarse)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !lite, alpha: true, powerPreference: lite ? "low-power" : "high-performance" });
  } catch (e) {
    container.classList.add("no-webgl");
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);
  requestAnimationFrame(() => requestAnimationFrame(() => renderer.domElement.classList.add("is-ready")));

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x07090f, isHero ? 0.055 : 0.07);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const camBase = isHero ? new THREE.Vector3(0, 7.5, 13) : new THREE.Vector3(0, 9, 10);
  camera.position.copy(camBase);
  camera.lookAt(0, 0, 0);

  const rnd = rand(isHero ? 1977 : 2650);
  const board = new THREE.Group();
  scene.add(board);

  /* --- Pistas de circuito com impulsos (shader) --- */
  const size = isHero ? 34 : 30;
  const t = buildTraces(Math.round((isHero ? 240 : 160) * (lite ? 0.55 : 1)), size, rnd);
  const traceGeo = new THREE.BufferGeometry();
  traceGeo.setAttribute("position", new THREE.Float32BufferAttribute(t.positions, 3));
  traceGeo.setAttribute("aDist", new THREE.Float32BufferAttribute(t.dists, 1));
  traceGeo.setAttribute("aOffset", new THREE.Float32BufferAttribute(t.offsets, 1));

  const traceMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColA: { value: new THREE.Color("#2ee6c5") },
      uColB: { value: new THREE.Color("#8a7dff") },
      uBase: { value: 0.09 },
    },
    vertexShader: /* glsl */ `
      attribute float aDist;
      attribute float aOffset;
      varying float vDist;
      varying float vOffset;
      varying float vFade;
      void main() {
        vDist = aDist;
        vOffset = aOffset;
        vFade = 1.0 - smoothstep(6.0, 17.0, length(position.xz));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColA;
      uniform vec3 uColB;
      uniform float uBase;
      varying float vDist;
      varying float vOffset;
      varying float vFade;
      void main() {
        float p = fract((vDist - uTime * 2.2 - vOffset) / 14.0);
        float pulse = smoothstep(0.86, 1.0, p);
        vec3 col = mix(uColB, uColA, pulse);
        float alpha = (uBase + pulse * 0.95) * vFade;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  board.add(new THREE.LineSegments(traceGeo, traceMat));

  /* --- Pontos de solda (pads) --- */
  const padGeo = new THREE.BufferGeometry();
  padGeo.setAttribute("position", new THREE.Float32BufferAttribute(t.pads, 3));
  const padMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uPx: { value: renderer.getPixelRatio() }, uCol: { value: new THREE.Color("#2ee6c5") }, uAlpha: { value: 0.55 } },
    vertexShader: /* glsl */ `
      uniform float uPx;
      varying float vFade;
      void main() {
        vFade = 1.0 - smoothstep(6.0, 17.0, length(position.xz));
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = 70.0 * uPx / -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCol;
      uniform float uAlpha;
      varying float vFade;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float ring = smoothstep(0.5, 0.42, d) - smoothstep(0.3, 0.22, d) * 0.6;
        gl_FragColor = vec4(uCol, ring * uAlpha * vFade);
      }
    `,
  });
  board.add(new THREE.Points(padGeo, padMat));

  /* --- Chips (componentes) --- */
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x0d1220, metalness: 0.6, roughness: 0.35 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x2ee6c5, transparent: true, opacity: 0.55 });
  const chips = [];
  const chipCount = isHero ? 9 : 6;
  for (let i = 0; i < chipCount; i++) {
    const w = 0.8 + rnd() * 1.6;
    const d = 0.8 + rnd() * 1.6;
    const geo = new THREE.BoxGeometry(w, 0.22, d);
    const chip = new THREE.Mesh(geo, chipMat);
    const ang = rnd() * Math.PI * 2;
    const rad = 3 + rnd() * 9;
    chip.position.set(Math.cos(ang) * rad, 0.11, Math.sin(ang) * rad);
    chip.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
    chip.userData.phase = rnd() * Math.PI * 2;
    board.add(chip);
    chips.push(chip);
  }

  /* --- Núcleo flutuante (apenas na página inicial) --- */
  const core = new THREE.Group();
  let coreSolid = null, coreWire = null, ringMat = null, glow = null;
  if (isHero) {
    const ico = new THREE.IcosahedronGeometry(1.5, 1);
    coreSolid = new THREE.Mesh(
      ico,
      new THREE.MeshStandardMaterial({
        color: 0x0b1424, metalness: 0.9, roughness: 0.2,
        emissive: 0x0a3d48, emissiveIntensity: 0.6, flatShading: true,
      })
    );
    coreWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.95, 1)),
      new THREE.LineBasicMaterial({ color: 0x2ee6c5, transparent: true, opacity: 0.35 })
    );
    core.add(coreSolid, coreWire);

    ringMat = new THREE.MeshBasicMaterial({ color: 0x8a7dff, transparent: true, opacity: 0.45 });
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7 + i * 0.55, 0.012, 8, 160), ringMat);
      ring.rotation.set(Math.PI / 2 + i * 0.5, i * 0.7, 0);
      ring.userData.speed = 0.15 + i * 0.08;
      core.add(ring);
    }
    core.position.set(4.2, 2.6, 0);
    scene.add(core);

    glow = new THREE.PointLight(0x2ee6c5, 30, 14, 2);
    glow.position.copy(core.position);
    scene.add(glow);
  }

  /* --- Partículas no ar --- */
  const pCount = isHero ? 700 : 350;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (rnd() - 0.5) * 30;
    pPos[i * 3 + 1] = rnd() * 9;
    pPos[i * 3 + 2] = (rnd() - 0.5) * 30;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({ color: 0x9fdcff, size: 0.035, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  scene.add(particles);

  /* --- Luzes --- */
  scene.add(new THREE.AmbientLight(0x6b7fa8, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(5, 10, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8a7dff, 1.2);
  rim.position.set(-6, 3, -6);
  scene.add(rim);

  /* --- Tema claro / escuro --- */
  const PALETTE = {
    dark: {
      fog: 0x07090f, a: "#2ee6c5", b: "#8a7dff", base: 0.09, blend: THREE.AdditiveBlending,
      pad: "#2ee6c5", padA: 0.55, particles: 0x9fdcff, pOp: 0.6, edge: 0x2ee6c5, chip: 0x0d1220,
      core: 0x0b1424, emissive: 0x0a3d48, wire: 0x2ee6c5, ring: 0x8a7dff, glow: 30,
    },
    light: {
      fog: 0xf3f5f9, a: "#0a8f7a", b: "#1a66d0", base: 0.16, blend: THREE.NormalBlending,
      pad: "#1a66d0", padA: 0.45, particles: 0x1a66d0, pOp: 0.35, edge: 0x0a8f7a, chip: 0xdfe5ee,
      core: 0xe6ecf5, emissive: 0x0a8f7a, wire: 0x1a66d0, ring: 0x5b4de0, glow: 8,
    },
  };
  const applyTheme = (theme) => {
    const c = PALETTE[theme === "light" ? "light" : "dark"];
    scene.fog.color.setHex(c.fog);
    traceMat.uniforms.uColA.value.set(c.a);
    traceMat.uniforms.uColB.value.set(c.b);
    traceMat.uniforms.uBase.value = c.base;
    padMat.uniforms.uCol.value.set(c.pad);
    padMat.uniforms.uAlpha.value = c.padA;
    [traceMat, padMat, particles.material].forEach((m) => { m.blending = c.blend; m.needsUpdate = true; });
    particles.material.color.setHex(c.particles);
    particles.material.opacity = c.pOp;
    edgeMat.color.setHex(c.edge);
    chipMat.color.setHex(c.chip);
    if (coreSolid) {
      coreSolid.material.color.setHex(c.core);
      coreSolid.material.emissive.setHex(c.emissive);
      coreSolid.material.emissiveIntensity = theme === "light" ? 0.12 : 0.6;
      coreWire.material.color.setHex(c.wire);
      ringMat.color.setHex(c.ring);
      glow.intensity = c.glow;
    }
  };
  applyTheme(document.documentElement.dataset.theme);
  document.addEventListener("themechange", (e) => applyTheme(e.detail));

  /* --- Dimensionamento --- */
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Em ecrãs estreitos afasta a câmara e centra o núcleo
    const narrow = w < 760;
    camera.fov = narrow ? 60 : 45;
    if (isHero) core.position.x = narrow ? 0 : 4.2;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(container);

  /* --- Interacção --- */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  let visible = true;
  let running = true;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !running) { running = true; clock.getDelta(); requestAnimationFrame(render); }
  }).observe(container);

  const clock = new THREE.Clock();
  let elapsed = 0;

  const render = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) { running = false; return; }
    elapsed += reduceMotion ? 0 : dt;

    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    traceMat.uniforms.uTime.value = elapsed;
    board.rotation.y = elapsed * 0.03 + mouse.x * 0.12;

    const scroll = Math.min(window.scrollY / window.innerHeight, 1.5);
    camera.position.x = camBase.x + mouse.x * 1.2;
    camera.position.y = camBase.y - mouse.y * 0.8 + scroll * 2.5;
    camera.position.z = camBase.z;
    camera.lookAt(0, scroll * 0.8, 0);

    chips.forEach((c) => {
      c.position.y = 0.11 + Math.max(0, Math.sin(elapsed * 0.8 + c.userData.phase)) * 0.25;
    });

    if (isHero) {
      core.rotation.y = elapsed * 0.35;
      core.rotation.x = elapsed * 0.18;
      core.position.y = 2.6 + Math.sin(elapsed * 1.1) * 0.25;
      core.children.forEach((ch) => {
        if (ch.userData.speed) ch.rotation.z = elapsed * ch.userData.speed;
      });
    }

    particles.rotation.y = elapsed * 0.02;
    particles.position.y = Math.sin(elapsed * 0.3) * 0.2;

    renderer.render(scene, camera);
    if (!reduceMotion || elapsed === 0) requestAnimationFrame(render);
  };
  // Compila os shaders em segundo plano (quando suportado) antes do 1.º frame
  const start = () => { clock.getDelta(); render(); };
  if (renderer.compileAsync) renderer.compileAsync(scene, camera).then(start, start);
  else start();
}

document.querySelectorAll("[data-scene]").forEach(init);
