// --- Carrosséis ---
// data-carrossel="galeria": um slide por vez no centro, com pontinhos e pausar.
// data-carrossel="looping": fila que gira sem fim, para com o mouse em cima e tem setas.
// A rolagem é a do próprio navegador: funciona com dedo, trackpad e teclado.
(() => {
  const menos = matchMedia("(prefers-reduced-motion: reduce)");
  const icone = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICONES = {
    antes: icone("M14.5 6 8.5 12l6 6"), depois: icone("m9.5 6 6 6-6 6"),
    pausar: icone("M9 7v10M15 7v10"), tocar: icone("M9 6.8v10.4l8-5.2z"), repetir: icone("M18 12a6 6 0 1 1-2-4.5M18 4.5V8h-3.5"),
  };
  const botao = (classe, nome, conteudo = "") => {
    const b = document.createElement("button");
    b.type = "button"; b.className = classe; b.setAttribute("aria-label", nome); b.innerHTML = conteudo;
    return b;
  };

  const base = (el) => {
    const trilho = el.querySelector("[data-trilho]"), itens = [...trilho.children];
    const barra = document.createElement("div");
    barra.className = "carrossel__barra"; el.append(barra);
    const rolar = (left) => trilho.scrollTo({ left, behavior: menos.matches ? "auto" : "smooth" });
    // avisa uma vez por quadro enquanto rola
    const aoRolar = (fn) => {
      let q = 0;
      const pedir = () => { q ||= requestAnimationFrame(() => { q = 0; fn(); }); };
      trilho.addEventListener("scroll", pedir, { passive: true });
      new ResizeObserver(pedir).observe(trilho);
      fn();
    };
    return { trilho, itens, barra, rolar, aoRolar };
  };

  // Looping: os cards são repetidos até sobrar dos dois lados, e a fila volta uma
  // "volta" inteira sem ninguém notar. Quem anda sozinho é o `transform` (liso);
  // dedo, trackpad e setas usam a rolagem normal. Posição = rolagem + desvio.
  const looping = (el) => {
    const VELOCIDADE = 36; // px por segundo
    const janela = el.querySelector("[data-janela]"), trilho = el.querySelector("[data-trilho]");
    const itens = [...trilho.children], zoom = document.querySelector("[data-zoom-dialog]");
    const barra = document.createElement("div"); barra.className = "carrossel__barra";
    const antes = botao("seta", "Anteriores", ICONES.antes), depois = botao("seta", "Próximos", ICONES.depois);
    barra.append(antes, depois); el.append(barra);

    const repetir = () => itens.forEach((it) => {
      const c = it.cloneNode(true); c.setAttribute("aria-hidden", "true"); trilho.append(c);
    });
    repetir();
    let volta = 0, desvio = 0, ritmo = 0, alvo = null;
    const passo = () => itens[1].offsetLeft - itens[0].offsetLeft;
    const mover = (d) => { desvio = d; trilho.style.transform = `translate3d(${-d}px, 0, 0)`; };
    const lugar = () => janela.scrollLeft + desvio;
    // leva para a volta do meio, sem mudar nada do que se vê
    const ajeitar = (p = lugar()) => {
      const q = volta + ((p % volta) + volta) % volta;
      mover(q - Math.round(q)); janela.scrollLeft = Math.round(q); mover(q - janela.scrollLeft);
      return q - p;
    };
    const medir = () => {
      const fracao = volta ? lugar() / volta : 1;
      volta = trilho.children[itens.length].offsetLeft - itens[0].offsetLeft;
      while (volta && trilho.children.length < itens.length * (3 + Math.ceil(janela.clientWidth / volta))) repetir();
      if (volta) ajeitar(fracao * volta);
    };
    new ResizeObserver(medir).observe(janela);

    let mouse = false, dedo = false, visivel = false, livre = 0, antesT = 0, quadro = 0;
    const esperar = (ms) => { livre = performance.now() + ms; };
    const parado = (t) => mouse || dedo || t < livre || zoom.open || el.querySelector(":focus-visible");
    const girar = (t) => {
      quadro = visivel && !menos.matches ? requestAnimationFrame(girar) : 0;
      const dt = Math.min((t - antesT) / 1000, 0.05); antesT = t;
      const quer = parado(t) ? 0 : VELOCIDADE;
      if (quer && alvo !== null) { alvo = null; ajeitar(); }
      ritmo += (quer - ritmo) * Math.min(1, dt * 9); // freia e retoma macio
      if (!quer && ritmo < 0.5) { ritmo = 0; return; }
      let d = desvio + ritmo * dt;
      if (janela.scrollLeft + d >= volta * 2) d -= volta;
      mover(d);
    };
    const ligar = () => { if (!quadro && visivel && !menos.matches) { antesT = performance.now(); quadro = requestAnimationFrame(girar); } };
    new IntersectionObserver((e) => { visivel = e[e.length - 1].isIntersecting; ligar(); }).observe(janela);
    menos.addEventListener("change", ligar);

    // mouse em cima de um slide ou das setas: para. Saiu: continua
    [janela, antes, depois].forEach((x) => {
      x.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") mouse = true; });
      x.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") mouse = false; });
    });
    janela.addEventListener("touchstart", () => { dedo = true; ritmo = 0; alvo = null; ajeitar(); }, { passive: true });
    ["touchend", "touchcancel"].forEach((n) => janela.addEventListener(n, () => { dedo = false; esperar(1500); }));
    janela.addEventListener("scroll", () => { esperar(1200); }, { passive: true });
    ["wheel", "keydown"].forEach((n) => janela.addEventListener(n, () => { alvo = null; }, { passive: true }));

    const andar = (lado) => {
      ritmo = 0; esperar(1500);
      let de = alvo ?? lugar();
      const muda = ajeitar(); de += muda;
      const p = passo(), cabem = Math.max(1, Math.floor(janela.clientWidth / p) - 1);
      // encosta no começo do próximo card na direção da seta
      const inicio = lado > 0 ? Math.floor(de / p + 0.02) : Math.ceil(de / p - 0.02);
      alvo = (inicio + lado * cabem) * p;
      janela.scrollTo({ left: alvo - desvio, behavior: menos.matches ? "auto" : "smooth" });
    };
    antes.addEventListener("click", () => andar(-1));
    depois.addEventListener("click", () => andar(1));
    medir();
  };

  const galeria = (el) => {
    const { trilho, itens, barra, rolar, aoRolar } = base(el);
    const caixa = document.createElement("div"); caixa.className = "pontinhos";
    const pontos = itens.map((it) => {
      const nome = (it.querySelector(".deck__title") || it).textContent.trim();
      const b = botao("ponto", `Ver ${nome}`, "<i><b></b></i>"); caixa.append(b); return b;
    });
    const tocar = botao("tocar", "Pausar", ICONES.pausar);
    barra.append(caixa, tocar);

    let atual = -1, tocando = true;
    const meio = (i) => itens[i].offsetLeft + itens[i].offsetWidth / 2 - trilho.clientWidth / 2;
    const ir = (i) => rolar(meio(i));
    const estado = () => {
      const fim = !tocando && atual === itens.length - 1;
      el.classList.toggle("is-tocando", tocando);
      tocar.innerHTML = tocando ? ICONES.pausar : fim ? ICONES.repetir : ICONES.tocar;
      tocar.setAttribute("aria-label", tocando ? "Pausar" : fim ? "Ver de novo" : "Continuar");
    };
    const parar = () => { tocando = false; estado(); };

    aoRolar(() => {
      let perto = 0;
      itens.forEach((_, i) => { if (Math.abs(meio(i) - trilho.scrollLeft) < Math.abs(meio(perto) - trilho.scrollLeft)) perto = i; });
      if (perto === atual) return;
      atual = perto;
      itens.forEach((it, i) => it.classList.toggle("is-open", i === atual));
      pontos.forEach((p, i) => { p.classList.toggle("is-atual", i === atual); p.toggleAttribute("aria-current", i === atual); });
      estado();
    });

    // o relógio é o próprio pontinho: quando ele enche, passa para o próximo; no último, para
    caixa.addEventListener("animationend", () => { if (atual < itens.length - 1) ir(atual + 1); else parar(); });
    pontos.forEach((p, i) => p.addEventListener("click", () => { parar(); ir(i); }));
    tocar.addEventListener("click", () => {
      if (!tocando && atual === itens.length - 1) ir(0);
      tocando = !tocando; estado();
    });
    // quem mexe com o dedo, o trackpad ou o teclado assume o controle
    trilho.addEventListener("touchstart", parar, { passive: true });
    trilho.addEventListener("wheel", (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) parar(); }, { passive: true });
    itens.forEach((it, i) => {
      it.addEventListener("click", (e) => { if (i !== atual) { e.preventDefault(); parar(); ir(i); } }); // vizinho: traz para o centro
      it.addEventListener("focus", () => { if (it.matches(":focus-visible")) { parar(); ir(i); } });
    });
    new IntersectionObserver((e) => el.classList.toggle("is-na-tela", e[e.length - 1].isIntersecting), { threshold: 0.5 }).observe(trilho);
  };

  const TIPOS = { looping, galeria };
  document.querySelectorAll("[data-carrossel]").forEach((el) => TIPOS[el.dataset.carrossel](el));
})();
