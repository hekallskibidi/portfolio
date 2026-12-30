/** WebGL on a real graphics card, or null. Some browsers offer one that the processor imitates, without saying so, and that freezes the page for seconds. */
export function card(el: HTMLCanvasElement, options: WebGLContextAttributes) {
  const gl = el.getContext('webgl2', { ...options, failIfMajorPerformanceCaveat: true }), info = gl?.getExtension('WEBGL_debug_renderer_info');
  return gl && !/swiftshader|llvmpipe|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) ? gl : null;
}

const jobs: (() => void)[] = [];
let busy = false;
function next() {
  const d = document.documentElement.dataset;
  if (!jobs.length) { busy = false; delete d.later; return; }
  if (d.load === 'on' && !d.turned) return addEventListener('turned', next, { once: true });
  jobs.shift()!(); setTimeout(next, 30);
}
/** Setting up a graphics card stops every moving thing on the page for a moment. So it waits until the wheel of greetings has stopped (components/Preloader.tsx), one at a time.
    Use it as the return value of an effect: it cancels the job, or cleans up after it. */
export function later(job: () => void | (() => void)) {
  let gone = false, end: void | (() => void);
  jobs.push(() => { if (!gone) end = job(); });
  if (!busy) { busy = true; document.documentElement.dataset.later = 'on'; setTimeout(next); }
  return () => { gone = true; end?.(); };
}

/** Compiles one WebGL program. Returns null when the graphics card refuses it. */
export function build(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const places: Record<string, WebGLUniformLocation | null> = {};
  return { program, at: (name: string) => (places[name] ??= gl.getUniformLocation(program, name)) };
}
