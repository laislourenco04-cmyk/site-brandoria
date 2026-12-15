// --- Cenas dos cards dos produtos ---
// Uma cena por card. No computador roda no card aberto; no celular, no que está na tela.
(() => {
  const menos = matchMedia("(prefers-reduced-motion: reduce)");
  const celular = matchMedia("(max-width: 720px)");

  // monta o canvas da bolha dentro da cena; medir() devolve raio e centro conforme o tamanho
  const comBolha = async (cena, medir, irma) => {
    const canvas = cena.querySelector("canvas");
    const base = { ...window.BOLHA_IMG, vida: false };
    const par = irma ? [new Bolha(canvas, { ...base })] : [];
    const b = new Bolha(canvas, { ...base, irmas: par });
    const ajustar = () => {
      Object.assign(b.o, medir(cena.clientWidth, cena.clientHeight));
      par.forEach((p) => Object.assign(p.o, { raio: b.o.raio, centro: b.o.centro }));
    };
    ajustar();
    par.forEach((p) => (p.mostrar = false));
    if (!(await b.iniciar())) return null;
    new ResizeObserver(() => { ajustar(); b.desenhar(); }).observe(cena);
    return [b, ...par];
  };

  // 01 · a bolha vai para o lado, surge outra igual e ela copia cada gesto
  const clone = async (cena) => {
    const bolhas = await comBolha(cena, (w, h) => ({ raio: Math.min(w * 0.135, h * 0.235), centro: [w / 2, h * 0.56] }), true);
    if (!bolhas) return null;
    const [a, b] = bolhas, LADO = 1.5, ATRASO = 170;
    const gestos = [(x) => x.subir(1.2), (x) => x.gotinha()];
    return {
      fim() { a.alvoX = -LADO; b.alvoX = LADO; b.mostrar = true; a.reset(); b.reset(); a.desenhar(); },
      inicio() { a.alvoX = 0; b.mostrar = false; a.reset(); b.reset(); a.desenhar(); },
      async roda(espera) {
        await espera(500); a.alvoX = -LADO; a.ligar();
        await espera(420); b.surgir(LADO); a.ligar();
        await espera(1500);
        for (let i = 0; ; i++) {
          const g = gestos[i % gestos.length];
          g(a); a.ligar();
          await espera(ATRASO); g(b); a.ligar();
          await espera(3600);
        }
      },
    };
  };

  // 02 · a bolha fica na frente da câmera e os vídeos vão passando, prontos
  const social = async (cena) => {
    const quadros = [...cena.querySelectorAll(".quadro")];
    const bolhas = await comBolha(cena, (w, h) => ({ raio: h * 0.165, centro: [w / 2, h * 0.53] }));
    if (!bolhas) return null;
    const [a] = bolhas;
    let n = 0;
    const lugar = () => quadros.forEach((q, i) => (q.dataset.lugar = ((((i - n) % 5) + 7) % 5) - 2));
    lugar();
    return {
      fim() { a.reset(); a.desenhar(); },
      inicio() { a.reset(); a.desenhar(); },
      async roda(espera) {
        for (;;) {
          await espera(3700);
          a.subir(1.2); a.ligar();
          await espera(350); n++; lugar();
        }
      },
    };
  };

  // 03 · chega uma mensagem, a LIA digita e responde
  const lia = async (cena) => {
    const entra = cena.querySelector(".balao--in"), sai = cena.querySelector(".balao--out");
    const bolhas = await comBolha(cena, (w, h) => ({ raio: Math.min(w * 0.125, h * 0.21), centro: [w * 0.76, h * 0.58] }));
    if (!bolhas) return null;
    const [a] = bolhas;
    return {
      fim() { entra.classList.add("on"); sai.classList.add("on"); sai.classList.remove("digitando"); a.reset(); a.desenhar(); },
      inicio() { entra.classList.remove("on"); sai.classList.remove("on"); a.reset(); a.desenhar(); },
      async roda(espera) {
        for (;;) {
          await espera(500); entra.classList.add("on");
          await espera(350); a.gotinha(); a.ligar(); // percebe a mensagem
          await espera(550); sai.classList.add("on", "digitando");
          await espera(1300); sai.classList.remove("digitando"); a.subir(1.2); a.ligar();
          await espera(3300); entra.classList.remove("on");
          await espera(160); sai.classList.remove("on");
          await espera(500);
        }
      },
    };
  };

  const CENAS = { clone, social, lia };

  const montar = async (card) => {
    const el = card.querySelector("[data-cena]");
    let cena = null;
    try { cena = await CENAS[el.dataset.cena](el); } catch { /* sem bolha, o card fica como era */ }
    if (!cena) { el.remove(); return; }

    let vez = 0, rodando = false, naTela = false;
    const atualizar = () => {
      const deve = naTela && (celular.matches || card.classList.contains("is-open"));
      if (menos.matches) { vez++; rodando = false; cena.fim(); return; }
      if (deve === rodando) return;
      rodando = deve;
      const minha = ++vez; // invalida a rodada anterior
      if (!deve) return;
      cena.inicio();
      const espera = (ms) => new Promise((ok) => setTimeout(() => { if (minha === vez) ok(); }, ms));
      cena.roda(espera);
    };
    new IntersectionObserver((e) => { naTela = e[e.length - 1].isIntersecting; atualizar(); }, { threshold: 0.35 }).observe(card);
    new MutationObserver(atualizar).observe(card, { attributes: true, attributeFilter: ["class"] });
    menos.addEventListener("change", atualizar);
    celular.addEventListener("change", atualizar);
  };

  if (window.Bolha && window.BOLHA_IMG) document.querySelectorAll(".deck__card").forEach(montar);
})();
