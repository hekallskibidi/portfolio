/** WebGL on a real graphics card, or null. Some browsers offer one that the processor imitates, without saying so, and that freezes the page for seconds. */
export function card(el: HTMLCanvasElement, options: WebGLContextAttributes) {
  const gl = el.getContext('webgl2', { ...options, failIfMajorPerformanceCaveat: true }), info = gl?.getExtension('WEBGL_debug_renderer_info');
  return gl && !/swiftshader|llvmpipe|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) ? gl : null;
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
