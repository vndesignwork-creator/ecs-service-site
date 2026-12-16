/* =========================================================
   ECS Service — Hero "vista explodida"
   As peças começam dispersas num espaço surreal (desfocadas,
   rodadas, a flutuar) e montam-se em vista explodida com o scroll.
   ========================================================= */
(() => {
  const section = document.querySelector(".xplode");
  if (!section) return;

  const stage = section.querySelector(".xplode-stage");
  const intro = section.querySelector(".xplode-intro .hero-content");
  // Blocos de texto do início: as peças que passem por cima ficam quase invisíveis
  const textBlocks = intro ? [...intro.children] : [];
  const outro = section.querySelector(".outro-content");
  const ghost = section.querySelector(".xplode-ghost");
  const bar = section.querySelector(".xplode-progress .bar i");
  const cue = section.querySelector(".scroll-cue");
  const lines = [...section.querySelectorAll(".xplode-lines line")];
  const labels = [...section.querySelectorAll(".xlabel")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /*
   * Posição final (l, t, w em % do palco 4:3) baseada na composição de referência.
   * from: deslocamento inicial (x em vw, y em vh), rotação, escala, desfoque e rotação 3D.
   * win: janela do scroll [início, fim] em que a peça viaja até ao lugar.
   * spread: afastamento vertical extra (% do palco) na fase "explodida".
   * debris: peça solta que se funde com a placa e desaparece ao chegar.
   */
  const PARTS = {
    "board-base":   { l: 13,   t: 63,  w: 74,  z: 1, from: { x: 10,  y: 70,  r: 14,  s: 1.5,  b: 6, rx: 55 }, win: [0.12, 0.52], spread: 6,  float: 6 },
    "board-main":   { l: 12,   t: 41,  w: 74,  z: 2, from: { x: -46, y: 30,  r: -22, s: 0.7,  b: 3, rx: -40 }, win: [0.16, 0.56], spread: 2,  float: 9 },
    "board-io":     { l: 13,   t: 22,  w: 72,  z: 3, from: { x: 44,  y: -14, r: 18,  s: 0.85, b: 2, rx: 35 }, win: [0.2, 0.6],  spread: -2, float: 8 },
    "tuner-shield": { l: 16,   t: -1,  w: 17,  z: 4, from: { x: -36, y: -42, r: -40, s: 1.9,  b: 8, rx: 0 },  win: [0.3, 0.66], spread: -7, float: 14 },
    "shield":       { l: 31,   t: 6,   w: 22,  z: 4, from: { x: 6,   y: -58, r: 32,  s: 0.5,  b: 1, rx: 0 },  win: [0.32, 0.68], spread: -7, float: 12 },
    "bracket":      { l: 55,   t: 3,   w: 30,  z: 4, from: { x: 46,  y: -46, r: -28, s: 1.3,  b: 5, rx: 0 },  win: [0.34, 0.7],  spread: -7, float: 12 },
    "tuner":        { l: 17,   t: 23,  w: 12,  z: 5, from: { x: -30, y: 4,   r: 60,  s: 2.6,  b: 10, rx: 0 }, win: [0.06, 0.6],  debris: true, float: 18 },
    "scart":        { l: 26,   t: 21,  w: 15,  z: 5, from: { x: 38,  y: 34,  r: -50, s: 1.7,  b: 4, rx: 0 },  win: [0.08, 0.62], debris: true, float: 16 },
    "vga":          { l: 44,   t: 28,  w: 11,  z: 5, from: { x: -12, y: 40,  r: 90,  s: 0.9,  b: 0, rx: 0 },  win: [0.1, 0.64],  debris: true, float: 20 },
    "connectors":   { l: 56,   t: 17,  w: 26,  z: 5, from: { x: 30,  y: -30, r: 40,  s: 2.1,  b: 7, rx: 0 },  win: [0.12, 0.66], debris: true, float: 15 },
  };

  const parts = [...stage.querySelectorAll(".part")].map((el, i) => {
    const cfg = PARTS[el.dataset.part];
    el.style.left = cfg.l + "%";
    el.style.top = cfg.t + "%";
    el.style.width = cfg.w + "%";
    el.style.zIndex = cfg.z;
    return { el, cfg, phase: i * 1.37 };
  });

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (p, a, b) => clamp((p - a) / (b - a));
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;

  let target = 0, progress = 0, lastMeasure = -1e9;
  let mx = 0, my = 0, tmx = 0, tmy = 0;
  let vw = innerWidth, vh = innerHeight, stageH = stage.offsetHeight;

  const measure = () => {
    vw = innerWidth;
    vh = innerHeight;
    stageH = stage.offsetHeight;
    readScroll();
  };
  const readScroll = () => {
    const r = section.getBoundingClientRect();
    const total = section.offsetHeight - vh;
    target = clamp(-r.top / total);
  };

  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("pointermove", (e) => {
    tmx = e.clientX / vw - 0.5;
    tmy = e.clientY / vh - 0.5;
  }, { passive: true });
  measure();

  // Só anima enquanto o hero está no ecrã
  let inView = true, looping = true;
  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (inView && !looping) { looping = true; requestAnimationFrame(render); }
  }).observe(section);

  const render = (time) => {
    if (!inView) { looping = false; return; }
    const t = time / 1000;
    progress = reduce ? 1 : lerp(progress, target, 0.09);
    mx = lerp(mx, tmx, 0.06);
    my = lerp(my, tmy, 0.06);
    const p = progress;

    // Fase "explodida": as camadas afastam-se e surgem as guias
    const spread = easeInOut(range(p, 0.68, 0.84));
    // Saída: o conjunto sobe e afasta-se ligeiramente
    const exit = easeInOut(range(p, 0.9, 1));

    parts.forEach(({ el, cfg, phase }) => {
      const k = easeInOut(range(p, cfg.win[0], cfg.win[1]));
      const inv = 1 - k;
      const f = cfg.from;
      const floatAmp = cfg.float * (0.25 + inv * 0.75);
      const fy = Math.sin(t * 0.9 + phase) * floatAmp;
      const fx = Math.cos(t * 0.6 + phase) * floatAmp * 0.5;
      const fr = Math.sin(t * 0.5 + phase) * (2 + inv * 6);

      // Profundidade: peças maiores (mais "perto") reagem mais ao rato
      const depth = lerp(f.s, 1, k);
      const px = mx * 60 * depth * (0.3 + inv);
      const py = my * 40 * depth * (0.3 + inv);

      const x = (f.x * vw) / 100 * inv + fx + px;
      const y = (f.y * vh) / 100 * inv + fy + py + ((cfg.spread || 0) * stageH) / 100 * spread;
      const rot = f.r * inv + fr * (cfg.debris ? 1 : 0.5) * inv;
      const scale = lerp(f.s, 1, k);
      const rx = f.rx * inv;
      const blur = f.b * inv;

      el.style.transform =
        `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(1200px) rotateX(${rx.toFixed(1)}deg) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

      let opacity = clamp(0.35 + k * 1.2 + (cfg.debris ? 0.4 : 0));
      let bright = 1;
      if (cfg.debris) {
        // Ao encaixar, brilha e funde-se com a placa
        const lock = range(p, cfg.win[1] - 0.04, cfg.win[1] + 0.05);
        opacity *= 1 - lock;
        bright = 1 + Math.sin(lock * Math.PI) * 0.9;
      }
      el._op = opacity;
      // Filtros são caros: só reescrever quando mudam de facto
      const filt = `blur(${blur.toFixed(1)}px) brightness(${bright.toFixed(2)}) drop-shadow(0 ${(30 * scale).toFixed(0)}px ${(40 * scale).toFixed(0)}px rgba(0,0,0,.55))`;
      if (filt !== el._filt) { el.style.filter = filt; el._filt = filt; }
    });

    // Legibilidade: enquanto o texto inicial está visível, as peças que o
    // cruzam ficam transparentes (leituras feitas depois de todas as escritas)
    const introVis = 1 - easeInOut(range(p, 0.04, 0.2));
    // Medir sobreposições no máximo ~8x por segundo (as medições forçam layout)
    const measureNow = introVis > 0.01 && time - lastMeasure > 120;
    if (measureNow) lastMeasure = time;
    const boxes = measureNow
      ? textBlocks.map((b) => b.getBoundingClientRect()).filter((r) => r.width && r.height)
      : null;
    parts.forEach(({ el }) => {
      let op = el._op;
      if (introVis <= 0.01) el._cover = 0;
      else if (boxes) {
        const r = el.getBoundingClientRect();
        const area = Math.max(1, r.width * r.height);
        let cover = 0;
        boxes.forEach((b) => {
          const w = Math.min(r.right, b.right + 16) - Math.max(r.left, b.left - 16);
          const h = Math.min(r.bottom, b.bottom + 12) - Math.max(r.top, b.top - 12);
          if (w > 0 && h > 0) cover += (w * h) / area;
        });
        el._cover = clamp(cover * 2.5);
      }
      op *= 1 - 0.88 * (el._cover || 0) * introVis;
      const os = op.toFixed(2);
      if (os !== el._os) { el.style.opacity = os; el._os = os; }
    });

    // Palco: abre espaço para o texto final (direita no desktop, acima no telemóvel)
    const shift = easeInOut(range(p, 0.72, 0.88));
    const wide = vw > 900;
    const sx = wide ? shift * 17 : 0;
    const sy = (wide ? 0 : -shift * 17) - exit * 6;
    const sc = 1 - shift * (wide ? 0.1 : 0.14) - exit * 0.06;
    stage.style.transform =
      `translate(-50%, -50%) translate(${sx.toFixed(2)}vw, ${sy.toFixed(2)}vh) scale(${sc.toFixed(3)})`;

    // Guias tracejadas e etiquetas
    lines.forEach((ln, i) => {
      const d = easeOut(range(p, 0.7 + i * 0.015, 0.84 + i * 0.015));
      ln.style.strokeDashoffset = 0;
      ln.style.opacity = (d * 0.75).toFixed(3);
    });
    labels.forEach((lb, i) => {
      const d = easeOut(range(p, 0.74 + i * 0.03, 0.84 + i * 0.03)) * (1 - exit);
      lb.style.opacity = d.toFixed(3);
      lb.style.transform = `translateY(${((1 - d) * 12).toFixed(1)}px)`;
      lb.style.marginTop = ((lb.dataset.spread || 0) * spread * stageH / 100).toFixed(1) + "px";
    });

    // Texto inicial sai; texto final entra
    if (intro) {
      const o = 1 - easeInOut(range(p, 0.04, 0.2));
      intro.style.opacity = o.toFixed(3);
      intro.style.transform = `translateY(${(-(1 - o) * 80).toFixed(1)}px)`;
      intro.style.filter = `blur(${((1 - o) * 8).toFixed(1)}px)`;
      intro.style.visibility = o < 0.01 ? "hidden" : "visible";
    }
    if (outro) {
      const o = easeOut(range(p, 0.8, 0.92));
      outro.style.opacity = o.toFixed(3);
      outro.style.transform = `translateY(${((1 - o) * 40).toFixed(1)}px)`;
      outro.style.visibility = o < 0.01 ? "hidden" : "visible";
    }
    if (ghost) {
      ghost.style.transform = `translate(-50%, -50%) translate(${(mx * -30).toFixed(1)}px, ${(p * -30).toFixed(1)}vh) scale(${(1 + p * 0.25).toFixed(3)})`;
      ghost.style.opacity = (1 - exit).toFixed(3);
    }
    if (cue) cue.style.opacity = (1 - range(p, 0, 0.05)).toFixed(3);
    if (bar) bar.style.transform = `scaleY(${p.toFixed(4)})`;

    // Peças só aparecem depois do 1.º frame já posicionado (evita ver a placa montada)
    if (!section.classList.contains("is-live")) section.classList.add("is-live");
    requestAnimationFrame(render);
  };
  requestAnimationFrame(render);
})();
