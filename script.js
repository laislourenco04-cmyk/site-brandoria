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
const onScroll = () => {
  topbar.classList.toggle("is-scrolled", window.scrollY > 20);
  const pastHero = window.scrollY > hero.offsetHeight * 0.75;
  const nearEnd = window.innerHeight + window.scrollY > document.body.scrollHeight - 260;
  dock.classList.toggle("is-visible", pastHero && !nearEnd);
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// --- Entrada suave dos blocos ---
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) {
      e.target.classList.add("is-in");
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
document.querySelectorAll(".reveal, .chat").forEach((el) => io.observe(el));

// --- Deck dos três produtos (abre o card em foco) ---
const cards = document.querySelectorAll(".deck__card");
const openCard = (card) => cards.forEach((c) => c.classList.toggle("is-open", c === card));
cards.forEach((card) => {
  card.addEventListener("mouseenter", () => openCard(card));
  card.addEventListener("focus", () => openCard(card));
});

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

// --- Mural de resultados em loop contínuo ---
const track = document.querySelector(".marquee__track");
track.innerHTML += track.innerHTML;
track.querySelectorAll("img").forEach((img, i, all) => {
  if (i >= all.length / 2) img.setAttribute("aria-hidden", "true");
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
