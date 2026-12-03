/**
 * NEXCELL CLUB — INK BLEED LIGHT / DARK THEME CHANGER
 * Adapted from codemure-official/ink-bleed-theme-changer (MIT)
 * Uses a WebGL2 fractional Brownian motion (FBM) + tendril + paper-fibre ink shader
 * composited directly over the live DOM underneath.
 */

(function () {
  const STORAGE_KEY = 'nexcell-theme';
  const SPREAD = { growth: 0.72, cleanupFrom: 0.45, cleanupReach: 0.42, cleanupPow: 2 };
  const INK_PARAMS = {
    duration: 1.3,
    tendril: 1.0,
    noiseScale: 1.0,
    softness: 1.4,
    drift: 1.0,
    timeScale: 1.0
  };
  const FADE_OUT_S = 0.16;
  const CSS_FADE_S = 0.42;

  const RIM_COLOR = {
    dark: [0.02, 0.02, 0.03],    // Deep charcoal ink rim
    light: [1.0, 0.992, 0.965]   // Bright cream bleach rim
  };

  const SOLID_BG = {
    light: [250 / 255, 247 / 255, 238 / 255],
    dark: [20 / 255, 20 / 255, 24 / 255]
  };

  const SUN_PATH = 'M12 7a5 5 0 1 1 0 10a5 5 0 1 1 0-10z';
  const MOON_PATH = 'M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a7.2 7.2 0 0 0 9.7 9.7z';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  /* ------------------------------------------------------------------------
     THEME STATE HELPERS
     ------------------------------------------------------------------------ */
  function getTheme() {
    return root.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function otherTheme(theme) {
    return theme === 'dark' ? 'light' : 'dark';
  }

  function applyTheme(theme, buttons) {
    root.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (_) {
      // Storage may be unavailable in restricted contexts
    }
    const isDark = theme === 'dark';
    buttons.forEach(btn => {
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('title', isDark ? 'Switch to light mode (T)' : 'Switch to dark mode (T)');
    });
  }

  /* ------------------------------------------------------------------------
     2D TILEABLE PERLIN GRADIENT NOISE TEXTURE (FROM noiseTexture.ts)
     ------------------------------------------------------------------------ */
  const NOISE_SIZE = 256;
  const NOISE_CELLS = 32;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function generateNoiseChannel(rand) {
    const gx = new Float32Array(NOISE_CELLS * NOISE_CELLS);
    const gy = new Float32Array(NOISE_CELLS * NOISE_CELLS);
    for (let i = 0; i < gx.length; i++) {
      const a = rand() * Math.PI * 2;
      gx[i] = Math.cos(a);
      gy[i] = Math.sin(a);
    }
    const texelsPerCell = NOISE_SIZE / NOISE_CELLS;
    const out = new Float32Array(NOISE_SIZE * NOISE_SIZE);
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    const at = (cx, cy) => ((cy + NOISE_CELLS) % NOISE_CELLS) * NOISE_CELLS + ((cx + NOISE_CELLS) % NOISE_CELLS);

    for (let y = 0; y < NOISE_SIZE; y++) {
      const py = (y + 0.5) / texelsPerCell;
      const cy = Math.floor(py);
      const fy = py - cy;
      const v = fade(fy);
      for (let x = 0; x < NOISE_SIZE; x++) {
        const px = (x + 0.5) / texelsPerCell;
        const cx = Math.floor(px);
        const fx = px - cx;
        const u = fade(fx);
        const i00 = at(cx, cy);
        const i10 = at(cx + 1, cy);
        const i01 = at(cx, cy + 1);
        const i11 = at(cx + 1, cy + 1);
        const n00 = gx[i00] * fx + gy[i00] * fy;
        const n10 = gx[i10] * (fx - 1) + gy[i10] * fy;
        const n01 = gx[i01] * fx + gy[i01] * (fy - 1);
        const n11 = gx[i11] * (fx - 1) + gy[i11] * (fy - 1);
        const nx0 = n00 + (n10 - n00) * u;
        const nx1 = n01 + (n11 - n01) * u;
        out[y * NOISE_SIZE + x] = nx0 + (nx1 - nx0) * v;
      }
    }
    for (let i = 0; i < out.length; i++) {
      out[i] = Math.max(-1, Math.min(1, out[i] * 1.45));
    }
    return out;
  }

  function createNoiseTexture(gl) {
    const rand = mulberry32(0x1b1eed);
    const channels = [
      generateNoiseChannel(rand),
      generateNoiseChannel(rand),
      generateNoiseChannel(rand),
      generateNoiseChannel(rand)
    ];
    const data = new Uint8Array(NOISE_SIZE * NOISE_SIZE * 4);
    for (let i = 0; i < NOISE_SIZE * NOISE_SIZE; i++) {
      for (let c = 0; c < 4; c++) {
        data[i * 4 + c] = Math.round((channels[c][i] * 0.5 + 0.5) * 255);
      }
    }
    const tex = gl.createTexture();
    if (!tex) throw new Error('createTexture failed');
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return tex;
  }

  /* ------------------------------------------------------------------------
     WEBGL2 INK SHADER (FBM + TENDRILS + FIBRES + HAZE + SPECKLES + RIM)
     ------------------------------------------------------------------------ */
  const FULLSCREEN_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

  const INK_FRAG = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uFrom;
uniform sampler2D uNoise;
uniform vec2 uRes;
uniform float uCanvasScale;
uniform float uHasFromTex;
uniform float uFromFlipY;
uniform vec3 uFromSolid;
uniform vec2 uCenter;
uniform float uRadius;
uniform float uCleanup;
uniform float uTime;
uniform float uRef;
uniform vec2 uSeed;
uniform mat2 uSeedRot;

uniform float uTendril;
uniform float uNoiseScale;
uniform float uSoftness;
uniform float uDrift;
uniform vec3 uRimColor;
uniform float uFadeAlpha;

out vec4 outColor;

const float A_LOBE = 0.22;
const float A_BLOB = 0.20;
const float A_SUM = A_LOBE + A_BLOB;
const float TENDRIL_REACH = 0.24;
const float FIBRE_PX = 1.8;
const float THIN_MAX_PX = 26.0;
const float SPECK_PX = 18.0;
const float HAZE_PX = 16.0;
const float INV_CELLS = 1.0 / ${NOISE_CELLS.toFixed(1)};

float gnoise(vec2 p) {
  return textureLod(uNoise, p * INV_CELLS, 0.0).r * 2.0 - 1.0;
}

float gnoise2(vec2 p) {
  return textureLod(uNoise, p * INV_CELLS, 0.0).g * 2.0 - 1.0;
}

const mat2 OCT = mat2(0.8, 0.6, -0.6, 0.8) * 2.03;

float fbm3(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * gnoise(p); p = OCT * p + 17.13; a *= 0.5; }
  return s / 0.875;
}

float fbm4(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * gnoise(p); p = OCT * p + 17.13; a *= 0.5; }
  return s / 0.9375;
}

float fbm5(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * gnoise(p); p = OCT * p + 17.13; a *= 0.5; }
  return s / 0.96875;
}

vec3 sampleFrom(vec2 devPx) {
  if (uHasFromTex < 0.5) return uFromSolid;
  vec2 uv = devPx / uRes;
  if (uFromFlipY < 0.5) uv.y = 1.0 - uv.y;
  uv = clamp(uv, 0.0, 1.0);
  return texture(uFrom, uv).rgb;
}

void main() {
  vec2 devPx = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 css = devPx / uCanvasScale;
  vec2 rel = css - uCenter;
  float d = length(rel);
  float R = uRadius;
  float cleanup = uCleanup;

  float inner = R * (1.0 - A_SUM) + cleanup - FIBRE_PX - THIN_MAX_PX - uSoftness * 2.0;
  float outer = R * (1.0 + A_SUM) * (1.0 + TENDRIL_REACH * uTendril) + cleanup + FIBRE_PX + SPECK_PX + uSoftness * 2.0;

  if (d < inner) {
    outColor = vec4(0.0);
    return;
  }
  if (d > outer) {
    vec3 fc = sampleFrom(devPx) * uFadeAlpha;
    outColor = vec4(fc, uFadeAlpha);
    return;
  }

  float t = uTime * uDrift;
  vec2 p = rel / uRef;
  vec2 dir = uSeedRot * (rel / max(d, 1e-3));
  float ns = uNoiseScale;

  vec2 q = p * (2.4 * ns) + uSeed;
  vec2 w = vec2(
    fbm3(q + vec2(0.0, 0.31 * t)),
    fbm3(q + vec2(5.2, 1.3) - vec2(0.27 * t, 0.0))
  );

  float blob = fbm5(q + 2.3 * w + vec2(0.12 * t, -0.08 * t));
  vec2 lq = dir * 0.9 + uSeed.yx * 0.37 + vec2(0.06 * t);
  float lobes = gnoise(lq) * 0.75 + gnoise(lq * 2.1 + 9.1) * 0.25;
  float reach = clamp(1.0 + A_LOBE * 1.6 * lobes + A_BLOB * 1.5 * blob, 1.0 - A_SUM, 1.0 + A_SUM);
  float f = d - R * reach;

  // Branching curling tendrils
  float gate = smoothstep(-0.35, 0.4, fbm3(dir * 1.6 + uSeed * 0.61 + 3.7));
  vec2 tq = dir * (2.2 * ns) + (d / uRef) * vec2(2.6, -1.9) * ns + 1.2 * w + uSeed * 1.7 + vec2(0.0, 0.18 * t);
  float n = fbm4(tq);
  float ridgePx = abs(n) * max(d, 24.0) / (4.0 * ns);
  float lenN = gnoise(dir * 3.1 + uSeed * 0.43 + vec2(0.1 * t)) * 0.5 + 0.5;
  float L = uTendril * TENDRIL_REACH * R * gate * (0.35 + 0.65 * lenN);
  float along = clamp(f / max(L, 1.0), 0.0, 1.0);
  float width = clamp(R * 0.022, 1.5, 9.0) * (1.0 - along * along) * gate;
  float ft = max(f - L, ridgePx - width);
  float k = 6.0;
  float hh = clamp(0.5 + 0.5 * (ft - f) / k, 0.0, 1.0);
  f = mix(ft, f, hh) - k * hh * (1.0 - hh);

  // Paper fibres
  vec2 fq = css * 0.34 + uSeed * 13.0;
  float fibre = gnoise2(fq) * 0.65 + gnoise2(OCT * fq + 5.3) * 0.35;
  f += fibre * FIBRE_PX;
  f -= cleanup;

  float soft = max(uSoftness, 0.6);
  float inked = 1.0 - smoothstep(-soft, soft, f);

  float thinW = mix(3.0, THIN_MAX_PX, clamp(blob * 0.8 + 0.3, 0.0, 1.0));
  float density = mix(0.6, 1.0, smoothstep(0.0, thinW, -f));
  float cov = inked * density;

  float hazeW = mix(4.0, HAZE_PX, clamp(0.5 + 0.5 * blob, 0.0, 1.0));
  float haze = (1.0 - smoothstep(0.0, hazeW, f)) * smoothstep(-0.3, 0.6, 0.35 * fibre + w.x);
  cov = max(cov, haze * 0.24 * step(0.0, f));

  float ahead = clamp(f / SPECK_PX, 0.0, 1.0);
  if (f > 0.0 && ahead < 1.0) {
    float sn = gnoise2(css * 0.55 + uSeed * 7.0 + 41.0) * 0.5 + 0.5;
    float th = mix(0.80, 0.96, ahead);
    cov = max(cov, smoothstep(th, th + 0.04, sn) * 0.75 * (1.0 - ahead));
  }

  float rimX = (f + soft * 1.1) / (soft * 1.4 + 1.2);
  float rim = exp(-rimX * rimX) * inked;
  float rimAmt = clamp(rim * 0.52, 0.0, 1.0);

  vec3 fromCol = sampleFrom(devPx);
  float keepFrom = 1.0 - cov;
  float outA = (keepFrom * (1.0 - rimAmt) + rimAmt) * uFadeAlpha;
  vec3 outRGB = (fromCol * keepFrom * (1.0 - rimAmt) + uRimColor * rimAmt) * uFadeAlpha;

  outColor = vec4(outRGB, outA);
}
`;

  /* ------------------------------------------------------------------------
     WEBGL2 RENDERER
     ------------------------------------------------------------------------ */
  function createShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('createShader failed');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      const log = gl.getShaderInfoLog(shader) || '';
      gl.deleteShader(shader);
      throw new Error('Shader compile error: ' + log);
    }
    return shader;
  }

  function createInkProgram(gl) {
    const program = gl.createProgram();
    if (!program) throw new Error('createProgram failed');
    const vs = createShader(gl, gl.VERTEX_SHADER, FULLSCREEN_VERT);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, INK_FRAG);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error('Program link error: ' + (gl.getProgramInfoLog(program) || ''));
    }
    const cache = {};
    return {
      program,
      uniform(name) {
        if (!(name in cache)) cache[name] = gl.getUniformLocation(program, name);
        return cache[name];
      }
    };
  }

  class InkRenderer {
    static create(canvas) {
      const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance'
      });
      if (!gl) return null;
      try {
        return new InkRenderer(canvas, gl);
      } catch (err) {
        console.warn('[inkTheme] WebGL2 init fallback:', err);
        return null;
      }
    }

    constructor(canvas, gl) {
      this.canvas = canvas;
      this.gl = gl;
      this.program = createInkProgram(gl);
      this.vao = gl.createVertexArray();
      this.noise = createNoiseTexture(gl);
      this.fromTex = gl.createTexture();
      this.hasFromTex = false;
      this.fromFlipY = false;
      this.canvasScale = 1;
      this.lost = false;

      gl.bindTexture(gl.TEXTURE_2D, this.fromTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      canvas.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        this.lost = true;
      });
      canvas.addEventListener('webglcontextrestored', () => {
        this.lost = false;
        this.program = createInkProgram(gl);
        this.vao = gl.createVertexArray();
        this.noise = createNoiseTexture(gl);
        this.fromTex = gl.createTexture();
      });
    }

    resize(scale) {
      const w = Math.max(1, Math.round(window.innerWidth * scale));
      const h = Math.max(1, Math.round(window.innerHeight * scale));
      if (this.canvas.width !== w) this.canvas.width = w;
      if (this.canvas.height !== h) this.canvas.height = h;
      this.canvasScale = window.innerWidth > 0 ? w / window.innerWidth : scale;
    }

    uploadSourceCanvas(sourceCanvas, flipY = false) {
      if (this.lost) return;
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.fromTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
      this.hasFromTex = true;
      this.fromFlipY = flipY;
    }

    clearSource() {
      this.hasFromTex = false;
      this.fromFlipY = false;
    }

    freezeCurrentToSource() {
      if (this.lost) return false;
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, this.fromTex);
      gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, this.canvas.width, this.canvas.height, 0);
      this.hasFromTex = true;
      this.fromFlipY = true;
      return true;
    }

    draw(frame) {
      if (this.lost) return;
      const gl = this.gl;
      const u = name => this.program.uniform(name);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.program.program);
      gl.bindVertexArray(this.vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.fromTex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.noise);

      gl.uniform1i(u('uFrom'), 0);
      gl.uniform1i(u('uNoise'), 1);
      gl.uniform2f(u('uRes'), this.canvas.width, this.canvas.height);
      gl.uniform1f(u('uCanvasScale'), this.canvasScale);
      gl.uniform1f(u('uHasFromTex'), this.hasFromTex ? 1.0 : 0.0);
      gl.uniform1f(u('uFromFlipY'), this.fromFlipY ? 1.0 : 0.0);
      gl.uniform3fv(u('uFromSolid'), SOLID_BG[frame.fromTheme]);
      gl.uniform2f(u('uCenter'), frame.center.x, frame.center.y);
      gl.uniform1f(u('uRadius'), frame.radius);
      gl.uniform1f(u('uCleanup'), frame.cleanup);
      gl.uniform1f(u('uTime'), frame.time);
      gl.uniform1f(u('uRef'), Math.max(this.canvas.width, this.canvas.height) / this.canvasScale);
      gl.uniform2f(u('uSeed'), frame.seed.x, frame.seed.y);
      const cos = Math.cos(frame.seed.angle);
      const sin = Math.sin(frame.seed.angle);
      gl.uniformMatrix2fv(u('uSeedRot'), false, [cos, sin, -sin, cos]);
      gl.uniform1f(u('uTendril'), INK_PARAMS.tendril);
      gl.uniform1f(u('uNoiseScale'), INK_PARAMS.noiseScale);
      gl.uniform1f(u('uSoftness'), INK_PARAMS.softness);
      gl.uniform1f(u('uDrift'), INK_PARAMS.drift);
      gl.uniform3fv(u('uRimColor'), RIM_COLOR[frame.toTheme]);
      gl.uniform1f(u('uFadeAlpha'), frame.fadeAlpha ?? 1.0);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }

  /* ------------------------------------------------------------------------
     VIEWPORT SNAPSHOT CAPTURE (FAST, SCOPED TO VISIBLE WINDOW)
     ------------------------------------------------------------------------ */
  async function captureViewportSnapshot() {
    if (typeof window.html2canvas !== 'function') return null;

    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const sy = window.pageYOffset || document.documentElement.scrollTop;
    const sx = window.pageXOffset || document.documentElement.scrollLeft;
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);

    // Temporarily ignore offscreen images, maps iframe, and live controls so capture is <120ms
    const ignored = [];
    document.querySelectorAll('img, iframe').forEach(el => {
      if (el.tagName === 'IFRAME') {
        if (!el.hasAttribute('data-html2canvas-ignore')) {
          el.setAttribute('data-html2canvas-ignore', 'true');
          ignored.push(el);
        }
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > vh + 120 || rect.width === 0 || rect.height === 0) {
        if (!el.hasAttribute('data-html2canvas-ignore')) {
          el.setAttribute('data-html2canvas-ignore', 'true');
          ignored.push(el);
        }
      }
    });

    try {
      const snapCanvas = await window.html2canvas(document.body, {
        scale,
        backgroundColor: getTheme() === 'dark' ? '#141418' : '#FAF7EE',
        x: sx,
        y: sy,
        width: vw,
        height: vh,
        scrollX: sx,
        scrollY: sy,
        windowWidth: vw,
        windowHeight: vh,
        logging: false,
        useCORS: true,
        allowTaint: false,
        onclone: clonedDoc => {
          clonedDoc.querySelectorAll('[data-ink-live]').forEach(el => {
            el.style.visibility = 'hidden';
          });
        }
      });
      return snapCanvas;
    } catch (err) {
      console.warn('[inkTheme] Snapshot fallback:', err);
      return null;
    } finally {
      ignored.forEach(el => el.removeAttribute('data-html2canvas-ignore'));
    }
  }

  /* ------------------------------------------------------------------------
     SVG SUN <-> MOON ICON STATE
     ------------------------------------------------------------------------ */
  function syncIcons(buttons, theme) {
    const isDark = theme === 'dark';
    buttons.forEach(btn => {
      if (!btn) return;
      const bodyPath = btn.querySelector('.theme-toggle__body');
      const raysGroup = btn.querySelector('.theme-toggle__rays');
      const svg = btn.querySelector('.theme-toggle__icon');
      if (bodyPath) bodyPath.setAttribute('d', isDark ? MOON_PATH : SUN_PATH);
      if (raysGroup) {
        raysGroup.style.opacity = isDark ? '0' : '1';
        raysGroup.style.transform = isDark ? 'scale(0.25) rotate(-60deg)' : 'scale(1) rotate(0deg)';
      }
      if (svg) {
        svg.style.transform = isDark ? 'rotate(-20deg)' : 'rotate(0deg)';
      }
    });
  }

  /* ------------------------------------------------------------------------
     MAIN CONTROLLER
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    const buttons = Array.from(document.querySelectorAll('.theme-toggle'));
    if (!buttons.length) return;

    // Ensure initial DOM & button ARIA / icons match saved theme
    applyTheme(getTheme(), buttons);
    syncIcons(buttons, getTheme());

    const canvas = document.createElement('canvas');
    canvas.className = 'ink-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('data-html2canvas-ignore', 'true');
    document.body.appendChild(canvas);

    const renderer = InkRenderer.create(canvas);
    root.dataset.ink = renderer ? 'webgl' : 'css';

    let rafId = 0;
    let isAnimating = false;
    let isCapturing = false;
    let fadeTimer = 0;
    let activeFrame = null;

    function getVisibleButton() {
      for (const btn of buttons) {
        const style = getComputedStyle(btn);
        const rect = btn.getBoundingClientRect();
        if (style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity) > 0.15 && rect.width > 0) {
          return btn;
        }
      }
      return buttons[0] || null;
    }

    function getButtonCenter(btn) {
      const target = btn || getVisibleButton();
      if (!target) return { x: window.innerWidth - 40, y: 36 };
      const r = target.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    function farthestCorner(p) {
      const w = document.documentElement.clientWidth || window.innerWidth;
      const h = window.innerHeight;
      return Math.max(
        Math.hypot(p.x, p.y),
        Math.hypot(w - p.x, p.y),
        Math.hypot(p.x, h - p.y),
        Math.hypot(w - p.x, h - p.y)
      ) + 8;
    }

    function randomSeed() {
      return {
        x: Math.random() * 64 - 32,
        y: Math.random() * 64 - 32,
        angle: Math.random() * Math.PI * 2
      };
    }

    function stopAnimation() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      isAnimating = false;
      activeFrame = null;
      canvas.classList.remove('is-active');
      canvas.style.opacity = '';
    }

    function cssFallbackTransition(toTheme) {
      root.classList.add('theme-fade');
      root.style.setProperty('--theme-fade', `${CSS_FADE_S}s`);
      applyTheme(toTheme, buttons);
      syncIcons(buttons, toTheme);
      clearTimeout(fadeTimer);
      fadeTimer = setTimeout(() => {
        root.classList.remove('theme-fade');
      }, CSS_FADE_S * 1000 + 60);
    }

    async function toggleTheme(clickPoint, sourceBtn) {
      if (isCapturing) return;

      const fromTheme = getTheme();
      const toTheme = otherTheme(fromTheme);

      if (!renderer || renderer.lost || reducedMotion.matches) {
        stopAnimation();
        cssFallbackTransition(toTheme);
        return;
      }

      const center = clickPoint || getButtonCenter(sourceBtn);
      const maxDist = farthestCorner(center);
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);

      const wasAnimating = isAnimating && activeFrame !== null;
      if (wasAnimating) {
        cancelAnimationFrame(rafId);
        rafId = 0;
        renderer.resize(scale);
        if (!renderer.freezeCurrentToSource()) {
          renderer.clearSource();
        }
      } else {
        isCapturing = true;
        const snap = await captureViewportSnapshot();
        isCapturing = false;
        renderer.resize(scale);
        if (snap) {
          renderer.uploadSourceCanvas(snap, false);
        } else {
          renderer.clearSource();
        }
      }

      const seed = randomSeed();
      activeFrame = {
        fromTheme,
        toTheme,
        center,
        maxDist,
        seed,
        radius: 0,
        cleanup: 0,
        time: 0,
        fadeAlpha: 1.0
      };

      // Draw frame 0 (covers viewport in `fromTheme`) BEFORE flipping live DOM
      renderer.draw(activeFrame);
      canvas.style.opacity = '1';
      canvas.classList.add('is-active');

      // Flip live DOM underneath immediately to `toTheme`
      applyTheme(toTheme, buttons);
      syncIcons(buttons, toTheme);

      isAnimating = true;
      const startTime = performance.now();
      const durationMs = INK_PARAMS.duration * 1000;
      const fadeMs = FADE_OUT_S * 1000;

      function tick(now) {
        if (!isAnimating || !activeFrame) return;

        const elapsedMs = (now - startTime) * INK_PARAMS.timeScale;
        const linear = Math.min(1, elapsedMs / durationMs);
        // power3.out easing matching GSAP config in ink-bleed-theme-changer
        const eased = 1 - Math.pow(1 - linear, 3);

        const ramp = Math.max(0, (linear - SPREAD.cleanupFrom) / (1 - SPREAD.cleanupFrom));
        const cleanup =
          Math.pow(ramp, SPREAD.cleanupPow) * activeFrame.maxDist * SPREAD.cleanupReach +
          Math.max(0, (linear - 0.97) / 0.03) * activeFrame.maxDist;

        let fadeAlpha = 1.0;
        if (elapsedMs > durationMs) {
          const fadeElapsed = elapsedMs - durationMs;
          fadeAlpha = Math.max(0, 1 - fadeElapsed / fadeMs);
        }

        activeFrame.time = Math.min(elapsedMs / 1000, INK_PARAMS.duration);
        activeFrame.radius = eased * activeFrame.maxDist * SPREAD.growth;
        activeFrame.cleanup = cleanup;
        activeFrame.fadeAlpha = fadeAlpha;

        renderer.draw(activeFrame);

        if (elapsedMs >= durationMs + fadeMs) {
          stopAnimation();
          return;
        }
        rafId = requestAnimationFrame(tick);
      }

      rafId = requestAnimationFrame(tick);
    }

    buttons.forEach(btn => {
      btn.addEventListener('click', e => {
        const point = e.detail === 0 ? null : { x: e.clientX, y: e.clientY };
        void toggleTheme(point, btn);
      });
    });

    // Keyboard shortcut 'T' (matching original ink-bleed repo)
    const TEXT_ENTRY = 'input:not([type="range"]):not([type="checkbox"]):not([type="button"]), textarea, select, [contenteditable="true"]';
    window.addEventListener('keydown', e => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest(TEXT_ENTRY)) return;
      if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        void toggleTheme(null, getVisibleButton());
      }
    });

    window.addEventListener('resize', () => {
      if (renderer) {
        const scale = Math.min(window.devicePixelRatio || 1, 1.5);
        renderer.resize(scale);
        if (activeFrame) renderer.draw(activeFrame);
      }
    });
  });
})();
