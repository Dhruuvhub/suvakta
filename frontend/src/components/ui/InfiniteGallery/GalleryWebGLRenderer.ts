/**
 * GalleryWebGLRenderer
 *
 * ONE WebGL context — ONE shader program — ONE shared subdivided quad mesh.
 *
 * Every tile is drawn as a 16×16 subdivided rectangle whose vertices are
 * displaced by the SAME continuous dome surface function in the vertex shader.
 * Adjacent tiles share the same surface, so the gap lines between images
 * curve continuously — no independent card rotations.
 */

const SUBDIVISIONS   = 16;
const VERTS_PER_SIDE = SUBDIVISIONS + 1;       // 17
const VERT_COUNT     = VERTS_PER_SIDE ** 2;    // 289
const INDEX_COUNT    = SUBDIVISIONS ** 2 * 6;  // 1 536

// ─── Vertex Shader ─────────────────────────────────────────────────────────────
const VERT = `
precision highp float;

attribute vec2 a_uv;

uniform vec2  u_tileBase;
uniform vec2  u_tileSize;
uniform vec2  u_viewport;
uniform float u_domeR;
uniform float u_persp;
uniform float u_maxDist;

varying vec2  v_uv;
varying float v_brightness;
varying float v_opticalDepth;
varying vec2  v_screenDir;

void main() {
  // 1. World-pixel position of this vertex on the flat grid
  vec2 worldPx = u_tileBase + a_uv * u_tileSize;

  // 2. Pixel offset from the viewport centre
  vec2  ctr = u_viewport * 0.5;
  vec2  off = worldPx - ctr;
  float r   = length(off);
  float rCl = min(r, u_domeR * 0.995);

  // 3. Smooth easing: perfectly flat centre, aggressive edges
  float t       = clamp(r / u_maxDist, 0.0, 1.0);
  float smoothT = t * t * (3.0 - 2.0 * t);

  // 4. Concave dome Z
  float zSph = sqrt(u_domeR * u_domeR - rCl * rCl);
  float z    = (u_domeR - zSph) * smoothT - 600.0;

  // 5. Perspective projection relative to the viewport centre
  float pf     = u_persp / (u_persp - z);
  vec2  projPx = ctr + off * pf;

  // 6. Clip space (WebGL Y is flipped relative to screen Y)
  vec2 clip = projPx / u_viewport * 2.0 - 1.0;
  clip.y    = -clip.y;

  // 7. Depth ordering
  float ndcZ = clamp(-z / 800.0, -1.0, 1.0);

  v_uv         = a_uv;
  v_brightness = 1.0 - smoothT * 0.42;
  
  // Pass depth and direction to fragment shader for post-processing
  v_opticalDepth = smoothT;
  v_screenDir    = r > 0.0001 ? normalize(off) : vec2(0.0);

  gl_Position = vec4(clip, ndcZ, 1.0);
}
`;

// ─── Fragment Shader ───────────────────────────────────────────────────────────
const FRAG = `
precision mediump float;

uniform sampler2D u_sampler;
uniform float     u_hasTexture;
uniform float     u_blurMax;
uniform float     u_caMax;
uniform vec2      u_uvScale;
uniform vec2      u_uvOffset;

varying vec2  v_uv;
varying float v_brightness;
varying float v_opticalDepth;
varying vec2  v_screenDir;

void main() {
  // Rounded corner SDF (~12 px radius for a 220x165 tile)
  const float cr = 0.055;
  vec2  d        = max(abs(v_uv - 0.5) - (0.5 - cr), 0.0);
  if (length(d) > cr) discard;

  if (u_hasTexture < 0.5) {
    gl_FragColor = vec4(vec3(0.085) * v_brightness, 1.0);
    return;
  }

  // Optical depth (0 at center, 1 at edge)
  float depth = clamp(v_opticalDepth, 0.0, 1.0);
  // Edge mask starting at 45% falloff
  float edge  = smoothstep(0.45, 1.0, depth);

  // Lens optical parameters
  float blurRadius = edge * u_blurMax; 
  float caStrength = edge * u_caMax; 
  vec2  caOffset   = v_screenDir * caStrength;

  // 9-tap lightweight depth-of-field blur
  vec2 offsets[9];
  offsets[0] = vec2(0.0, 0.0);
  offsets[1] = vec2(1.0, 0.0);
  offsets[2] = vec2(-1.0, 0.0);
  offsets[3] = vec2(0.0, 1.0);
  offsets[4] = vec2(0.0, -1.0);
  offsets[5] = vec2(0.707, 0.707);
  offsets[6] = vec2(-0.707, 0.707);
  offsets[7] = vec2(0.707, -0.707);
  offsets[8] = vec2(-0.707, -0.707);

  float r = 0.0, g = 0.0, b = 0.0;
  float totalWeight = 0.0;

  for(int i = 0; i < 9; i++) {
     vec2 sampleUv = (v_uv + offsets[i] * blurRadius) * u_uvScale + u_uvOffset;
     
     // Sample the full color textures at the shifted CA offsets
     vec3 colorR = texture2D(u_sampler, sampleUv + caOffset).rgb;
     vec3 colorG = texture2D(u_sampler, sampleUv).rgb;
     vec3 colorB = texture2D(u_sampler, sampleUv - caOffset).rgb;
     
     // Convert each sample to grayscale luminosity
     float sr = dot(colorR, vec3(0.299, 0.587, 0.114));
     float sg = dot(colorG, vec3(0.299, 0.587, 0.114));
     float sb = dot(colorB, vec3(0.299, 0.587, 0.114));
     
     float w = (i == 0) ? 4.0 : 1.0; // center weighted
     r += sr * w;
     g += sg * w;
     b += sb * w;
     totalWeight += w;
  }
  
  r /= totalWeight;
  g /= totalWeight;
  b /= totalWeight;

  // Vignette (up to 12% darkening at edges)
  float vignette = 1.0 - (edge * 0.12);

  // Apply base brightness (from spherical dome) + vignette
  vec3 finalColor = vec3(r, g, b) * vignette * v_brightness;

  gl_FragColor = vec4(finalColor, 1.0);
}
`;

// ─── Helpers ───────────────────────────────────────────────────────────────────
function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    throw new Error('Shader compile: ' + gl.getShaderInfoLog(s));
  return s;
}

function buildProgram(gl: WebGLRenderingContext): WebGLProgram {
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER,   VERT));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error('Program link: ' + gl.getProgramInfoLog(p));
  return p;
}

// ─── Public Types ──────────────────────────────────────────────────────────────
export interface TileRenderData {
  /** Top-left world-pixel X (col * STRIDE_X + wrapOffsetX + panX) */
  screenX:  number;
  /** Top-left world-pixel Y (row * STRIDE_Y + wrapOffsetY + panY) */
  screenY:  number;
  /** Image URL for texture lookup */
  imageSrc: string;
}

// ─── Renderer ─────────────────────────────────────────────────────────────────
export class GalleryWebGLRenderer {
  private gl:   WebGLRenderingContext;
  private prog: WebGLProgram;

  private uvBuf:  WebGLBuffer;
  private idxBuf: WebGLBuffer;

  private texCache:    Map<string, { tex: WebGLTexture, w: number, h: number } | null> = new Map();
  private placeholder: WebGLTexture;

  private aUV:         number;
  private uTileBase:   WebGLUniformLocation;
  private uTileSize:   WebGLUniformLocation;
  private uViewport:   WebGLUniformLocation;
  private uDomeR:      WebGLUniformLocation;
  private uPersp:      WebGLUniformLocation;
  private uMaxDist:    WebGLUniformLocation;
  private uSampler:    WebGLUniformLocation;
  private uHasTexture: WebGLUniformLocation;
  private uBlurMax:    WebGLUniformLocation;
  private uCaMax:      WebGLUniformLocation;
  private uUvScale:    WebGLUniformLocation;
  private uUvOffset:   WebGLUniformLocation;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      depth: true,
      powerPreference: 'high-performance',
    });
    if (!gl) throw new Error('WebGL not supported');
    this.gl = gl;

    this.prog = buildProgram(gl);
    gl.useProgram(this.prog);

    const u = (n: string) => gl.getUniformLocation(this.prog, n)!;
    this.aUV         = gl.getAttribLocation(this.prog, 'a_uv');
    this.uTileBase   = u('u_tileBase');
    this.uTileSize   = u('u_tileSize');
    this.uViewport   = u('u_viewport');
    this.uDomeR      = u('u_domeR');
    this.uPersp      = u('u_persp');
    this.uMaxDist    = u('u_maxDist');
    this.uSampler    = u('u_sampler');
    this.uHasTexture = u('u_hasTexture');
    this.uBlurMax    = u('u_blurMax');
    this.uCaMax      = u('u_caMax');
    this.uUvScale    = u('u_uvScale');
    this.uUvOffset   = u('u_uvOffset');

    // ── UV buffer (17×17 = 289 vertices) ────────────────────────────────────
    const uvData = new Float32Array(VERT_COUNT * 2);
    let vi = 0;
    for (let row = 0; row < VERTS_PER_SIDE; row++) {
      for (let col = 0; col < VERTS_PER_SIDE; col++) {
        uvData[vi++] = col / SUBDIVISIONS;
        uvData[vi++] = row / SUBDIVISIONS;
      }
    }
    this.uvBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uvData, gl.STATIC_DRAW);

    // ── Index buffer (1 536 indices) ─────────────────────────────────────────
    const idxData = new Uint16Array(INDEX_COUNT);
    let ii = 0;
    for (let row = 0; row < SUBDIVISIONS; row++) {
      for (let col = 0; col < SUBDIVISIONS; col++) {
        const tl = row * VERTS_PER_SIDE + col;
        const tr = tl + 1;
        const bl = tl + VERTS_PER_SIDE;
        const br = bl + 1;
        idxData[ii++] = tl; idxData[ii++] = bl; idxData[ii++] = tr;
        idxData[ii++] = tr; idxData[ii++] = bl; idxData[ii++] = br;
      }
    }
    this.idxBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idxData, gl.STATIC_DRAW);

    // ── Placeholder texture (dark grey 2×2) ──────────────────────────────────
    this.placeholder = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.placeholder);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE,
      new Uint8Array([22,22,22,255, 22,22,22,255, 22,22,22,255, 22,22,22,255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    // ── WebGL state ───────────────────────────────────────────────────────────
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0.035, 0.035, 0.035, 1.0); // #090909

    // Bind shared buffers once — they never change between draw calls
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuf);
    gl.enableVertexAttribArray(this.aUV);
    gl.vertexAttribPointer(this.aUV, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idxBuf);
  }

  /** Begin async loading a texture. Placeholder shown until ready. */
  loadTexture(src: string, onReady: () => void): void {
    if (this.texCache.has(src)) return;
    this.texCache.set(src, null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!this.texCache.has(src)) return;
      const gl  = this.gl;
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      // CLAMP_TO_EDGE required for non-power-of-two textures
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      this.texCache.set(src, { tex, w: img.width, h: img.height });
      onReady();
    };
    img.src = src;
  }

  /** Render one complete frame. Call this every tick from the GSAP ticker. */
  drawFrame(
    tiles:   TileRenderData[],
    tileW:   number,
    tileH:   number,
    vpW:     number,
    vpH:     number,
    domeR:   number,
    persp:   number,
    maxDist: number,
    blurMax: number,
    caMax:   number
  ): void {
    const gl = this.gl;

    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // Frame-level uniforms — constant for all tiles this frame
    gl.uniform2f(this.uViewport, vpW, vpH);
    gl.uniform2f(this.uTileSize, tileW, tileH);
    gl.uniform1f(this.uDomeR,    domeR);
    gl.uniform1f(this.uPersp,    persp);
    gl.uniform1f(this.uMaxDist,  maxDist);
    gl.uniform1f(this.uBlurMax,  blurMax);
    gl.uniform1f(this.uCaMax,    caMax);
    gl.uniform1i(this.uSampler,  0);
    gl.activeTexture(gl.TEXTURE0);

    for (const tile of tiles) {
      gl.uniform2f(this.uTileBase, tile.screenX, tile.screenY);

      const cached = this.texCache.get(tile.imageSrc) ?? null;
      if (cached) {
        gl.bindTexture(gl.TEXTURE_2D, cached.tex);
        gl.uniform1f(this.uHasTexture, 1.0);
        const imgAspect = cached.w / cached.h;
        const tileAspect = tileW / tileH;
        let scaleX = 1.0;
        let scaleY = 1.0;
        if (imgAspect > tileAspect) scaleX = tileAspect / imgAspect;
        else scaleY = imgAspect / tileAspect;
        gl.uniform2f(this.uUvScale, scaleX, scaleY);
        gl.uniform2f(this.uUvOffset, (1.0 - scaleX) / 2.0, (1.0 - scaleY) / 2.0);
      } else {
        gl.bindTexture(gl.TEXTURE_2D, this.placeholder);
        gl.uniform1f(this.uHasTexture, 0.0);
        gl.uniform2f(this.uUvScale, 1.0, 1.0);
        gl.uniform2f(this.uUvOffset, 0.0, 0.0);
      }

      gl.drawElements(gl.TRIANGLES, INDEX_COUNT, gl.UNSIGNED_SHORT, 0);
    }
  }

  /** Call when the container element resizes. */
  resize(cssW: number, cssH: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, cssW < 1024 ? 1.5 : 2);
    const canvas = this.gl.canvas as HTMLCanvasElement;
    canvas.width  = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }

  /** Release all GPU resources. */
  destroy(): void {
    const gl = this.gl;
    for (const cached of this.texCache.values()) {
      if (cached) gl.deleteTexture(cached.tex);
    }
    this.texCache.clear();
    gl.deleteTexture(this.placeholder);
    gl.deleteBuffer(this.uvBuf);
    gl.deleteBuffer(this.idxBuf);
    gl.deleteProgram(this.prog);
  }
}
