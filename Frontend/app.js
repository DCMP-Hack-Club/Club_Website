(() => {
    'use strict';

    const doc = document;
    const root = doc.documentElement;
    const $ = (s,c = doc) => c.querySelector(s);
    const $$ = (s,c = doc) => Array.from(c.querySelector(s));
    const clamp = (v, a = 0, b=1) => Math.min(b, Math.max(a, v));
    const lerp = (a,b,t) => a + (b - a) * t;
    const mod=(n,m) => ((n % m) + m) % m;
    const easeOutCubic = t => 1 - Math.pow(1-t,3);
    const easeOutExpo= t => (t >1 ? 1:1 - Math.pow(2,-10 *t));
    const pad2 = n => String(n).padStart(2, '0');

    const mqReduced = window.matchMedia('(prefers-reduced-mption: reduce)');
    const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const mqDesktop = window.matchMedia('(min-width: 961px)');
    const reduced = mqReduced.matches;
    if(reduced) root.classList.add('reduced');

    const state= {
        vw: window.innerWidth,
        vh: window.innerHeight,
        scrollY:window.scrollY,
        prevScrollY: window.scrollY,
        lastSpyY: -1,
        smoothVel:0,
        intro: reduced ? 1:0,
        time: 0,
    };
    let introStart = performance.now();
    let introActive = false;


    function splitWords(el) {
        let idx= 0;
        const walk = node => {
            Array.from(node.childNodes).forEach(n => {
                if (n.nodeType === 3) {
                    const text = n.textContent;
                    if (!text.trim()) return;
                    const frag = doc.createDocumentFragment();
                    text.split(/ \s + /).forEach(word => {
                        if(!word) return;
                        const w =doc.createElement('span');
                        w.className = 'w';
                        w.style.setProperty('--i', idx++);
                        const wi = doc.createElement('span');
                        wi.className = 'wi';
                        wi.textContent = word;
                        w.appendChild(wi);
                        frag.appendChild(w);
                    });
                    node.replaceChild(frag,n);
                } else if (n.nodeType === 1 && n.tagName !== 'BR') {
                    walk(n);
                } 
            });
        };
        walk(el);
    }
    $$('.split, .hero-title').forEach(splitWords);

    const revealIO = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if(en.isIntersecting) {
                en.target.classList.add('in');
                revealIO.unobserve(en.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px'});
    $$('[data-reveal], .split').forEach(el => revealIO.IO.observe(el));

    const countIO = new IntersectionObserver(entries => {
        entries.forEach(en => {
            if(!en.isIntersecting) return;
            const el = en.target;
            countIO.unobserve(el);
            const target = parseFloat(el.dataset.count) || 0;
            const t0 = performance.now();
            const dur = 1800;
            const tick = now => {
                const p = clamp((now - t0)/dur);
                el.textContent = String(Math.round(target * easeOutExpo(p)));
                if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        });
    }, { threshold: 0.6 });
    $$('.count').forEach(el => {
        if (reduced) { el.textContent = el.dataset.count; return; }
        countIO.observe(el);
    });

    const loader = $('#loader');
    const loaderNum = $('#loader-num');
    const loaderFill = $('#loader-fill');

    function finishLoader(instant) {
        if(instant) {
            loader.style.display = 'none';
            root.classList.remove('is-loading');
            state.intro = 1;
            return;
        }
        loaderNum.textContent = '100';
        loaderFill.style.transform = 'scaleX(1)';
        setTimeout(() => {
            root.classList.remove('is-loading');
            loader.classList.add('done');
            introStart = performance.now();
            introActive = true;
            setTimeout(() => { loader.style.display = 'none'; }, 1300);
        }, 150);
    }

    function startLoader() {
        if(reduced) { finishLoader(true); return; }
        root.classList.add('is-loading');
        const dur = 1500;
        const t0 = performance.now();
        const tick = now => {
            const p = clamp((now - t0)/dur);
            const e = 1 - Math.pow(1 - p, 2.4);
            loaderNum.textContent = pad2(Math.round(e * 100));
            loaderFill.style.transform = `scaleX(${e.toFixed(4)})`;
            if (p < 1) requestAnimationFrame(tick);
            else finishLoader(false);
        };
        requestAnimationFrame(tick);
    }

    const header = $('#site-header');
    const progressFill = $('#progress-fill');
    const menuBtn = $('#menu-btn');
    const mobileMenu = $('#mobile-menu');
    const navLinks = $$('.nav a');
    const spySections = ['about', 'do', 'journey', 'projects', 'faq'].map(id => doc.getElementById(id));
    let menuOpen = false;

    function setMenu(open) {
        menuOpen = open;
        menuBtn.setAttribute('aria-expanded', String(open));
        mobileMenu.classList.toggle('open', open);
        mobileMenu.setAttribute('aria-hidden', String(!open));
        root.classList.toggle('menu-open', open);
        header.classList.remove('is-hidden');
    }
    menuBtn.addEventListener('click', () => setMenu(!menuOpen));
    $$('#mobile-menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    doc.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) setMenu(false); });
    window.addEventListener('resize', () => { if (window.innerWidth > 1060 && menuOpen) setMenu(false); });

    function updateHeader(y) {
        const dy = y - state.prevScrollY;
        header.classList.toggle('is-scrolled', y > 36);
        const pastHero = y > hero.offsetHeight - 240;
        if (!menuOpen) {
            if (pastHero && dy > 3) header.classList.add('is-hidden');
            else if (dy < -3 || y < 220 || !pastHero) header.classList.remove('is-hidden');
        } else {
            header.classList.remove('is-hidden');
        }
        if (y !== state.lastSpyY) {
            state.lastSpyY = y;
            const max = doc.documentElement.scrollHeight - state.vh;
            progressFill.style.transform = `scaleX(${max > 0 ? clamp(y / max).toFixed(4) : 0})`;
            let active = '';
            const line = state.vh * 0.42;
            for (const sec of spySections) {
                const r = sec.getBoundingClientRect();
                if (r.top <= line && r.bottom >= line) { active = sec.id; break; }
            }
            navLinks.forEach(a => a.classList.toggle('active', a.dataset.nav === active));
        }
    }

    const tickerBand = $('#ticker-band');
    const tickerBase = $('.ticker-set', tickerBand);
    const tickerTrack = doc.createElement('div');
    tickerTrack.className = 'ticker-track';
    for (let i = 0; i < 4; i++) tickerTrack.appendChild(tickerBase.cloneNode(true));
    tickerBand.appendChild(tickerTrack);
    tickerBand.removeChild(tickerBase);
    let tickerW = 0;
    let tickerX = 0;
    let prevTickerScroll = 0;
    function measureTicker() {
        const first = tickerTrack.firstElementChild;
        tickerW = first ? first.getBoundingClientRect().width : 0;
    }
    function updateTicker(dt) {
        if (!tickerW) return;
        const y = state.scrollY;
        tickerX += dt * 46 + (y - prevTickerScroll) * 0.55;
        prevTickerScroll = y;
        tickerTrack.style.transform = `translate3d(${(-mod(tickerX, tickerW)).toFixed(2)}px,0,0)`;
    }

  /* ── 5. Hero scroll story (chapters + WebGL) ────────────────────────── */
    const hero = $('#hero');
    const heroPin = $('#hero-pin');
    const heroChapters = $$('.hero-ch');
    const heroNum = $('#hero-num');
    const heroDots = $$('#hero-dots i');
    const heroProgress = $('#hero-progress');
    let heroP = 0;
    let heroOn = true;
    let heroIdx = 0;

    new IntersectionObserver(entries => { heroOn = entries[0].isIntersecting; }, { rootMargin: '80px' }).observe(hero);

    function updateHero() {
        const rect = hero.getBoundingClientRect();
        const total = rect.height - state.vh;
        const p = total > 0 ? clamp(-rect.top / total) : 0;
        heroP = p;
        const N = heroChapters.length;
        const seg = 1 / N;
        for (let i = 0; i < N; i++) {
            const ch = heroChapters[i];
            const local = clamp((p - i * seg) / seg);
            const isLast = i === N - 1;
            let pLocal, out;
            if (i === 0) {
                pLocal = 0.62 * state.intro + 0.38 * local;
                out = clamp((local - 0.86) / 0.14);
            } else {
                pLocal = local;
                out = isLast ? 0 : clamp((local - 0.84) / 0.16);
            }
            const live = i === 0 ? p < seg : (p >= i * seg && p < (i + 1) * seg);
            if (ch._live !== live) { ch._live = live; ch.classList.toggle('is-live', live); }
            ch.style.setProperty('--p', pLocal.toFixed(4));
            ch.style.setProperty('--out', out.toFixed(4));
        }
        const idx = Math.min(N - 1, Math.floor(p * N * 0.9999));
        if (idx !== heroIdx) {
            heroIdx = idx;
            heroNum.textContent = pad2(idx + 1);
            heroDots.forEach((d, i) => d.classList.toggle('on', i === idx));
        }
        heroProgress.style.transform = `scaleY(${p.toFixed(4)})`;
        heroPin.style.setProperty('--cue', clamp(1 - p * 16).toFixed(3));
    }

    const mouseT = { x: 0, y: 0 };
    const mouseS = { x: 0, y: 0 };
    window.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = heroPin.getBoundingClientRect();
        mouseT.x = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1);
        mouseT.y = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
    }, { passive: true });

  /* ── WebGL: flowing ink background + waving Hack Club flag ──────────── */
    const bgCanvas = $('#hero-bg');
    const flagCanvas = $('#hero-flag');
    const FLAG_ASPECT = 526 / 184;
    let glOK = false;
    let glBg = null, glFlag = null, progBg = null, progFlag = null;
    let locBg = null, locFlag = null;
    let flagTex = null, flagTexReady = false;
    let flagBuf = null, flagIdxBuf = null, flagIdxCount = 0;
    const FOV = 35 * Math.PI / 180;
    const CAM_DIST = 2.4;
    const flagState = { x: 0.5, y: 0.1, s: 0.42, aspect: 1.6, halfW: 1.2, halfH: 0.75, rotY: 0, rotX: 0, rotZ: 0, amp: 0.14, phase: 0 };

    const BG_VS = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
  `;
    const BG_FS = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uP;
uniform vec2 uMouse;
uniform vec3 uTintA;
uniform vec3 uTintB;
uniform vec2 uFlag;
uniform float uSide;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0; float a = 0.5;
  mat2 m = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = m * p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime * 0.05;
  vec2 q = vec2(fbm(p * 1.5 + vec2(0.0, t) + uMouse * 0.12), fbm(p * 1.5 + vec2(4.7, -t * 0.8) + uP * 0.6));
  vec2 r = vec2(fbm(p * 2.0 + 2.0 * q + vec2(1.9, 8.3) + t * 0.7), fbm(p * 2.0 + 2.0 * q + vec2(7.1, 2.4) - t * 0.6));
  float f = fbm(p * 1.7 + 2.1 * r + vec2(uP * 1.6, 0.9));
  vec3 col = vec3(0.047, 0.036, 0.040);
  float cloudA = smoothstep(0.32, 0.9, f);
  float cloudB = smoothstep(0.35, 0.92, (r.x + q.y) * 0.56);
  col += uTintA * cloudA * 0.30;
  col += uTintB * cloudB * 0.16;
  col += vec3(0.06, 0.04, 0.035) * smoothstep(0.2, 1.0, q.x);
  float side = smoothstep(0.95, 0.15, uv.x);
  col *= mix(uSide, 1.0, side);
  vec2 fp = (uv - uFlag) * vec2(asp, 1.0);
  float glow = exp(-dot(fp, fp) / 0.11);
  col += uTintA * glow * 0.22;
  float vig = smoothstep(1.45, 0.35, length(p * vec2(0.85, 1.0)));
  col *= mix(0.35, 1.0, vig);
  col += (hash(gl_FragCoord.xy + vec2(uTime * 13.0, uTime * 7.0)) - 0.5) * 0.045;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
  `;
    const FLAG_VS = `
  attribute vec3 aPos;
  attribute vec2 aUv;
  uniform mat4 uProj;
  uniform mat4 uModel;
  uniform float uTime;
  uniform float uAmp;
  uniform float uPhase;
  varying vec2 vUv;
  varying float vShade;
  void main(){
    vUv = aUv;
    float u = aPos.x + 0.5;
    float v = aPos.y;
    float pin = smoothstep(0.0, 0.8, u);
    float env = 0.12 + 0.88 * pin;
    float ph = uTime * 1.9 + uPhase;
    float a1 = u * 6.2 - ph * 1.5 + v * 1.7;
    float a2 = u * 11.0 - ph * 2.4 + v * 3.4 + 1.7;
    float z = (sin(a1) * 0.7 + sin(a2) * 0.3) * uAmp * env;
    float dz = (cos(a1) * 6.2 * 0.7 + cos(a2) * 11.0 * 0.3) * uAmp * env;
    vec3 p = vec3(aPos.x, aPos.y + sin(u * 4.4 - ph * 1.15) * 0.03 * uAmp * pin, z);
    vShade = dz;
    gl_Position = uProj * uModel * vec4(p, 1.0);
  }
    `;
    const FLAG_FS = `
  precision mediump float;
  uniform sampler2D uTex;
  varying vec2 vUv;
  varying float vShade;
  void main(){
    vec4 c = texture2D(uTex, vUv);
    float s = clamp(vShade * 0.5, -0.42, 0.42);
    vec3 col = c.rgb * (1.0 + s);
    col += vec3(1.0, 0.82, 0.7) * max(s, 0.0) * 0.25 * c.a;
    gl_FragColor = vec4(col, c.a);
  }
    `;

    function compileProgram(gl, vsSrc, fsSrc) {
      const make = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader error');
        return sh;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, make(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, make(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link error');
      return prog;
    }

    const M4 = {
      ident: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
      mul(a, b) {
        const o = new Float32Array(16);
        for (let c = 0; c < 4; c++) {
          for (let r = 0; r < 4; r++) {
            o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
          }
        }
        return o;
      },
      perspective(fovy, aspect, near, far) {
        const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
        return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
      },
      translate(x, y, z) { const m = M4.ident(); m[12] = x; m[13] = y; m[14] = z; return m; },
      scale(x, y, z) { const m = M4.ident(); m[0] = x; m[5] = y; m[10] = z; return m; },
      rotX(a) { const c = Math.cos(a), s = Math.sin(a); const m = M4.ident(); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; },
      rotY(a) { const c = Math.cos(a), s = Math.sin(a); const m = M4.ident(); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; },
      rotZ(a) { const c = Math.cos(a), s = Math.sin(a); const m = M4.ident(); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; },
    };

    function initGL() {
      if (!window.WebGLRenderingContext) return false;
      const optsBg = { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false };
      const optsFlag = { antialias: true, alpha: true, premultipliedAlpha: false, depth: false, stencil: false };
      glBg = bgCanvas.getContext('webgl', optsBg) || bgCanvas.getContext('experimental-webgl', optsBg);
      glFlag = flagCanvas.getContext('webgl', optsFlag) || flagCanvas.getContext('experimental-webgl', optsFlag);
      if (!glBg || !glFlag) return false;

      /* background */
      progBg = compileProgram(glBg, BG_VS, BG_FS);
      const bgBuf = glBg.createBuffer();
      glBg.bindBuffer(glBg.ARRAY_BUFFER, bgBuf);
      glBg.bufferData(glBg.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), glBg.STATIC_DRAW);
      locBg = {
        aPos: glBg.getAttribLocation(progBg, 'aPos'),
        uRes: glBg.getUniformLocation(progBg, 'uRes'),
        uTime: glBg.getUniformLocation(progBg, 'uTime'),
        uP: glBg.getUniformLocation(progBg, 'uP'),
        uMouse: glBg.getUniformLocation(progBg, 'uMouse'),
        uTintA: glBg.getUniformLocation(progBg, 'uTintA'),
        uTintB: glBg.getUniformLocation(progBg, 'uTintB'),
        uFlag: glBg.getUniformLocation(progBg, 'uFlag'),
        uSide: glBg.getUniformLocation(progBg, 'uSide'),
      };

      /* flag */
      progFlag = compileProgram(glFlag, FLAG_VS, FLAG_FS);
      const SEGX = 48, SEGY = 18;
      const verts = [], uvs = [], idx = [];
      for (let y = 0; y <= SEGY; y++) {
        for (let x = 0; x <= SEGX; x++) {
          const u = x / SEGX, v = y / SEGY;
          verts.push(u - 0.5, v - 0.5, 0);
          uvs.push(u, v);
        }
      }
      for (let y = 0; y < SEGY; y++) {
        for (let x = 0; x < SEGX; x++) {
          const a = y * (SEGX + 1) + x, b = a + 1, c = a + SEGX + 1, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      flagIdxCount = idx.length;
      flagBuf = glFlag.createBuffer();
      glFlag.bindBuffer(glFlag.ARRAY_BUFFER, flagBuf);
      glFlag.bufferData(glFlag.ARRAY_BUFFER, new Float32Array(verts), glFlag.STATIC_DRAW);
      const uvBuf = glFlag.createBuffer();
      glFlag.bindBuffer(glFlag.ARRAY_BUFFER, uvBuf);
      glFlag.bufferData(glFlag.ARRAY_BUFFER, new Float32Array(uvs), glFlag.STATIC_DRAW);
      flagIdxBuf = glFlag.createBuffer();
      glFlag.bindBuffer(glFlag.ELEMENT_ARRAY_BUFFER, flagIdxBuf);
      glFlag.bufferData(glFlag.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), glFlag.STATIC_DRAW);
      flagBuf._uv = uvBuf;

      locFlag = {
        aPos: glFlag.getAttribLocation(progFlag, 'aPos'),
        aUv: glFlag.getAttribLocation(progFlag, 'aUv'),
        uProj: glFlag.getUniformLocation(progFlag, 'uProj'),
        uModel: glFlag.getUniformLocation(progFlag, 'uModel'),
        uTime: glFlag.getUniformLocation(progFlag, 'uTime'),
        uAmp: glFlag.getUniformLocation(progFlag, 'uAmp'),
        uPhase: glFlag.getUniformLocation(progFlag, 'uPhase'),
        uTex: glFlag.getUniformLocation(progFlag, 'uTex'),
      };

      glFlag.disable(glFlag.DEPTH_TEST);
      glFlag.enable(glFlag.BLEND);
      glFlag.blendFunc(glFlag.SRC_ALPHA, glFlag.ONE_MINUS_SRC_ALPHA);
      glFlag.clearColor(0, 0, 0, 0);

      /* flag texture from embedded SVG */
      flagTex = glFlag.createTexture();
      glFlag.bindTexture(glFlag.TEXTURE_2D, flagTex);
      glFlag.texImage2D(glFlag.TEXTURE_2D, 0, glFlag.RGBA, 1, 1, 0, glFlag.RGBA, glFlag.UNSIGNED_BYTE, new Uint8Array([236, 55, 80, 255]));
      glFlag.texParameteri(glFlag.TEXTURE_2D, glFlag.TEXTURE_MIN_FILTER, glFlag.LINEAR);
      glFlag.texParameteri(glFlag.TEXTURE_2D, glFlag.TEXTURE_MAG_FILTER, glFlag.LINEAR);
      glFlag.texParameteri(glFlag.TEXTURE_2D, glFlag.TEXTURE_WRAP_S, glFlag.CLAMP_TO_EDGE);
      glFlag.texParameteri(glFlag.TEXTURE_2D, glFlag.TEXTURE_WRAP_T, glFlag.CLAMP_TO_EDGE);
      const dataUrl = window.__HC_FLAG_SVG__;
      if (dataUrl) {
        const img = new Image();
        img.onload = () => {
          try {
            const tc = doc.createElement('canvas');
            tc.width = 1024; tc.height = Math.round(1024 / FLAG_ASPECT);
            const tctx = tc.getContext('2d');
            tctx.drawImage(img, 0, 0, tc.width, tc.height);
            glFlag.bindTexture(glFlag.TEXTURE_2D, flagTex);
            glFlag.pixelStorei(glFlag.UNPACK_FLIP_Y_WEBGL, true);
            glFlag.pixelStorei(glFlag.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            glFlag.texImage2D(glFlag.TEXTURE_2D, 0, glFlag.RGBA, glFlag.RGBA, glFlag.UNSIGNED_BYTE, tc);
            flagTexReady = true;
          } catch (err) { /* keep solid fallback texture */ }
        };
        img.src = dataUrl;
      }
      return true;
    }

    function resizeGL() {
      if (!glOK) return;
      const cssW = heroPin.clientWidth || state.vw;
      const cssH = heroPin.clientHeight || state.vh;
      const bgW = Math.round(clamp(cssW * 0.4, 240, 880));
      const bgH = Math.max(2, Math.round(bgW * cssH / cssW));
      if (bgCanvas.width !== bgW || bgCanvas.height !== bgH) { bgCanvas.width = bgW; bgCanvas.height = bgH; }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const fw = Math.round(cssW * dpr), fh = Math.round(cssH * dpr);
      if (flagCanvas.width !== fw || flagCanvas.height !== fh) { flagCanvas.width = fw; flagCanvas.height = fh; }

      const aspect = cssW / cssH;
      const halfH = Math.tan(FOV / 2) * CAM_DIST;
      const halfW = halfH * aspect;
      flagState.aspect = aspect;
      flagState.halfW = halfW;
      flagState.halfH = halfH;
      /* Flag spans ~W_frac of the viewport width: world width = FLAG_ASPECT * s, viewport width = 2 * halfW.
         s = W_frac * halfH * aspect / (FLAG_ASPECT / 2). Keeps the wave + parallax inside the frame at any size. */
      if (aspect < 0.75) {            /* phones, portrait — ~72% of width, centred high */
        flagState.s = 0.175; flagState.x = 0; flagState.y = halfH * 0.5;
      } else if (aspect < 1.1) {      /* tablets portrait — ~66% of width, centred */
        flagState.s = 0.35 * aspect; flagState.x = 0; flagState.y = halfH * 0.44;
      } else if (aspect < 1.5) {      /* small laptops — ~54% of width, right of the copy */
        flagState.s = 0.285 * aspect; flagState.x = halfW * 0.4; flagState.y = halfH * 0.17;
      } else {                        /* desktops — ~47% of width, right side with a safe margin */
        flagState.s = Math.min(0.52, 0.25 * aspect); flagState.x = halfW * 0.47; flagState.y = halfH * 0.17;
      }
    }

    const PALETTES = [
      [[0.93, 0.22, 0.31], [0.86, 0.62, 0.24]],
      [[0.90, 0.62, 0.22], [0.93, 0.22, 0.31]],
      [[0.08, 0.62, 0.38], [0.93, 0.22, 0.31]],
      [[0.93, 0.22, 0.31], [0.08, 0.62, 0.38]],
    ];
    function paletteAt(p) {
      const f = clamp(p, 0, 0.9999) * 3;
      const i = Math.floor(f);
      let t = f - i;
      t = t * t * (3 - 2 * t);
      const a = PALETTES[i], b = PALETTES[Math.min(i + 1, 3)];
      return {
        a: [lerp(a[0][0], b[0][0], t), lerp(a[0][1], b[0][1], t), lerp(a[0][2], b[0][2], t)],
        b: [lerp(a[1][0], b[1][0], t), lerp(a[1][1], b[1][1], t), lerp(a[1][2], b[1][2], t)],
      };
    }

    function renderGL(now, dt) {
      if (!glOK) return;
      const t = state.time;
      mouseS.x = lerp(mouseS.x, mouseT.x, 1 - Math.pow(0.001, dt));
      mouseS.y = lerp(mouseS.y, mouseT.y, 1 - Math.pow(0.001, dt));

      /* background */
      const pal = paletteAt(heroP);
      glBg.viewport(0, 0, bgCanvas.width, bgCanvas.height);
      glBg.useProgram(progBg);
      glBg.enableVertexAttribArray(locBg.aPos);
      glBg.vertexAttribPointer(locBg.aPos, 2, glBg.FLOAT, false, 0, 0);
      glBg.uniform2f(locBg.uRes, bgCanvas.width, bgCanvas.height);
      glBg.uniform1f(locBg.uTime, t);
      glBg.uniform1f(locBg.uP, heroP);
      glBg.uniform2f(locBg.uMouse, mouseS.x, -mouseS.y);
      glBg.uniform3fv(locBg.uTintA, pal.a);
      glBg.uniform3fv(locBg.uTintB, pal.b);
      const fx = flagState.x + mouseS.x * 0.035;
      const fy = flagState.y - mouseS.y * 0.025 + Math.sin(t * 0.55) * 0.012;
      glBg.uniform2f(locBg.uFlag, fx / (2 * flagState.halfW) + 0.5, fy / (2 * flagState.halfH) + 0.5);
      glBg.uniform1f(locBg.uSide, flagState.aspect < 1.05 ? 0.86 : 0.4);
      glBg.drawArrays(glBg.TRIANGLES, 0, 3);

      /* flag */
      glFlag.viewport(0, 0, flagCanvas.width, flagCanvas.height);
      glFlag.clear(glFlag.COLOR_BUFFER_BIT);
      glFlag.useProgram(progFlag);
      glFlag.bindBuffer(glFlag.ARRAY_BUFFER, flagBuf);
      glFlag.enableVertexAttribArray(locFlag.aPos);
      glFlag.vertexAttribPointer(locFlag.aPos, 3, glFlag.FLOAT, false, 0, 0);
      glFlag.bindBuffer(glFlag.ARRAY_BUFFER, flagBuf._uv);
      glFlag.enableVertexAttribArray(locFlag.aUv);
      glFlag.vertexAttribPointer(locFlag.aUv, 2, glFlag.FLOAT, false, 0, 0);
      glFlag.bindBuffer(glFlag.ELEMENT_ARRAY_BUFFER, flagIdxBuf);
      glFlag.activeTexture(glFlag.TEXTURE0);
      glFlag.bindTexture(glFlag.TEXTURE_2D, flagTex);
      glFlag.uniform1i(locFlag.uTex, 0);

      const proj = M4.perspective(FOV, flagState.aspect, 0.1, 10);
      const ry = mouseS.x * 0.34 + Math.sin(heroP * Math.PI * 2) * 0.12 - 0.1;
      const rx = -mouseS.y * 0.2 + Math.sin(t * 0.4) * 0.035;
      const rz = Math.sin(t * 0.35) * 0.028 - 0.035;
      const s = flagState.s * (1 + 0.022 * Math.sin(heroP * Math.PI * 4));
      let model = M4.translate(flagState.x + mouseS.x * 0.035 + Math.sin(t * 0.3) * 0.012, fy, -CAM_DIST);
      model = M4.mul(model, M4.rotZ(rz));
      model = M4.mul(model, M4.rotY(ry));
      model = M4.mul(model, M4.rotX(rx));
      model = M4.mul(model, M4.scale(FLAG_ASPECT * s, s, s));

      const amp = 0.14 + Math.min(0.075, Math.abs(state.smoothVel) * 0.00009) + Math.sin(t * 0.5) * 0.014;
      glFlag.uniformMatrix4fv(locFlag.uProj, false, proj);
      glFlag.uniformMatrix4fv(locFlag.uModel, false, model);
      glFlag.uniform1f(locFlag.uTime, t);
      glFlag.uniform1f(locFlag.uAmp, amp);
      glFlag.uniform1f(locFlag.uPhase, heroP * 9.0);
      glFlag.drawElements(glFlag.TRIANGLES, flagIdxCount, glFlag.UNSIGNED_SHORT, 0);
    }

    /* ── 6. What we do — pinned horizontal scroll ───────────────────────── */
    const doSection = $('#do');
    const doTrack = $('#do-track');
    const doNum = $('#do-num');
    const doFill = $('#do-fill');
    const doState = { travel: 0, pinned: false };
    let doLastIdx = 0;

    function layoutDo() {
      if (!mqDesktop.matches) {
        doState.pinned = false;
        doState.travel = 0;
        doSection.style.height = '';
        doTrack.style.transform = '';
        return;
      }
      doState.pinned = true;
      doTrack.style.transform = 'translate3d(0,0,0)';
      const travel = Math.max(0, doTrack.scrollWidth - state.vw);
      doState.travel = travel;
      doSection.style.height = `${Math.round(travel + state.vh)}px`;
    }

    function updateDo() {
      if (!doState.pinned) return;
      const rect = doSection.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > state.vh) return;
      const total = doSection.offsetHeight - state.vh;
      const p = total > 0 ? clamp(-rect.top / total) : 0;
      doTrack.style.transform = `translate3d(${(-p * doState.travel).toFixed(1)}px,0,0)`;
      doFill.style.transform = `scaleX(${p.toFixed(4)})`;
      const idx = clamp(Math.floor(p * 6.0001) + 1, 1, 6);
      if (idx !== doLastIdx) { doLastIdx = idx; doNum.textContent = pad2(idx); }
    }

    /* ── 7. Journey — sticky stack depth effect ─────────────────────────── */
    const steps = $$('.step');
    const stackEl = $('#stack');
    let stepTops = [];

    function layoutSteps() {
      stepTops = steps.map(el => parseFloat(getComputedStyle(el).top) || 80);
    }

    function updateStack() {
      if (!steps.length) return;
      const sr = stackEl.getBoundingClientRect();
      if (sr.bottom < -120 || sr.top > state.vh + 120) return;
      for (let i = 0; i < steps.length - 1; i++) {
        const cur = steps[i], next = steps[i + 1];
        const cr = cur.getBoundingClientRect(), nr = next.getBoundingClientRect();
        const stuck = cr.top <= stepTops[i] + 2;
        const full = state.vh - stepTops[i + 1];
        const k = full > 0 ? clamp((state.vh - nr.top) / full) : 0;
        const e = stuck ? k : 0;
        cur.style.transform = e > 0.001 ? `translate3d(0,${(e * -8).toFixed(2)}px,0) scale(${(1 - 0.055 * e).toFixed(4)})` : '';
        cur.style.filter = e > 0.01 ? `brightness(${(1 - 0.16 * e).toFixed(3)})` : '';
      }
    }

    /* ── 8. Manifesto — scroll-lit words ────────────────────────────────── */
    const manifesto = $('#why');
    const mText = $('#manifesto-text');
    const mSign = $('#manifesto-sign');
    const mWords = [];
    (function wrapManifesto() {
      const walk = node => {
        Array.from(node.childNodes).forEach(n => {
          if (n.nodeType === 3) {
            const frag = doc.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(tok => {
              if (!tok) return;
              if (/^\s+$/.test(tok)) { frag.appendChild(doc.createTextNode(tok)); return; }
              const sp = doc.createElement('span');
              sp.className = 'mw';
              sp.textContent = tok;
              frag.appendChild(sp);
              mWords.push(sp);
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1) {
            walk(n);
          }
        });
      };
      walk(mText);
  })();
    const mLast = new Float32Array(mWords.length).fill(-1);

    function updateManifesto() {
      const rect = manifesto.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > state.vh + 120) return;
      if (reduced) { mSign.classList.add('in'); return; }
      const total = manifesto.offsetHeight - state.vh;
      const prog = total > 0 ? clamp(-rect.top / total) : 0;
      const n = mWords.length;
      for (let i = 0; i < n; i++) {
        const start = 0.1 + (i / n) * 0.72;
        const lit = clamp((prog - start) / 0.07);
        const op = Math.round((0.13 + 0.87 * lit) * 100) / 100;
        if (op !== mLast[i]) {
          mLast[i] = op;
          /* Once fully lit, pin to 1 — clearing the inline value would fall back to the .mw dim default. */
          mWords[i].style.opacity = op >= 1 ? '1' : String(op);
        }
      }
      mSign.classList.toggle('in', prog > 0.84);
    }

    /* ── 9. FAQ, form, toast ────────────────────────────────────────────── */
    $$('.faq-item').forEach(item => {
      const btn = $('.faq-q', item);
      btn.addEventListener('click', () => {
        const wasOpen = item.classList.contains('open');
        $$('.faq-item.open').forEach(o => {
          if (o !== item) {
            o.classList.remove('open');
            $('.faq-q', o).setAttribute('aria-expanded', 'false');
          }
        });
        item.classList.toggle('open', !wasOpen);
        btn.setAttribute('aria-expanded', String(!wasOpen));
      });
    });

    const joinForm = $('#join-form');
    const toastEl = $('#toast');
    let toastTimer = 0;
    function toast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 4200);
    }
    if (joinForm) {
      const nameEl = $('#j-name'), gradeEl = $('#j-grade'), ideaEl = $('#j-idea');
      ['input', 'change'].forEach(evt => {
        [nameEl, gradeEl].forEach(el => el.addEventListener(evt, () => el.closest('.field').classList.remove('error')));
      });
      joinForm.addEventListener('submit', e => {
        e.preventDefault();
        const nameOk = nameEl.value.trim().length >= 2;
        const gradeOk = !!gradeEl.value;
        nameEl.closest('.field').classList.toggle('error', !nameOk);
        gradeEl.closest('.field').classList.toggle('error', !gradeOk);
        if (!nameOk || !gradeOk) {
          toast('Please add your name and class first.');
          (nameOk ? gradeEl : nameEl).focus();
          return;
        }
        const name = nameEl.value.trim();
        const grade = gradeEl.value;
        const idea = ideaEl.value.trim();
        const subject = `Hack Club at DCM Presidency — ${name} wants to join!`;
        const body = `Hi Hack Club at DCM Presidency,\n\nMy name is ${name} (${grade}).\nI'd love to join the club.\n\nWhat I want to build:\n${idea || 'Still deciding — help me pick!'}\n\nThanks!`;
        window.location.href = `mailto:info@dcmpresidency.org?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        toast('Opening your email app — just hit send!');
      });
    }

    /* ── 10. Cursor, magnetic, spotlight, tilt ──────────────────────────── */
    const curDot = $('#cursor');
    const curRing = $('#cursor-ring');
    let cursorOn = false, curInit = false;
    let curX = 0, curY = 0, curRX = 0, curRY = 0;

    if (mqFine.matches && !reduced) {
      cursorOn = true;
      window.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        curX = e.clientX; curY = e.clientY;
        if (!curInit) {
          curInit = true; curRX = curX; curRY = curY;
          root.classList.add('has-cursor');
          curDot.style.transform = `translate3d(${curX}px,${curY}px,0)`;
          curRing.style.transform = `translate3d(${curRX}px,${curRY}px,0)`;
        }
      }, { passive: true });
      doc.addEventListener('mouseover', e => {
        const t = e.target.closest ? e.target.closest('a, button, .tilt, input, select, textarea, label') : null;
        if (!t) { curRing.classList.remove('grow', 'text'); return; }
        const tag = t.tagName;
        const isText = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
        curRing.classList.toggle('text', isText);
        curRing.classList.toggle('grow', !isText);
      });
      doc.addEventListener('mouseleave', () => root.classList.remove('has-cursor'));
      doc.addEventListener('mouseenter', () => root.classList.add('has-cursor'));

      $$('.tilt').forEach(card => {
        card.addEventListener('pointermove', e => {
          const r = card.getBoundingClientRect();
          const px = clamp((e.clientX - r.left) / r.width);
          const py = clamp((e.clientY - r.top) / r.height);
          card.classList.add('is-tilting');
          card.style.setProperty('--rx', ((py - 0.5) * 7).toFixed(2) + 'deg');
          card.style.setProperty('--ry', (-(px - 0.5) * 9).toFixed(2) + 'deg');
          card.style.setProperty('--ty', '-4px');
          card.style.setProperty('--cy', ((py - 0.5) * -16).toFixed(1) + 'px');
        });
        card.addEventListener('pointerleave', () => {
          card.classList.remove('is-tilting');
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
          card.style.setProperty('--ty', '0px');
          card.style.setProperty('--cy', '0px');
        });
      });

      $$('.magnetic').forEach(el => {
        el.addEventListener('pointermove', e => {
          const r = el.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height / 2);
          el.style.transform = `translate3d(${(dx * 0.2).toFixed(1)}px,${(dy * 0.28).toFixed(1)}px,0)`;
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      });
    }

    $$('.spotlight').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
        el.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
      });
    });

    function updateCursor(dt) {
      if (!cursorOn || !curInit) return;
      const fd = 1 - Math.pow(0.4, dt * 60);
      const fr = 1 - Math.pow(0.84, dt * 60);
      curRX = lerp(curRX, curX, fr);
      curRY = lerp(curRY, curY, fr);
      curDot.style.transform = `translate3d(${curX}px,${curY}px,0)`;
      curRing.style.transform = `translate3d(${curRX.toFixed(2)}px,${curRY.toFixed(2)}px,0)`;
    }

    /* ── 11. Master loop + init ─────────────────────────────────────────── */
    let lastNow = performance.now();

    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      state.time = now / 1000;

      const y = window.scrollY;
      state.prevScrollY = state.scrollY;
      state.scrollY = y;
      state.smoothVel = lerp(state.smoothVel, y - state.prevScrollY, 0.12);

      if (introActive) {
        state.intro = easeOutCubic(clamp((now - introStart) / 1500));
        if (state.intro >= 1) { state.intro = 1; introActive = false; }
      }

      updateHeader(y);
      if (heroOn) { updateHero(); renderGL(now, dt); }
      updateTicker(dt);
      updateDo();
      updateStack();
      updateManifesto();
      updateCursor(dt);

      requestAnimationFrame(frame);
    }

    function layoutAll() {
      state.vw = window.innerWidth;
      state.vh = window.innerHeight;
      layoutDo();
      layoutSteps();
      measureTicker();
      resizeGL();
    }

    glOK = !reduced && initGL();
    if (!glOK) hero.classList.add('no-webgl');
    resizeGL();
    layoutAll();

    const yearEl = $('#year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!location.hash) window.scrollTo(0, 0);

    startLoader();

    let resizeRaf = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(layoutAll);
    });
    window.addEventListener('load', layoutAll);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(layoutAll).catch(() => {});

    requestAnimationFrame(frame);


})();