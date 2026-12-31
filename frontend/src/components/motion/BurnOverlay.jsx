import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_useTex;
uniform float u_progress;
uniform float u_time;
uniform vec2 u_res;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.0, 9.0);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);

  float n = fbm(p * 5.2 + vec2(0.0, u_time * 0.22));
  float n2 = fbm(p * 15.0 - vec2(u_time * 0.35, u_time * 0.12));
  // Burn starts at the bottom-right corner and sweeps toward the top-left.
  float distFromBottomRight = length(vec2((1.0 - uv.x) * aspect, uv.y));
  float sweep = distFromBottomRight / sqrt(aspect * aspect + 1.0);

  float field = (n * 0.62 + n2 * 0.18 + sweep * 0.76) / 1.56;
  float local = mix(-0.06, 1.12, u_progress);
  float d = field - local;
  if (d < 0.0) discard;

  vec3 paper = vec3(0.937, 0.918, 0.890) * (0.92 + 0.08 * n2);
  vec3 tex = texture2D(u_tex, uv).rgb;
  vec3 col = mix(paper, tex, u_useTex);

  float flicker = 0.82 + 0.18 * sin(u_time * 27.0 + n * 42.0);

  if (d < 0.02) {
    col = mix(vec3(0.032, 0.026, 0.022), vec3(0.085, 0.058, 0.038), d / 0.02);
  } else if (d < 0.085) {
    float e = (d - 0.02) / 0.065;
    vec3 ember = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.80, 0.34), smoothstep(0.0, 1.0, e));
    ember *= flicker;
    col = ember;
  } else if (d < 0.19) {
    float g = smoothstep(0.085, 0.19, d);
    vec3 hot = vec3(1.0, 0.82, 0.38) * flicker;
    col = mix(hot, col, g);
    float halo = (1.0 - g) * (1.0 - g);
    col += vec3(0.10, 0.035, 0.0) * halo;
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(info || 'shader compile failed');
  }
  return shader;
}

export default function BurnOverlay({ snapshot = null, onDone, duration = 1.05 }) {
  const canvasRef = useRef(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const cssW = Math.max(1, window.innerWidth);
    const cssH = Math.max(1, window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(1, Math.round(cssW * dpr));
    canvas.height = Math.max(1, Math.round(cssH * dpr));

    const progress = { value: 0 };
    const startedAt = performance.now();
    let raf = 0;
    let tween = null;
    let gl = null;
    let ctx2d = null;
    let cleanupGl = null;

    const finish = () => onDoneRef.current?.();

    try {
      gl = canvas.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      });
    } catch {
      gl = null;
    }

    if (gl) {
      try {
        const vert = compile(gl, gl.VERTEX_SHADER, VERT);
        const frag = compile(gl, gl.FRAGMENT_SHADER, FRAG);
        const program = gl.createProgram();
        gl.attachShader(program, vert);
        gl.attachShader(program, frag);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          throw new Error(gl.getProgramInfoLog(program) || 'program link failed');
        }
        gl.deleteShader(vert);
        gl.deleteShader(frag);

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const aLoc = gl.getAttribLocation(program, 'a_pos');
        const uLoc = {
          tex: gl.getUniformLocation(program, 'u_tex'),
          useTex: gl.getUniformLocation(program, 'u_useTex'),
          progress: gl.getUniformLocation(program, 'u_progress'),
          time: gl.getUniformLocation(program, 'u_time'),
          res: gl.getUniformLocation(program, 'u_res'),
        };

        let tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        let useTex = 0;
        if (snapshot) {
          try {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, snapshot);
            useTex = 1;
          } catch {
            useTex = 0;
          }
        }
        if (!useTex) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([234, 231, 225, 255]));
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        }

        const render = () => {
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.useProgram(program);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.enableVertexAttribArray(aLoc);
          gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.uniform1i(uLoc.tex, 0);
          gl.uniform1f(uLoc.useTex, useTex);
          gl.uniform1f(uLoc.progress, progress.value);
          gl.uniform1f(uLoc.time, (performance.now() - startedAt) / 1000);
          gl.uniform2f(uLoc.res, canvas.width, canvas.height);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };

        const loop = () => {
          render();
          raf = requestAnimationFrame(loop);
        };
        loop();

        cleanupGl = () => {
          try {
            gl.deleteTexture(tex);
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
          } catch {
            /* context already gone */
          }
          tex = null;
        };
      } catch {
        gl = null;
      }
    }

    if (!gl) {
      ctx2d = canvas.getContext('2d');
      if (ctx2d) {
        const draw = () => {
          const W = cssW;
          const H = cssH;
          const p = progress.value;
          ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx2d.globalCompositeOperation = 'source-over';
          ctx2d.clearRect(0, 0, W, H);

          if (snapshot && snapshot.width > 0 && snapshot.height > 0) {
            const ratio = Math.max(W / snapshot.width, H / snapshot.height);
            const dw = snapshot.width * ratio;
            const dh = snapshot.height * ratio;
            ctx2d.drawImage(snapshot, (W - dw) / 2, (H - dh) / 2, dw, dh);
          } else {
            ctx2d.fillStyle = '#EFEBE4';
            ctx2d.fillRect(0, 0, W, H);
            ctx2d.fillStyle = 'rgba(28,24,20,0.035)';
            for (let i = 0; i < 260; i++) {
              const x = (i * 97.13) % W;
              const y = (i * 53.71) % H;
              ctx2d.fillRect(x, y, 1.5, 1.5);
            }
          }

          // Bottom-right corner burns first and the front expands to the top-left.
          const originX = W;
          const originY = H;
          const maxR = Math.hypot(W, H);
          const r = maxR * p;
          if (r > 0) {
            ctx2d.globalCompositeOperation = 'destination-out';
            const erase = ctx2d.createRadialGradient(originX, originY, Math.max(0, r - 90), originX, originY, r);
            erase.addColorStop(0, 'rgba(0,0,0,1)');
            erase.addColorStop(0.72, 'rgba(0,0,0,1)');
            erase.addColorStop(1, 'rgba(0,0,0,0)');
            ctx2d.fillStyle = erase;
            ctx2d.fillRect(0, 0, W, H);

            ctx2d.globalCompositeOperation = 'source-over';
            const ring = ctx2d.createRadialGradient(originX, originY, Math.max(0, r - 58), originX, originY, r + 8);
            ring.addColorStop(0, 'rgba(255, 180, 70, 0)');
            ring.addColorStop(0.42, 'rgba(255, 118, 22, 0.9)');
            ring.addColorStop(0.68, 'rgba(255, 56, 6, 0.7)');
            ring.addColorStop(1, 'rgba(26, 18, 12, 0)');
            ctx2d.fillStyle = ring;
            ctx2d.fillRect(0, 0, W, H);
            ctx2d.globalCompositeOperation = 'source-over';
          }
        };
        const loop = () => {
          draw();
          raf = requestAnimationFrame(loop);
        };
        loop();
      }
    }

    tween = gsap.to(progress, {
      value: 1,
      duration,
      ease: 'power1.in',
      onComplete: finish,
    });

    return () => {
      cancelAnimationFrame(raf);
      tween?.kill();
      cleanupGl?.();
      ctx2d = null;
    };
  }, [snapshot, duration]);

  return (
    <div id="burn-overlay" className="fixed inset-0 z-[180] cursor-default" aria-hidden="true">
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
