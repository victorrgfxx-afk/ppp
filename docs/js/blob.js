// Forma lucioasa 3D din cardul principal: metabile "crom/sticla" desenate prin raymarching in WebGL.
// Se misca mai repede cand motorul turează. Fara WebGL: varianta SVG statica.

const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FS = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uEnergy;
uniform float uDark;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float map(vec3 p) {
  float t = uTime;
  vec3 c1 = vec3(sin(t * 0.61) * 0.42, cos(t * 0.47) * 0.20, sin(t * 0.37) * 0.25);
  vec3 c2 = vec3(cos(t * 0.53 + 1.3) * 0.58, sin(t * 0.71 + 0.4) * 0.28, cos(t * 0.43) * 0.30);
  vec3 c3 = vec3(sin(t * 0.39 + 2.1) * 0.52, sin(t * 0.57 + 2.4) * 0.34, cos(t * 0.61 + 1.0) * 0.25);
  vec3 c4 = vec3(cos(t * 0.45 + 4.0) * 0.36, cos(t * 0.33 + 3.0) * 0.30, sin(t * 0.50 + 2.0) * 0.30);
  float d = length(p - c1) - 0.60;
  d = smin(d, length(p - c2) - 0.46, 0.52);
  d = smin(d, length(p - c3) - 0.40, 0.50);
  d = smin(d, length(p - c4) - 0.36, 0.45);
  d += sin(p.x * 6.0 + t * 2.1) * sin(p.y * 5.0 + t * 1.7) * sin(p.z * 6.0 + t) * 0.012 * (0.35 + uEnergy);
  return d;
}

vec3 nrm(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float h = 0.0015;
  return normalize(k.xyy * map(p + k.xyy * h) + k.yyx * map(p + k.yyx * h) +
                   k.yxy * map(p + k.yxy * h) + k.xxx * map(p + k.xxx * h));
}

vec3 env(vec3 d) {
  vec3 lo = mix(vec3(0.30, 0.32, 0.35), vec3(0.05, 0.05, 0.06), uDark);
  vec3 hi = mix(vec3(0.97, 0.975, 0.98), vec3(0.62, 0.64, 0.67), uDark);
  vec3 c = mix(lo, hi, smoothstep(-0.65, 0.75, d.y));
  float q = (d.y + 0.04) * 7.0;
  c *= 1.0 - 0.55 * exp(-q * q);
  float s1 = smoothstep(0.70, 0.92, d.y) * smoothstep(0.55, 0.15, abs(d.x));
  float s2 = smoothstep(0.62, 0.90, dot(d, normalize(vec3(-0.85, 0.35, 0.45))));
  float s3 = smoothstep(0.78, 0.96, dot(d, normalize(vec3(0.9, 0.05, 0.42))));
  c += vec3(1.0) * s1 * 0.9 + vec3(0.94, 0.96, 1.0) * s2 * 0.55 + vec3(1.0, 0.98, 0.95) * s3 * 0.45;
  return c;
}

vec3 shade(vec3 p, vec3 rd) {
  vec3 n = nrm(p);
  vec3 r = reflect(rd, n);
  float fr = pow(1.0 - max(dot(n, -rd), 0.0), 2.5);
  vec3 refl = env(r);
  vec3 refr = env(refract(rd, n, 0.76)) * 0.5 + 0.08;
  vec3 col = mix(refr, refl, 0.58 + 0.42 * fr);
  vec3 L = normalize(vec3(-0.5, 0.8, 0.6));
  col += pow(max(dot(r, L), 0.0), 90.0) * 0.85;
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  const float F = 1.45;
  vec3 ro = vec3(0.0, 0.05, 3.4);
  vec3 rd = normalize(vec3(uv, -F));
  float b = dot(ro, rd);
  float c = dot(ro, ro) - 1.75 * 1.75;
  float h = b * b - c;
  if (h < 0.0) { gl_FragColor = vec4(0.0); return; }
  float sh = sqrt(h);
  float t = max(-b - sh, 0.0);
  float tmax = -b + sh;
  float dmin = 1e9;
  float tmin = t;
  bool hit = false;
  for (int i = 0; i < 80; i++) {
    float d = map(ro + rd * t);
    if (d < dmin) { dmin = d; tmin = t; }
    if (d < 0.001) { hit = true; break; }
    t += d * 0.92;
    if (t > tmax) break;
  }
  float aa = 1.6 * tmin / (F * uRes.y);
  float a = hit ? 1.0 : 1.0 - smoothstep(0.0, aa, dmin);
  if (a <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec3 col = shade(ro + rd * (hit ? t : tmin), rd);
  gl_FragColor = vec4(col * a, a);
}`;

export class Blob {
  constructor(host) {
    this.host = host;
    this.energy = 0;
    this.target = 0;
    this.t = Math.random() * 50;
    this.last = 0;
    this.visible = true;
    this.dark = 0;
    this.raf = 0;
    this.ok = this._initGl();
    if (!this.ok) this._fallback();
  }

  _initGl() {
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      return s;
    };
    let prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
    } catch (e) {
      console.warn('blob: WebGL indisponibil', e);
      return false;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {
      res: gl.getUniformLocation(prog, 'uRes'),
      time: gl.getUniformLocation(prog, 'uTime'),
      energy: gl.getUniformLocation(prog, 'uEnergy'),
      dark: gl.getUniformLocation(prog, 'uDark'),
    };
    this.gl = gl;
    this.cv = cv;
    this.host.appendChild(cv);
    this.reduce = reduce;
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      cancelAnimationFrame(this.raf);
    });
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver((es) => {
        this.visible = es.some((x) => x.isIntersecting);
        if (this.visible) this._loop();
      });
      this.io.observe(cv);
    }
    this._loop();
    return true;
  }

  _fallback() {
    this.host.insertAdjacentHTML(
      'beforeend',
      `<svg class="blob-fallback" viewBox="0 0 400 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        <defs>
          <radialGradient id="bf1" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#d7d9dd"/><stop offset=".7" stop-color="#7d828a"/><stop offset="1" stop-color="#3b3e44"/></radialGradient>
          <radialGradient id="bf2" cx="60%" cy="25%" r="80%"><stop offset="0" stop-color="#f4f5f6"/><stop offset=".5" stop-color="#a9adb3"/><stop offset="1" stop-color="#43464c"/></radialGradient>
          <filter id="bfg"><feGaussianBlur stdDeviation="9" result="b"/><feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9"/></filter>
        </defs>
        <g filter="url(#bfg)"><circle cx="175" cy="130" r="74" fill="url(#bf1)"/><circle cx="238" cy="118" r="56" fill="url(#bf2)"/><circle cx="214" cy="168" r="40" fill="url(#bf1)"/></g>
        <ellipse cx="160" cy="96" rx="26" ry="12" fill="#fff" opacity=".75"/>
      </svg>`,
    );
  }

  setEnergy(e) {
    this.target = Number.isFinite(e) ? Math.max(0, Math.min(1, e)) : 0;
  }

  setDark(d) {
    this.dark = d ? 1 : 0;
  }

  _size() {
    const r = this.host.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = Math.max(1, Math.round(r.width * dpr));
    let h = Math.max(1, Math.round(r.height * dpr));
    const max = 230000; // pixeli randati: limitam costul pe telefoane
    if (w * h > max) {
      const k = Math.sqrt(max / (w * h));
      w = Math.round(w * k);
      h = Math.round(h * k);
    }
    if (this.cv.width !== w || this.cv.height !== h) {
      this.cv.width = w;
      this.cv.height = h;
      this.gl.viewport(0, 0, w, h);
    }
  }

  _loop() {
    cancelAnimationFrame(this.raf);
    const step = (ts) => {
      if (!this.visible || document.hidden || !this.host.isConnected) {
        this.last = 0;
        return;
      }
      if (this.last && ts - this.last < 32) {
        this.raf = requestAnimationFrame(step);
        return;
      }
      const dt = this.last ? Math.min(0.1, (ts - this.last) / 1000) : 0.016;
      this.last = ts;
      this.energy += (this.target - this.energy) * Math.min(1, dt * 2.5);
      if (!this.reduce) this.t += dt * (0.35 + 1.5 * this.energy);
      this._size();
      const gl = this.gl;
      gl.uniform2f(this.u.res, this.cv.width, this.cv.height);
      gl.uniform1f(this.u.time, this.t);
      gl.uniform1f(this.u.energy, this.energy);
      gl.uniform1f(this.u.dark, this.dark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!this.reduce) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
    if (typeof document !== 'undefined' && !this._vis) {
      this._vis = () => {
        if (!document.hidden) this._loop();
      };
      document.addEventListener('visibilitychange', this._vis);
    }
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    if (this.io) this.io.disconnect();
    if (this._vis) document.removeEventListener('visibilitychange', this._vis);
    const ext = this.gl && this.gl.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
  }
}
