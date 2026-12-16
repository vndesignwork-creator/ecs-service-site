/* =========================================================
   ECS Service — Interacções e animações
   ========================================================= */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Ano no rodapé ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Tema claro / escuro ---------- */
  const root = document.documentElement;
  const themeBtn = $(".theme-toggle");
  const metaTheme = $('meta[name="theme-color"]');
  const syncThemeUI = () => {
    const light = root.dataset.theme === "light";
    themeBtn?.setAttribute("aria-label", light ? "Mudar para tema escuro" : "Mudar para tema claro");
    themeBtn?.setAttribute("aria-pressed", String(light));
    metaTheme?.setAttribute("content", light ? "#f3f5f9" : "#07090f");
  };
  const setTheme = (theme) => {
    root.dataset.theme = theme;
    try { localStorage.setItem("ecs-theme", theme); } catch (e) {}
    syncThemeUI();
    document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
  };
  syncThemeUI();
  themeBtn?.addEventListener("click", (e) => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    // Revelação circular a partir do botão (View Transitions), com recurso a transição simples
    if (document.startViewTransition && !reduceMotion) {
      const r = themeBtn.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(() => setTheme(next));
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      });
    } else {
      root.classList.add("theme-anim");
      setTheme(next);
      setTimeout(() => root.classList.remove("theme-anim"), 500);
    }
  });
  // Segue o sistema enquanto o utilizador não escolher manualmente
  window.matchMedia("(prefers-color-scheme: light)").addEventListener?.("change", (e) => {
    let saved = null;
    try { saved = localStorage.getItem("ecs-theme"); } catch (err) {}
    if (!saved) { root.dataset.theme = e.matches ? "light" : "dark"; syncThemeUI(); document.dispatchEvent(new CustomEvent("themechange", { detail: root.dataset.theme })); }
  });

  /* ---------- Header: estado ao fazer scroll ---------- */
  const header = $(".site-header");
  const toTop = $(".to-top");
  const onScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle("is-scrolled", y > 20);
    toTop?.classList.toggle("is-visible", y > 700);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  toTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  /* ---------- Menu móvel ---------- */
  const toggle = $(".nav-toggle");
  const mobileMenu = $("#menu-movel");
  const toggleLabel = toggle?.querySelector(".visually-hidden");
  const isOpen = () => document.body.classList.contains("nav-open");
  const setNav = (open) => {
    document.body.classList.toggle("nav-open", open);
    toggle?.setAttribute("aria-expanded", String(open));
    if (toggleLabel) toggleLabel.textContent = open ? "Fechar menu" : "Abrir menu";
    if (mobileMenu) mobileMenu.inert = !open;
    document.documentElement.style.overflow = open ? "hidden" : "";
  };
  toggle?.addEventListener("click", () => setNav(!isOpen()));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) { setNav(false); toggle?.focus(); }
  });
  $$("#menu-movel a").forEach((a) => a.addEventListener("click", () => isOpen() && setNav(false)));
  matchMedia("(min-width: 901px)").addEventListener("change", (e) => e.matches && isOpen() && setNav(false));

  /* ---------- Revelar ao entrar no ecrã ---------- */
  const revealEls = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Contadores animados ---------- */
  const counters = $$("[data-count]");
  const animateCount = (el) => {
    const target = Number(el.dataset.count);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const fromYear = el.dataset.from ? new Date().getFullYear() - Number(el.dataset.from) : null;
    const end = fromYear ?? target;
    if (reduceMotion) { el.textContent = prefix + end + suffix; return; }
    const duration = 1800;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = prefix + Math.round(end * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (counters.length) {
    const cio = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); }
      }),
      { threshold: 0.6 }
    );
    counters.forEach((c) => cio.observe(c));
  }

  /* ---------- Cartões: foco de luz + inclinação 3D ---------- */
  if (finePointer && !reduceMotion) {
    $$(".card, .service-row, .info-item").forEach((card) => {
      const tilt = card.classList.contains("card");
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        card.style.setProperty("--mx", `${x}px`);
        card.style.setProperty("--my", `${y}px`);
        if (tilt) {
          const rx = ((y / r.height) - 0.5) * -6;
          const ry = ((x / r.width) - 0.5) * 6;
          card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
        }
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });

    /* Botões magnéticos */
    $$(".btn").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty("--bx", `${(e.clientX - r.left - r.width / 2) * 0.22}px`);
        btn.style.setProperty("--by", `${(e.clientY - r.top - r.height / 2) * 0.3}px`);
      });
      btn.addEventListener("pointerleave", () => {
        btn.style.setProperty("--bx", "0px");
        btn.style.setProperty("--by", "0px");
      });
    });

    /* Brilho que segue o cursor */
    const glow = $(".cursor-glow");
    if (glow) {
      let gx = innerWidth / 2, gy = innerHeight / 3, tx = gx, ty = gy;
      window.addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
      const loop = () => {
        gx += (tx - gx) * 0.12;
        gy += (ty - gy) * 0.12;
        glow.style.transform = `translate(${gx}px, ${gy}px)`;
        requestAnimationFrame(loop);
      };
      loop();
    }
  } else {
    $(".cursor-glow")?.remove();
  }

  /* ---------- Transição entre páginas ---------- */
  const veil = $(".page-transition");
  $$("a[href]").forEach((a) => {
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || a.target === "_blank") return;
    if (/^https?:/i.test(href)) return;
    a.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || reduceMotion || !veil) return;
      e.preventDefault();
      veil.classList.add("is-leaving");
      setTimeout(() => (window.location.href = href), 380);
    });
  });
  window.addEventListener("pageshow", (e) => { if (e.persisted) veil?.classList.remove("is-leaving"); });

  /* ---------- Estado aberto/fechado (horário) ---------- */
  $$("[data-open-status]").forEach((el) => {
    const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Lisbon" }));
    const day = now.getDay();
    const mins = now.getHours() * 60 + now.getMinutes();
    const weekday = day >= 1 && day <= 5;
    const open = weekday && ((mins >= 540 && mins < 780) || (mins >= 840 && mins < 1080));
    el.classList.add(open ? "is-open" : "is-closed");
    el.textContent = open ? "Aberto agora" : "Fechado de momento";
  });

  /* ---------- Imagens reais com fallback ----------
     Se a foto existir, o .visual ganha .has-photo (ou .has-cutout);
     se não existir, a imagem é removida e fica a ilustração SVG. */
  $$(".visual-img").forEach((img) => {
    const box = img.closest(".visual");
    const ok = () => {
      img.classList.add("is-loaded");
      box?.classList.add(img.classList.contains("is-cutout") ? "has-cutout" : "has-photo");
    };
    const fail = () => img.remove();
    if (img.complete) { img.naturalWidth ? ok() : fail(); }
    else { img.addEventListener("load", ok, { once: true }); img.addEventListener("error", fail, { once: true }); }
  });

  $$(".partner img").forEach((img) => {
    const box = img.closest(".partner");
    const ok = () => box.classList.add("has-logo");
    if (img.complete) { img.naturalWidth ? ok() : img.remove(); }
    else { img.addEventListener("load", ok, { once: true }); img.addEventListener("error", () => img.remove(), { once: true }); }
  });

  /* Parallax subtil dentro das molduras das fotos */
  if (!reduceMotion) {
    const photos = $$(".visual-img:not(.is-cutout)");
    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      photos.forEach((img) => {
        if (!img.isConnected) return;
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const offset = (r.top + r.height / 2 - vh / 2) / vh; // -1 … 1
        img.style.setProperty("--py", `${(offset * -6).toFixed(2)}%`);
      });
      ticking = false;
    };
    if (photos.length) {
      window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
      update();
    }
  }

  /* ---------- Formulário de contacto ---------- */
  const form = $("#contact-form");
  if (form) {
    const status = $(".form-status", form);
    const setError = (field, msg) => {
      const wrap = field.closest(".field");
      wrap?.classList.toggle("has-error", !!msg);
      const err = wrap?.querySelector(".error");
      if (err) err.textContent = msg || "";
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = true;
      const name = form.elements.nome;
      const email = form.elements.email;
      const msg = form.elements.mensagem;
      const consent = form.elements.consentimento;

      if (name.value.trim().length < 2) { setError(name, "Indique o seu nome."); ok = false; } else setError(name);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { setError(email, "Indique um email válido."); ok = false; } else setError(email);
      if (msg.value.trim().length < 10) { setError(msg, "Descreva o seu pedido (mín. 10 caracteres)."); ok = false; } else setError(msg);
      if (!consent.checked) { status.textContent = "Por favor, aceite a política de privacidade."; status.style.color = "var(--accent-2)"; ok = false; }
      if (!ok) return;

      const assunto = form.elements.assunto.value;
      const body = [
        `Nome: ${name.value.trim()}`,
        `Email: ${email.value.trim()}`,
        `Telefone: ${form.elements.telefone.value.trim() || "—"}`,
        `Assunto: ${assunto}`,
        "",
        msg.value.trim(),
      ].join("\n");
      const to = form.dataset.to;
      window.location.href = `mailto:${to}?subject=${encodeURIComponent("Pedido via site — " + assunto)}&body=${encodeURIComponent(body)}`;
      status.style.color = "";
      status.textContent = "Obrigado! O seu programa de email foi aberto com a mensagem pronta a enviar.";
      form.reset();
    });
  }
})();
