/* BrandorIA® · bolha em movimento
   Sem biblioteca. A arte é a bolha original, separada em corpo e gotinha, desenhada num canvas WebGL.
   Regra da marca: a bolha é sempre redonda. Ela só flutua; nunca estica, achata, inclina ou gira.

   Unidades: 1 = raio da bolha. y cresce para baixo. Tempo em segundos. */

(() => {
  // Geometria medida em bolha.png (330 × 330)
  const TEX = 330;
  const C0 = [157.5, 172.5];
  const R0 = 139;
  const GOTA0 = [284, 41];
  const REST_GOTA = [(GOTA0[0] - C0[0]) / R0, (GOTA0[1] - C0[1]) / R0];
  const DIST_GOTA = Math.hypot(...REST_GOTA);

  const SUBIDA = 0.15;    // altura do gesto de flutuar
  const TEMPO = 2.2;      // duração desse gesto
  // a gotinha fica sempre FORA da bolha (a borda está em 1), mas nunca longe dela
  const GOTA_MIN = 1.29, GOTA_MAX = 1.5;

  const VS = `#version 300 es
  in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;

  const FS = `#version 300 es
  precision highp float;
  uniform vec2 uRes, uC, uCg, uTexC, uTexG;
  uniform float uR, uTexR, uAlpha;
  uniform sampler2D uCorpo, uGota;
  out vec4 o;
  void main(){
    vec2 f = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
    vec4 corpo = texture(uCorpo, uTexC + (f - uC) / uR * uTexR);
    vec2 g = (f - uCg) / uR;
    vec4 gota = texture(uGota, uTexG + g * uTexR);
    if (max(abs(g.x), abs(g.y)) > .3) gota = vec4(0.);
    o = (gota + corpo * (1. - gota.a)) * uAlpha;
  }`;

  const loadImg = (src) => new Promise((ok, no) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src;
  });

  class Bolha {
    /* opts: raio (px css), centro [x,y] em px css dentro do canvas,
       vida (se mexe sozinha), pausa [min, max] em segundos entre esses movimentos, altura de onde ela desce na entrada,
       irmas (outras Bolhas desenhadas no mesmo canvas, com centro e raio próprios) */
    constructor(canvas, opts) {
      this.cv = canvas;
      this.o = Object.assign({ vida: true, pausa: [7, 12] }, opts);
      this.alvoX = 0;      // posição de descanso na horizontal, em raios
      this.mostrar = true; // falso: não é desenhada (para irmãs)
      this.reset();
      this.visible = true;
      this.onframe = null;
    }

    reset() {
      Object.assign(this, {
        x: this.alvoX, vx: 0, y: 0, vy: 0, sobe: null,
        u: 1, vu: 0, // tamanho: só muda quando ela surge
        gx: this.alvoX + REST_GOTA[0], gy: REST_GOTA[1], vgx: 0, vgy: 0,
        t: 0, alpha: 1, nextIdle: 2.5,
      });
    }

    // ---------- movimentos ----------
    // surge no lugar x, crescendo de leve
    surgir(x) {
      this.alvoX = x; this.reset(); this.mostrar = true;
      this.alpha = 0; this.u = 0.9; this.x = x + 0.12; this.gx += 0.12;
    }

    // sobe devagar e volta, sem impacto
    subir(f = 1) { if (!this.sobe) this.sobe = { t: 0, h: SUBIDA * f }; }

    // a gotinha se afasta um pouco e volta, sempre por fora
    gotinha() {
      this.vgx += (REST_GOTA[0] / DIST_GOTA) * 2.2; this.vgy += (REST_GOTA[1] / DIST_GOTA) * 2.2;
    }

    entrar() {
      this.reset();
      this.y = -(this.o.altura || 0.3); this.alpha = 0;
      this.gy = this.y + REST_GOTA[1];
      this.nextIdle = 5;
    }

    // ---------- física ----------
    passo(dt) {
      this.t += dt;
      // mola com freio: chega ao alvo e para, sem balançar
      const mola = (k, v, alvo, hz, freio) => {
        const w = 6.283 * hz;
        this[v] += (w * w * (alvo - this[k]) - 2 * freio * w * this[v]) * dt; this[k] += this[v] * dt;
      };
      let alvoY = 0;
      if (this.sobe) {
        this.sobe.t += dt;
        const q = this.sobe.t / TEMPO;
        if (q >= 1) this.sobe = null;
        else alvoY = -this.sobe.h * Math.sin(Math.PI * q) ** 2;
      }
      mola("x", "vx", this.alvoX, 0.9, 1);
      mola("y", "vy", alvoY, 0.9, 1);
      mola("u", "vu", 1, 1.2, 1);

      const p = this.pose(), bob = this.o.vida ? Math.sin(this.t * 1.1) * 0.015 : 0;
      mola("gx", "vgx", p.cx + REST_GOTA[0] * p.u, 1.1, 0.9);
      mola("gy", "vgy", p.cy + (REST_GOTA[1] + bob) * p.u, 1.1, 0.9);
      const dx = this.gx - p.cx, dy = this.gy - p.cy, d = Math.hypot(dx, dy);
      const certo = Math.min(GOTA_MAX * p.u, Math.max(GOTA_MIN * p.u, d));
      if (d !== certo) { this.gx = p.cx + (dx / d) * certo; this.gy = p.cy + (dy / d) * certo; }

      this.alpha = Math.min(1, this.alpha + dt * 2.5);
    }

    pose() { return { cx: this.x, cy: this.y + (1 - this.u), u: this.u }; }

    vidaPropria(dt) {
      if (!this.o.vida || this.sobe) return;
      this.nextIdle -= dt;
      if (this.nextIdle > 0) return;
      if (Math.random() < 0.6) this.subir(0.8); else this.gotinha();
      const [min, max] = this.o.pausa;
      this.nextIdle = min + Math.random() * (max - min);
    }

    // ---------- desenho ----------
    async iniciar() {
      const gl = this.cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
      if (!gl) return false;
      this.gl = gl;
      const sh = (t, s) => {
        const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
        if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
        return x;
      };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, "a");
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.U = new Proxy({}, { get: (c, k) => (k in c ? c[k] : (c[k] = gl.getUniformLocation(pr, k))) });

      const imgs = await Promise.all([loadImg(this.o.corpo), loadImg(this.o.gota)]);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      imgs.forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });
      gl.uniform1i(this.U.uCorpo, 0); gl.uniform1i(this.U.uGota, 1);
      gl.uniform2f(this.U.uTexC, C0[0] / TEX, C0[1] / TEX);
      gl.uniform2f(this.U.uTexG, GOTA0[0] / TEX, GOTA0[1] / TEX);
      gl.uniform1f(this.U.uTexR, R0 / TEX);

      new IntersectionObserver((e) => {
        this.visible = e[e.length - 1].isIntersecting; if (this.visible && (this.o.vida || !this.calma())) this.ligar();
      }).observe(this.cv);
      document.addEventListener("visibilitychange", () => { if (this.o.vida || !this.calma()) this.ligar(); });
      this.desenhar();
      if (this.o.vida) this.ligar();
      return true;
    }

    ligar() {
      if (this.raf || !this.visible || document.hidden) return;
      this.last = performance.now();
      const loop = (now) => {
        this.raf = 0;
        if (!this.visible || document.hidden) return; // fora da tela, não gasta nada
        this.avancar(Math.min(0.033, (now - this.last) / 1000)); this.last = now;
        if (!this.o.vida && this.calma()) { // assentou: volta ao repouso exato e desliga
          [this, ...(this.o.irmas || [])].forEach((b) => b.reset());
          this.desenhar();
          if (this.o.aoDormir) this.o.aoDormir();
          return;
        }
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    }

    calma() {
      if (this.sobe || !(this.o.irmas || []).every((b) => b.calma())) return false;
      const pos = [this.x - this.alvoX, this.y, this.u - 1, this.gx - this.alvoX - REST_GOTA[0], this.gy - REST_GOTA[1]];
      const vel = [this.vx, this.vy, this.vu, this.vgx, this.vgy];
      return this.alpha === 1 && pos.every((v) => Math.abs(v) < 0.006) && vel.every((v) => Math.abs(v) < 0.05);
    }

    avancar(dt) {
      if (!this.parada) {
        this.vidaPropria(dt);
        const n = Math.max(1, Math.ceil(dt / 0.004));
        for (const b of [this, ...(this.o.irmas || [])]) for (let i = 0; i < n; i++) b.passo(dt / n);
      }
      this.desenhar();
    }

    desenhar() {
      const { gl, cv } = this;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w || !h) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const b of [this, ...(this.o.irmas || [])]) if (b.mostrar) b.pintar(this, w, h, dpr);
      if (this.onframe) this.onframe(this, this.pose());
    }

    pintar({ gl, U }, w, h, dpr) {
      const { raio, centro } = this.o, R = raio * dpr, cx = centro[0] * dpr, cy = centro[1] * dpr, p = this.pose();
      gl.uniform2f(U.uRes, w, h);
      gl.uniform1f(U.uR, R * p.u);
      gl.uniform2f(U.uC, cx + p.cx * R, cy + p.cy * R);
      gl.uniform2f(U.uCg, cx + this.gx * R, cy + this.gy * R);
      gl.uniform1f(U.uAlpha, this.alpha);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  window.Bolha = Bolha;
})();
