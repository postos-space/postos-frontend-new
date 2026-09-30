/**
 * Draws moving footage through a two-screen halftone: bright areas become a
 * dot screen, dark areas a zig-zag line screen over a flat ground colour.
 *
 * Two passes keep it cheap enough for a laptop GPU:
 *   1. "scene"   — one texel per halftone cell: the luminance of the footage
 *                  (a <video> if one is attached, otherwise procedural noise).
 *   2. "screen"  — full resolution: reads that tiny texture and draws dots or
 *                  lines per pixel.
 * The expensive noise therefore runs ~30x fewer times than the pixel count.
 */

export type RGB = readonly [number, number, number]

export type Palette = {
  /** Flat ground behind the line screen. */
  ground: RGB
  /** Zig-zag lines in the dark areas. */
  line: RGB
  /** Dots in the bright areas. */
  dot: RGB
}

export type Frame = {
  /** Seconds since start; drives motion, never wraps. */
  time: number
  palette: Palette
  /** Scene seeds to cross-fade between, and how far along that fade is (0..1). */
  seedFrom: number
  seedTo: number
  blend: number
}

export type HalftoneRenderer = {
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void
  render: (frame: Frame) => void
  setVideo: (video: HTMLVideoElement | null) => void
  dispose: () => void
}

/** Size of one halftone cell in CSS pixels. */
const CELL_CSS = 5.5

const VERTEX = /* glsl */ `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`

const SCENE = /* glsl */ `
precision highp float;

uniform vec2 u_cellOverRes;   // cell size / canvas size: maps a texel to canvas uv
uniform vec2 u_aspect;        // (w / h, 1)
uniform float u_time;
uniform float u_seedFrom;
uniform float u_seedTo;
uniform float u_blend;
uniform sampler2D u_video;
uniform float u_hasVideo;
uniform vec2 u_cover;         // object-fit: cover scale for the video

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

// A large, slowly morphing "subject" near the centre with drifting texture
// around it: reads as footage rather than wallpaper.
float field(vec2 uv, float seed) {
  vec2 p = (uv - 0.5) * u_aspect * 2.1 + seed * 7.13;
  float t = u_time * 0.055;
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  float n = fbm(p + 1.9 * q + vec2(t * 0.8, -t * 0.45));
  vec2 c = (uv - vec2(0.48, 0.56)) * u_aspect;
  n += 0.26 * (1.0 - smoothstep(0.08, 0.5, length(c))) - 0.1;
  return smoothstep(0.3, 0.74, n);
}

void main() {
  vec2 uv = gl_FragCoord.xy * u_cellOverRes;
  float lum;
  if (u_hasVideo > 0.5) {
    vec2 vuv = (uv - 0.5) * u_cover + 0.5;
    vuv.y = 1.0 - vuv.y;
    vec3 c = texture2D(u_video, vuv).rgb;
    lum = smoothstep(0.08, 0.9, dot(c, vec3(0.299, 0.587, 0.114)));
  } else {
    lum = mix(field(uv, u_seedFrom), field(uv, u_seedTo), u_blend);
  }
  gl_FragColor = vec4(vec3(lum), 1.0);
}
`

const SCREEN = /* glsl */ `
precision highp float;

uniform float u_cell;         // cell size in device pixels
uniform vec2 u_grid;          // scene texture size in texels
uniform sampler2D u_scene;
uniform float u_time;
uniform vec3 u_ground;
uniform vec3 u_line;
uniform vec3 u_dot;

float lumAt(vec2 cellCoord) {
  return texture2D(u_scene, cellCoord / u_grid).r;
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 g = px / u_cell;               // position in cell units
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float aa = 1.0 / u_cell;            // one device pixel, in cell units

  float cellLum = lumAt(id + 0.5);    // one value per cell: crisp dots
  float lum = lumAt(g);               // interpolated: smooth line weights

  // Dot screen for the bright subject.
  float r = mix(0.14, 0.43, cellLum);
  float dots = 1.0 - smoothstep(r - aa, r + aa, length(f));

  // Zig-zag line screen for everything else. The wave only uses continuous
  // coordinates so lines never tear at cell edges.
  float wave = sin(g.x * 2.7 + u_time * 2.4) * 0.19
             + sin(g.x * 0.33 + g.y * 0.12 - u_time * 0.5) * 0.24;
  float d = abs(fract(g.y + wave) - 0.5);
  float w = mix(0.035, 0.2, smoothstep(0.03, 0.45, lum));
  float lines = (1.0 - smoothstep(w - aa, w + aa, d)) * smoothstep(0.02, 0.18, lum);

  float subject = smoothstep(0.44, 0.56, cellLum);
  vec3 outside = mix(u_ground, u_line, lines);
  vec3 inside = mix(mix(u_ground, u_line, 0.6), u_dot, dots);
  vec3 col = mix(outside, inside, subject);

  // A whisper of film grain so flat areas are not dead.
  float grain = fract(sin(dot(px + fract(u_time) * 97.0, vec2(12.9898, 78.233))) * 43758.5453);
  col += (grain - 0.5) * 0.035;

  gl_FragColor = vec4(col, 1.0);
}
`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`Shader compile failed: ${log}`)
  }
  return shader
}

function program(gl: WebGLRenderingContext, fragment: string) {
  const p = gl.createProgram()!
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fragment))
  gl.bindAttribLocation(p, 0, "a_pos")
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(`Program link failed: ${gl.getProgramInfoLog(p)}`)
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>()
  return {
    handle: p,
    u(name: string) {
      if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(p, name))
      return uniforms.get(name)!
    },
  }
}

function texture(gl: WebGLRenderingContext) {
  const t = gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D, t)
  // Non-power-of-two sizes in WebGL1 need clamp + no mipmaps.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  return t
}

/** Returns null when WebGL is unavailable; callers fall back to a flat fill. */
export function createHalftoneRenderer(canvas: HTMLCanvasElement): HalftoneRenderer | null {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    premultipliedAlpha: false,
    // Keeps the last frame on screen while paused and lets screenshots see it.
    preserveDrawingBuffer: true,
    powerPreference: "low-power",
  })
  if (!gl) return null

  let scene: ReturnType<typeof program>
  let screen: ReturnType<typeof program>
  try {
    scene = program(gl, SCENE)
    screen = program(gl, SCREEN)
  } catch (error) {
    console.warn(error)
    return null
  }

  // One full-screen triangle pair shared by both passes.
  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const sceneTex = texture(gl)
  const videoTex = texture(gl)
  const fbo = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)

  let width = 1
  let height = 1
  let cell = CELL_CSS
  let gridW = 1
  let gridH = 1
  let video: HTMLVideoElement | null = null

  return {
    resize(cssWidth, cssHeight, dpr) {
      width = Math.max(1, Math.round(cssWidth * dpr))
      height = Math.max(1, Math.round(cssHeight * dpr))
      canvas.width = width
      canvas.height = height
      cell = CELL_CSS * dpr
      gridW = Math.ceil(width / cell) + 1
      gridH = Math.ceil(height / cell) + 1
      gl.bindTexture(gl.TEXTURE_2D, sceneTex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gridW, gridH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    },

    setVideo(next) {
      video = next
    },

    render(frame) {
      const hasVideo = !!video && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0

      // Pass 1: footage luminance, one texel per cell.
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.viewport(0, 0, gridW, gridH)
      gl.useProgram(scene.handle)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, videoTex)
      if (hasVideo) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video!)
        const canvasAspect = width / height
        const videoAspect = video!.videoWidth / video!.videoHeight
        const cover: [number, number] =
          videoAspect > canvasAspect ? [canvasAspect / videoAspect, 1] : [1, videoAspect / canvasAspect]
        gl.uniform2f(scene.u("u_cover"), cover[0], cover[1])
      }
      gl.uniform1i(scene.u("u_video"), 0)
      gl.uniform1f(scene.u("u_hasVideo"), hasVideo ? 1 : 0)
      gl.uniform2f(scene.u("u_cellOverRes"), cell / width, cell / height)
      gl.uniform2f(scene.u("u_aspect"), width / height, 1)
      gl.uniform1f(scene.u("u_time"), frame.time)
      gl.uniform1f(scene.u("u_seedFrom"), frame.seedFrom)
      gl.uniform1f(scene.u("u_seedTo"), frame.seedTo)
      gl.uniform1f(scene.u("u_blend"), frame.blend)
      gl.drawArrays(gl.TRIANGLES, 0, 6)

      // Pass 2: the halftone screen at full resolution.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, width, height)
      gl.useProgram(screen.handle)
      gl.bindTexture(gl.TEXTURE_2D, sceneTex)
      gl.uniform1i(screen.u("u_scene"), 0)
      gl.uniform1f(screen.u("u_cell"), cell)
      gl.uniform2f(screen.u("u_grid"), gridW, gridH)
      gl.uniform1f(screen.u("u_time"), frame.time)
      gl.uniform3fv(screen.u("u_ground"), frame.palette.ground)
      gl.uniform3fv(screen.u("u_line"), frame.palette.line)
      gl.uniform3fv(screen.u("u_dot"), frame.palette.dot)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
    },

    dispose() {
      gl.deleteTexture(sceneTex)
      gl.deleteTexture(videoTex)
      gl.deleteFramebuffer(fbo)
      gl.deleteBuffer(quad)
      gl.deleteProgram(scene.handle)
      gl.deleteProgram(screen.handle)
    },
  }
}
