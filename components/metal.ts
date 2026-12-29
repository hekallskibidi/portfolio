import type { Solid } from './shapes';

export const SOLID = `#version 300 es
in vec3 place, facing; in vec4 paint;
uniform mat3 turn; uniform vec3 move; uniform vec2 page;
out vec3 n, eye; out vec4 col;
void main() {
  vec3 p = turn * place + move; float k = 1500. / (1500. - p.z); vec2 mid = page / 2.;
  n = turn * facing; col = paint; eye = vec3((mid - p.xy) / 2200. - (turn * place).xy / length(turn[0]) * .45, 1.); // flat faces need a changing view, or they reflect one colour
  vec2 s = (mid + (p.xy - mid) * k) / page * 2. - 1.;
  gl_Position = vec4(s.x, -s.y, -p.z / 1500., 1.);
}`;
// Metal only looks like metal when it has something to reflect, so the lamps of a photo studio are worked out here.
export const STUDIO = `vec3 studio(vec3 d) {
  float up = -d.y;
  vec3 c = mix(vec3(.008, .014, .009), vec3(.2, .19, .17), smoothstep(-.6, 1., up));
  c += vec3(1., .94, .84) * .85 * smoothstep(.45, 1., d.z) * smoothstep(-.55, .5, up + d.x * -.35);
  c += vec3(1., .95, .86) * 2.4 * smoothstep(.36, .6, up) * smoothstep(1., .78, up);
  c += vec3(1., .96, .9) * 1.6 * smoothstep(.16, .03, abs(d.x + .7) - .05) * smoothstep(-.8, -.1, up);
  c += vec3(.3, .15, .13) * smoothstep(.22, 0., abs(d.x - .88) - .02) * smoothstep(-.9, .1, up);
  c += vec3(.015, .11, .035) * smoothstep(-.3, -1., up);
  return c;
}`;
export const METAL = `#version 300 es
precision highp float;
in vec3 n, eye; in vec4 col; out vec4 o;
${STUDIO}
void main() {
  vec3 N = normalize(n), E = normalize(eye), R = reflect(-E, N);
  float edge = pow(1. - max(dot(N, E), 0.), 5.), day = max(dot(N, normalize(vec3(-.45, -.7, .6))), 0.);
  vec3 seen = studio(R), c = mix(col.rgb * (.1 + .95 * day) + seen * (.05 + .6 * edge), seen * mix(col.rgb, vec3(1.), edge) + col.rgb * .06, col.a);
  c = c / (1. + c * .3);
  o = vec4(pow(c, vec3(1. / 2.2)), 1.);
}`;

export type M = number[]; // 3 by 3, column after column
export const times = (a: M, b: M): M => [0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2]));
export const rx = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };
export const ry = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
export const rz = (a: number): M => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };

/** Puts one solid on the graphics card. */
export function upload(g: WebGL2RenderingContext, program: WebGLProgram, solid: Solid) {
  const vao = g.createVertexArray(); g.bindVertexArray(vao);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(solid), g.STATIC_DRAW);
  for (const [name, size, start] of [['place', 3, 0], ['facing', 3, 3], ['paint', 4, 6]] as const) {
    const at = g.getAttribLocation(program, name);
    g.enableVertexAttribArray(at); g.vertexAttribPointer(at, size, g.FLOAT, false, 40, start * 4);
  }
  return { vao, n: solid.length / 10 };
}
