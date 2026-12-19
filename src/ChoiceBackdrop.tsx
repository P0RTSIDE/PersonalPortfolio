import { useEffect, useRef } from "react";

/**
 * Fractal-noise field adapted from EffectCraft's fractal noise effect:
 * stacked octaves and a light domain warp, with one thin Julia boundary
 * kept to the edges of the screen and evolved slowly.
 * Copyright (c) 2026 ArtCraft Team and the EffectCraft contributors
 * MIT License: https://github.com/storytold/effectcraft
 */

const VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec2 wander(float t, float seed) {
  return vec2(
    valueNoise(vec2(t * 0.045, seed)) * 2.0 - 1.0,
    valueNoise(vec2(t * 0.038, seed + 4.7)) * 2.0 - 1.0
  );
}

float fractal(vec2 p, float t) {
  float sum = 0.0;
  float amp = 0.55;
  float norm = 0.0;
  float angle = 0.0;
  vec2 flow = wander(t, 1.3) * 0.7;
  vec2 flow2 = wander(t, 6.8) * 0.55;
  float warpAmt = 0.55 + 0.28 * wander(t, 3.4).x;
  for (int i = 0; i < 5; i++) {
    float c = cos(angle);
    float s = sin(angle);
    vec2 q = vec2(p.x * c + p.y * s, -p.x * s + p.y * c);
    float warp = valueNoise(q * 0.5 + vec2(3.1, 5.7) + flow2) - 0.5;
    float n = valueNoise(q + flow + warp * warpAmt);
    sum += n * amp;
    norm += amp;
    amp *= 0.52;
    p *= 2.05;
    angle += 0.55;
    flow *= 1.15;
  }
  return sum / max(norm, 0.001);
}

float juliaDistance(vec2 z, vec2 c) {
  vec2 dz = vec2(1.0, 0.0);
  float escaped = 0.0;
  for (int i = 0; i < 40; i++) {
    dz = 2.0 * vec2(z.x * dz.x - z.y * dz.y, z.x * dz.y + z.y * dz.x);
    z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
    if (dot(z, z) > 16.0) {
      escaped = 1.0;
      break;
    }
  }
  float r = length(z);
  float dist = 0.5 * r * log(max(r, 1.0001)) / max(length(dz), 0.0001);
  return mix(1.0, dist, escaped);
}

float hardLine(float dist, float width) {
  return 1.0 - smoothstep(width * 0.12, width * 0.72, dist);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = uv;
  p.x *= uRes.x / max(uRes.y, 1.0);
  float n = fractal(p * 1.7, uTime);
  float ridge = 1.0 - abs(n * 2.0 - 1.0);
  vec3 base = vec3(0.07, 0.082, 0.095);
  vec3 mist = vec3(0.17, 0.25, 0.2);
  vec3 col = mix(base, mist, smoothstep(0.28, 0.78, n));
  col += vec3(0.05, 0.09, 0.06) * ridge * 0.22;

  float t = uTime;
  float aspect = uRes.x / max(uRes.y, 1.0);
  vec2 shift = wander(t, 2.2);
  vec2 pan = wander(t, 5.6) * 0.035;
  float scale = 1.38 + shift.x * 0.05;
  vec2 z = (p - vec2(0.5 * aspect, 0.5) - pan) * scale;
  vec2 c = vec2(-0.78, 0.15) + shift * vec2(0.028, 0.02);
  float pix = scale / max(uRes.y, 1.0);
  float line = hardLine(juliaDistance(z, c), pix * 1.15);

  vec2 edge = abs(uv - 0.5) * 2.0;
  float rim = max(edge.x, edge.y);
  float edgeMask = smoothstep(0.28, 0.96, rim);
  edgeMask = edgeMask * edgeMask * (3.0 - 2.0 * edgeMask);
  col += vec3(0.46, 0.62, 0.5) * line * edgeMask * 0.5;

  float pit = smoothstep(0.02, 0.78, length((uv - 0.5) * vec2(1.05, 1.0)));
  pit = pit * pit * (3.0 - 2.0 * pit);
  col *= mix(0.88, 1.0, pit);
  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function ChoiceBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    const draw = (now: number) => {
      resize();
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduce ? 0 : (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reduce) frame = window.requestAnimationFrame(draw);
    };

    window.addEventListener("resize", resize);
    draw(start);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buffer);
    };
  }, []);

  return <canvas ref={canvasRef} className="view-choice-bg" aria-hidden />;
}
