// BrandorIA® · interações do site

// --- Links de WhatsApp (todos caem na LIA) ---
const WA_NUMBER = "5515988122478";
const WA_MESSAGES = {
  geral:  "Oi, LIA! Vim pelo site da BrandorIA.",
  clone:  "Oi, LIA! Vim pelo site e quero saber do Clone com IA.",
  social: "Oi, LIA! Vim pelo site e quero saber do Social Media BrandorIA.",
  lia:    "Oi, LIA! Vim pelo site e quero ver como você atende.",
};
document.querySelectorAll("[data-wa]").forEach((a) => {
  const msg = WA_MESSAGES[a.dataset.wa] || WA_MESSAGES.geral;
  a.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
});

// --- Topo com fundo ao rolar + barra fixa depois do hero ---
const topbar = document.querySelector(".topbar");
const dock = document.querySelector("[data-dock]");
const hero = document.querySelector(".hero");
const heroBtn = hero.querySelector(".hero__cta .btn");
const onScroll = () => {
  topbar.classList.toggle("is-scrolled", window.scrollY > 20);
  const pastHero = heroBtn.getBoundingClientRect().bottom < 60; // nunca dois botões iguais na tela
  const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 260;
  const comBarra = pastHero && !nearEnd;
  dock.classList.toggle("is-visible", comBarra);
  topbar.classList.toggle("com-barra", comBarra); // some o botão do topo: nunca os dois juntos
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// --- Bolha em movimento (motor em bolha.js, arte em bolha-img.js) ---
// Com "reduzir movimento", sem WebGL 2 ou em caso de erro, ficam as imagens normais.
const menosMovimento = matchMedia("(prefers-reduced-motion: reduce)");
const criarBolha = async (canvas, opts) => {
  if (!window.Bolha || !window.BOLHA_IMG) return null;
  const bolha = new Bolha(canvas, { ...window.BOLHA_IMG, ...opts });
  if (opts.entrada) bolha.entrar();
  try { return (await bolha.iniciar()) ? bolha : null; } catch { return null; }
};

// Logo: flutua de leve ao passar o mouse, tocar ou focar; depois volta a ser a arte original
(async () => {
  const logo = document.querySelector(".topbar__logo");
  const canvas = logo.querySelector("[data-bolha-logo]");
  const parar = () => logo.classList.remove("is-viva");
  // raio e centro medidos na arte do logo, para o logo com 34px de altura
  const bolha = await criarBolha(canvas, { raio: 13.13, centro: [24 + 16.4, 16 + 17.4], vida: false, aoDormir: parar });
  if (!bolha) return;
  let ok = true;
  canvas.addEventListener("webglcontextlost", () => { ok = false; parar(); });

  const brincar = () => {
    if (!ok || menosMovimento.matches || logo.classList.contains("is-viva")) return;
    logo.classList.add("is-viva");
    bolha.subir(1.4);
    bolha.ligar();
  };
  logo.addEventListener("pointerenter", brincar); // mouse e toque
  logo.addEventListener("focus", () => logo.matches(":focus-visible") && brincar());
})();

// Abertura: desce devagar e flutua sozinha. Não reage ao mouse nem ao toque (regra da marca)
(async () => {
  const orb = document.querySelector("[data-bolha-hero]");
  const canvas = orb.querySelector(".bolha__tela");
  const chao = orb.querySelector(".bolha__chao");
  if (menosMovimento.matches) return;

  const raio = () => orb.offsetWidth * 0.4212;
  const opts = { raio: raio(), centro: [0, 0], altura: 0.3, pausa: [7, 12], entrada: true };
  orb.classList.add("is-viva"); // o canvas precisa de tamanho antes do primeiro desenho
  const medir = (b) => { const r = raio(); b.o.raio = r; b.o.centro = [r * 3.5, r * 3.6]; };
  opts.centro = [opts.raio * 3.5, opts.raio * 3.6];
  const bolha = await criarBolha(canvas, opts);
  const desistir = () => orb.classList.remove("is-viva");
  if (!bolha) return desistir();
  canvas.addEventListener("webglcontextlost", desistir);
  menosMovimento.addEventListener("change", () => {
    bolha.parada = menosMovimento.matches;
    orb.classList.toggle("is-viva", !menosMovimento.matches);
  });
  new ResizeObserver(() => medir(bolha)).observe(orb);

  // a luz no chão enfraquece quando ela sobe: é o que dá peso à subida
  bolha.onframe = (b) => {
    const k = 1 / (1 + Math.max(0, -b.y) * 0.9);
    chao.style.transform = `translateX(${b.x * b.o.raio}px) scale(${0.55 + 0.45 * k}, ${0.7 + 0.3 * k})`;
    chao.style.opacity = (k * k * b.alpha).toFixed(3);
  };
})();

// --- Entrada suave dos blocos ---
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
const PRIMEIRA_TELA = ".hero__cena .reveal, .hero .pill";
document.querySelectorAll(".reveal, .chat").forEach((el) => {
  if (!el.matches(PRIMEIRA_TELA)) io.observe(el);
});
// a primeira tela não espera a rolagem
requestAnimationFrame(() => document.querySelectorAll(PRIMEIRA_TELA).forEach((el) => el.classList.add("is-in")));

// --- Comparação Grazi real x clone ---
const compare = document.querySelector("[data-compare]");
const videos = compare.querySelectorAll("video");
new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    videos.forEach((v) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()));
  });
}, { threshold: 0.3 }).observe(compare);

compare.querySelectorAll(".phone__sound").forEach((btn) => {
  btn.addEventListener("click", () => {
    const video = btn.parentElement.querySelector("video");
    const turnOn = video.muted;
    // só um vídeo com som por vez
    compare.querySelectorAll(".phone").forEach((p) => {
      p.querySelector("video").muted = true;
      p.querySelector(".phone__sound").classList.remove("is-on");
      p.querySelector(".phone__sound").textContent = "Ouvir";
    });
    if (turnOn) {
      video.muted = false;
      video.play().catch(() => {});
      btn.classList.add("is-on");
      btn.textContent = "Som ligado";
    }
  });
});

const revealBtn = document.querySelector("[data-reveal]");
revealBtn.addEventListener("click", () => {
  const on = compare.classList.toggle("is-revealed");
  revealBtn.textContent = on ? "Esconder" : "Revelar";
});

// --- Zoom dos prints ---
const dialog = document.querySelector("[data-zoom-dialog]");
const dialogImg = dialog.querySelector("img");
document.addEventListener("click", (e) => {
  const img = e.target.closest("[data-zoom]");
  if (img) {
    dialogImg.src = img.currentSrc || img.src;
    dialogImg.alt = img.alt;
    dialog.showModal();
  } else if (e.target === dialog || e.target.closest(".zoom__close")) {
    dialog.close();
  }
});
