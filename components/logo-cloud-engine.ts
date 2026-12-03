import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Group,
  Matrix4,
  PerspectiveCamera,
  Plane,
  Points,
  Ray,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";

export type LogoCloudOptions = {
  /** Transparent image of the mark; its premultiplied brightness is the particle density. */
  src: string;
  /** Particles at full quality; fewer are drawn if the device can't keep up. */
  count: number;
  /** Element the mark fills, centred and contained, at `fill` of its height. */
  frame: HTMLElement;
  fill: number;
  /** Element whose pointer movement stirs the fluid. */
  pointerTarget: HTMLElement;
  maxPixelRatio?: number;
  /** Called once the cloud has drawn its first frame. */
  onReady?: () => void;
};

/** Feel of the cloud, in world units where the mark is 3.1 tall. */
export const DEFAULT_TUNING = {
  // How fast the simulation runs against the clock. The pointer's push is converted, so this
  // changes how quickly the mark swirls and re-forms, not how far a swipe throws it.
  speed: 1.3,
  // Fluid. The pointer drags a narrow band of it, and few pressure iterations keep the solve
  // local: the push dies off within a short distance instead of moving the whole field.
  splatRadius: 0.26,
  splatForce: 0.55,
  pressureIterations: 4,
  vorticity: 2.2,
  fluidDecay: 2.4, // per second
  // Particles fall home under a softened inverse-square pull, so a flung particle slows as it
  // climbs away, arcs over, and whips back through home fast: Kepler orbits that decay.
  gravity: 5,
  softening: 0.4, // inside this radius the pull eases off linearly instead of spiking
  tether: 0.5, // a linear pull on top, so nothing flung hard strays too far
  drag: 0.6, // everywhere, per second
  // Extra drag near home bleeds energy on each close pass, so every loop comes back smaller.
  captureDrag: 6,
  captureRadius: 0.16,
  // Curl bends straight returns into loops; each particle turns its own way, at its own rate.
  curl: 2.5,
  // A push agitates a particle; agitation fades at this rate per second. Curl needs agitation,
  // and calming drag takes over as it fades, so stray orbits die out wherever they are.
  calmRate: 1.1,
  calmDrag: 1.6,
  // The flow can speed a particle up along it, never hold it back: particles slip, then coast.
  push: 14,
  lift: 0.12, // how far stirring throws particles out of the mark's plane
  poke: 5, // a resting pointer parts the particles under it, like a fingertip
};
export type LogoCloudTuning = typeof DEFAULT_TUNING;

const MARK_HALF_HEIGHT = 1.55;
// Raster the image is sampled from; drawing it small averages its dots into a density.
const SAMPLE_HEIGHT = 160;
const DENSITY_GAMMA = 1.15;
const DENSITY_FLOOR = 0.01;

const FOV = 35;
const TAN_HALF_FOV = Math.tan((FOV * Math.PI) / 360);

// Fluid grid: a coarse square centred on the mark, wide enough for anything flung off it.
const GRID = 48;
const FLUID_HALF = 3.6;
const CELL = (FLUID_HALF * 2) / GRID;
const MAX_POINTER_SPEED = 14;
const POKE_RADIUS = 0.32;
// Radians each particle reads the flow askew by, so the cloud scatters instead of shearing.
const SCATTER = 0.35;

// Adaptive quality: if a frame's simulation runs over budget, draw fewer particles.
const SIM_BUDGET_MS = 4;
const MIN_PARTICLES = 2500;
const SETTLED_EPSILON = 0.0015;

const PARALLAX_X = 0.16;
const PARALLAX_Y = 0.22;

// Light one dot adds to the screen, per unit colour and per square pixel of its size: the
// integral of the fragment shader's falloff over the sprite, π/4 · ∫₀¹ disc(t) dt.
const DOT_ENERGY = (Math.PI / 4) * ((0.85 * (1 - Math.exp(-5))) / 5 + 0.15 / 2);
// Measured against the static image, for what the model above leaves out (overlap clipping).
const BRIGHTNESS_CALIBRATION = 1.025;

const vertexShader = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSeed;
  uniform float uTime;
  uniform float uSize;
  uniform float uDistance;
  uniform float uGain;
  varying vec3 vColor;

  void main() {
    // A faint shimmer, so the mark breathes even at rest.
    float phase = aSeed * 61.0;
    vec3 shimmer = 0.004 * vec3(
      sin(uTime * (0.9 + aSeed) + phase),
      cos(uTime * (1.1 + aSeed * 0.7) + phase * 1.3),
      0.0
    );
    vec4 mv = modelViewMatrix * vec4(position + shimmer, 1.0);
    // Particles keep their colour wherever they are flung. Smaller dots are brighter, so every
    // dot adds the same light whatever its size.
    float scale = 0.55 + aSeed * 0.9;
    vColor = aColor * (uGain / (scale * scale));

    gl_PointSize = uSize * scale * (uDistance / -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;

// Premultiplied output, added onto a transparent canvas so the page shows through.
const fragmentShader = /* glsl */ `
  varying vec3 vColor;

  void main() {
    // A bright core in a soft halo, so neighbouring dots glow together like the printed mark.
    vec2 offset = gl_PointCoord - 0.5;
    float r2 = dot(offset, offset) * 4.0;
    if (r2 >= 1.0) discard;
    float disc = exp(-r2 * 5.0) * 0.85 + (1.0 - r2) * 0.15;
    vec3 color = vColor * disc;
    gl_FragColor = vec4(color, max(color.r, max(color.g, color.b)));
  }
`;

export function createLogoCloud(canvas: HTMLCanvasElement, options: LogoCloudOptions) {
  const { src, frame, fill, pointerTarget, onReady } = options;
  const maxPixelRatio = options.maxPixelRatio ?? 1.5;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return { dispose() {} };
  }
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  const group = new Group();
  scene.add(group);

  // In development the live tuning is on `window.__logoCloud`, to adjust from the console.
  const tuning: LogoCloudTuning = { ...DEFAULT_TUNING };
  const devWindow = window as typeof window & { __logoCloud?: LogoCloudTuning };
  if (process.env.NODE_ENV !== "production") devWindow.__logoCloud = tuning;

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: 1 },
      uGain: { value: 1 },
      uDistance: { value: 10 },
    },
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
  });

  // Fluid state, cell (i, j) at index j * GRID + i.
  const cells = GRID * GRID;
  let u = new Float32Array(cells);
  let v = new Float32Array(cells);
  let u0 = new Float32Array(cells);
  let v0 = new Float32Array(cells);
  const pressure = new Float32Array(cells);
  const divergence = new Float32Array(cells);
  const vorticity = new Float32Array(cells);

  // Particle state, filled once the image has loaded. Particles are in random order, so any
  // prefix of them is an even sample of the mark: dropping quality just shortens the prefix.
  let particles = 0;
  let active = 0;
  let position = new Float32Array(0);
  let velocity = new Float32Array(0);
  let home = new Float32Array(0);
  let mass = new Float32Array(0);
  let curlRate = new Float32Array(0);
  let push = new Float32Array(0);
  let turnCos = new Float32Array(0);
  let turnSin = new Float32Array(0);
  let lift = new Float32Array(0);
  let agitation = new Float32Array(0);
  let geometry: BufferGeometry | null = null;
  let positionAttribute: BufferAttribute | null = null;

  const pointer = {
    clientX: 0,
    clientY: 0,
    present: false,
    moved: false,
    tracking: false,
    near: false,
    x: 0,
    y: 0,
    previousX: 0,
    previousY: 0,
    vx: 0,
    vy: 0,
    ndcX: 0,
    ndcY: 0,
  };
  const ray = new Ray();
  const plane = new Plane();
  const hit = new Vector3();
  const inverse = new Matrix4();
  const normal = new Vector3();

  let width = 1;
  let height = 1;
  let pixelRatio = 1;
  let baseSize = 1;
  let rasterPixelArea = 1;
  let time = 0;
  let last = 0;
  let frameId = 0;
  let running = false;
  let onScreen = false;
  let fluidActive = false;
  let settled = true;
  let idleFrame = 0;
  let simCost = 0;
  let simSamples = 0;
  let readied = false;
  let disposed = false;

  // ---------- sampling ----------

  const build = (image: HTMLImageElement) => {
    const aspect = image.naturalWidth / image.naturalHeight;
    const rasterWidth = Math.round(SAMPLE_HEIGHT * aspect);
    const rasterHeight = SAMPLE_HEIGHT;
    const raster = document.createElement("canvas");
    raster.width = rasterWidth;
    raster.height = rasterHeight;
    const context = raster.getContext("2d", { willReadFrequently: true });
    if (!context) return false;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, rasterWidth, rasterHeight);
    const { data } = context.getImageData(0, 0, rasterWidth, rasterHeight);

    // Brightness as the mark appears on black: colour times coverage.
    const pixels = rasterWidth * rasterHeight;
    const brightness = new Float32Array(pixels);
    let peak = 0;
    for (let index = 0; index < pixels; index++) {
      const o = index * 4;
      const alpha = data[o + 3] / 255;
      const value = ((0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]) / 255) * alpha;
      brightness[index] = value;
      if (value > peak) peak = value;
    }
    if (peak <= 0) return false;

    const cumulative = new Float32Array(pixels);
    let total = 0;
    for (let index = 0; index < pixels; index++) {
      const level = brightness[index] / peak;
      total += level < DENSITY_FLOOR ? 0 : level ** DENSITY_GAMMA;
      cumulative[index] = total;
    }

    particles = options.count;
    active = particles;
    position = new Float32Array(particles * 3);
    velocity = new Float32Array(particles * 3);
    home = new Float32Array(particles * 3);
    mass = new Float32Array(particles);
    curlRate = new Float32Array(particles);
    push = new Float32Array(particles);
    turnCos = new Float32Array(particles);
    turnSin = new Float32Array(particles);
    lift = new Float32Array(particles);
    agitation = new Float32Array(particles);
    const color = new Float32Array(particles * 3);
    const seed = new Float32Array(particles);
    const halfWidth = MARK_HALF_HEIGHT * aspect;

    for (let p = 0; p < particles; p++) {
      const pixel = search(cumulative, Math.random() * total);
      const px = pixel % rasterWidth;
      const py = (pixel / rasterWidth) | 0;
      const level = brightness[pixel] / peak;
      const o = p * 3;
      home[o] = position[o] = ((px + Math.random()) / rasterWidth * 2 - 1) * halfWidth;
      home[o + 1] = position[o + 1] = (1 - (py + Math.random()) / rasterHeight * 2) * MARK_HALF_HEIGHT;
      // The bright body is a thin slab; the faint tails are a looser haze around it.
      home[o + 2] = position[o + 2] = gaussian() * (0.04 + 0.28 * (1 - level) ** 2);

      // Per-particle multipliers on the tuning, so the cloud never moves as one sheet. Faint
      // particles fall home more lazily, so the mark re-forms from the inside out.
      mass[p] = (0.75 + 0.5 * Math.random()) * (0.7 + 0.3 * level);
      curlRate[p] = (Math.random() < 0.5 ? -1 : 1) * (0.6 + 0.8 * Math.random());
      push[p] = 0.6 + 0.8 * Math.random();
      const turn = gaussian() * SCATTER;
      turnCos[p] = Math.cos(turn);
      turnSin[p] = Math.sin(turn);
      lift[p] = gaussian();
      seed[p] = Math.random();

      // Each particle carries its pixel's colour as it shows on black, divided by how likely a
      // particle was to land there: summed, the cloud has the image's colour and brightness at
      // every point, whatever the density curve. uGain converts raster pixels to dots on screen.
      const k = pixel * 4;
      const alpha = data[k + 3] / 255;
      const share = total / (particles * Math.max(level, DENSITY_FLOOR) ** DENSITY_GAMMA);
      color[o] = (data[k] / 255) * alpha * share;
      color[o + 1] = (data[k + 1] / 255) * alpha * share;
      color[o + 2] = (data[k + 2] / 255) * alpha * share;
    }

    geometry = new BufferGeometry();
    positionAttribute = new BufferAttribute(position, 3).setUsage(DynamicDrawUsage);
    geometry.setAttribute("position", positionAttribute);
    geometry.setAttribute("aColor", new BufferAttribute(color, 3));
    geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    group.add(points);
    return true;
  };

  // ---------- fluid ----------

  // Velocity read by sampleFlow, kept here so the hot loops allocate nothing.
  let flowX = 0;
  let flowY = 0;

  /**
   * Bilinear sample of a velocity field at a world position, into flowX and flowY. Outside the
   * grid it reads zero, or the nearest edge with `clampToEdge`.
   */
  const sampleFlow = (fu: Float32Array, fv: Float32Array, x: number, y: number, clampToEdge: boolean) => {
    let gx = (x + FLUID_HALF) / CELL - 0.5;
    let gy = (y + FLUID_HALF) / CELL - 0.5;
    if (!clampToEdge && (gx < 0 || gy < 0 || gx > GRID - 1 || gy > GRID - 1)) {
      flowX = flowY = 0;
      return;
    }
    gx = gx < 0 ? 0 : gx > GRID - 1.001 ? GRID - 1.001 : gx;
    gy = gy < 0 ? 0 : gy > GRID - 1.001 ? GRID - 1.001 : gy;
    const i = gx | 0;
    const j = gy | 0;
    const fx = gx - i;
    const fy = gy - j;
    const k = j * GRID + i;
    const w00 = (1 - fx) * (1 - fy);
    const w10 = fx * (1 - fy);
    const w01 = (1 - fx) * fy;
    const w11 = fx * fy;
    flowX = fu[k] * w00 + fu[k + 1] * w10 + fu[k + GRID] * w01 + fu[k + GRID + 1] * w11;
    flowY = fv[k] * w00 + fv[k + 1] * w10 + fv[k + GRID] * w01 + fv[k + GRID + 1] * w11;
  };

  // Drags the fluid along the segment the pointer just travelled.
  const splat = (ax: number, ay: number, bx: number, by: number, vx: number, vy: number) => {
    const radius = tuning.splatRadius;
    const reach = radius * 2.5;
    const minI = Math.max(0, Math.floor((Math.min(ax, bx) - reach + FLUID_HALF) / CELL));
    const maxI = Math.min(GRID - 1, Math.ceil((Math.max(ax, bx) + reach + FLUID_HALF) / CELL));
    const minJ = Math.max(0, Math.floor((Math.min(ay, by) - reach + FLUID_HALF) / CELL));
    const maxJ = Math.min(GRID - 1, Math.ceil((Math.max(ay, by) + reach + FLUID_HALF) / CELL));
    const sx = bx - ax;
    const sy = by - ay;
    const length2 = sx * sx + sy * sy || 1;
    const r2 = radius * radius;
    for (let j = minJ; j <= maxJ; j++) {
      const y = -FLUID_HALF + (j + 0.5) * CELL;
      for (let i = minI; i <= maxI; i++) {
        const x = -FLUID_HALF + (i + 0.5) * CELL;
        const t = Math.min(1, Math.max(0, ((x - ax) * sx + (y - ay) * sy) / length2));
        const dx = x - (ax + sx * t);
        const dy = y - (ay + sy * t);
        const weight = Math.min(1, Math.exp(-(dx * dx + dy * dy) / r2) * tuning.splatForce);
        if (weight < 0.002) continue;
        const k = j * GRID + i;
        u[k] += (vx - u[k]) * weight;
        v[k] += (vy - v[k]) * weight;
      }
    }
  };

  /** Advances the fluid; returns its peak speed. */
  const stepFluid = (dt: number) => {
    // Vorticity confinement keeps the eddies the pointer leaves behind from smearing out.
    for (let j = 1; j < GRID - 1; j++) {
      for (let i = 1; i < GRID - 1; i++) {
        const k = j * GRID + i;
        vorticity[k] = (v[k + 1] - v[k - 1] - u[k + GRID] + u[k - GRID]) / (2 * CELL);
      }
    }
    const confine = tuning.vorticity * CELL * dt;
    for (let j = 2; j < GRID - 2; j++) {
      for (let i = 2; i < GRID - 2; i++) {
        const k = j * GRID + i;
        const nx = Math.abs(vorticity[k + 1]) - Math.abs(vorticity[k - 1]);
        const ny = Math.abs(vorticity[k + GRID]) - Math.abs(vorticity[k - GRID]);
        const scale = (confine * vorticity[k]) / (Math.sqrt(nx * nx + ny * ny) + 1e-5);
        u[k] += ny * scale;
        v[k] -= nx * scale;
      }
    }

    // Semi-Lagrangian self-advection.
    [u0, u] = [u, u0];
    [v0, v] = [v, v0];
    const decay = Math.exp(-tuning.fluidDecay * dt);
    for (let j = 0; j < GRID; j++) {
      const y = -FLUID_HALF + (j + 0.5) * CELL;
      for (let i = 0; i < GRID; i++) {
        const x = -FLUID_HALF + (i + 0.5) * CELL;
        const k = j * GRID + i;
        const bx = x - u0[k] * dt;
        const by = y - v0[k] * dt;
        sampleFlow(u0, v0, bx, by, true);
        u[k] = flowX * decay;
        v[k] = flowY * decay;
      }
    }

    // A short pressure projection: enough for the flow to curl around itself, local by design.
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        const k = j * GRID + i;
        const r = i < GRID - 1 ? u[k + 1] : 0;
        const l = i > 0 ? u[k - 1] : 0;
        const t = j < GRID - 1 ? v[k + GRID] : 0;
        const b = j > 0 ? v[k - GRID] : 0;
        divergence[k] = ((r - l + t - b) / (2 * CELL)) * CELL * CELL;
      }
    }
    pressure.fill(0);
    for (let iteration = 0; iteration < tuning.pressureIterations; iteration++) {
      for (let j = 0; j < GRID; j++) {
        for (let i = 0; i < GRID; i++) {
          const k = j * GRID + i;
          const l = pressure[i > 0 ? k - 1 : k];
          const r = pressure[i < GRID - 1 ? k + 1 : k];
          const b = pressure[j > 0 ? k - GRID : k];
          const t = pressure[j < GRID - 1 ? k + GRID : k];
          pressure[k] = (l + r + b + t - divergence[k]) * 0.25;
        }
      }
    }
    let peak = 0;
    for (let j = 0; j < GRID; j++) {
      for (let i = 0; i < GRID; i++) {
        const k = j * GRID + i;
        const l = pressure[i > 0 ? k - 1 : k];
        const r = pressure[i < GRID - 1 ? k + 1 : k];
        const b = pressure[j > 0 ? k - GRID : k];
        const t = pressure[j < GRID - 1 ? k + GRID : k];
        u[k] -= (r - l) / (2 * CELL);
        v[k] -= (t - b) / (2 * CELL);
        const speed = Math.abs(u[k]) + Math.abs(v[k]);
        if (speed > peak) peak = speed;
      }
    }
    return peak;
  };

  // ---------- particles ----------

  /** Advances the first `active` particles; returns how restless the most restless one is. */
  const stepParticles = (dt: number) => {
    const { gravity, tether, captureDrag, push: pushBase, lift: liftBase, poke } = tuning;
    const curlBase = tuning.curl;
    const soft2 = tuning.softening * tuning.softening;
    const inverseCapture2 = 1 / (tuning.captureRadius * tuning.captureRadius);
    const calm = Math.exp(-tuning.calmRate * dt);
    const baseDrag = tuning.drag;
    const calmDrag = tuning.calmDrag;
    const poking = pointer.near;
    const px = pointer.x;
    const py = pointer.y;
    const poke2 = POKE_RADIUS * POKE_RADIUS;
    const pokeReach2 = poke2 * 4;
    const sampling = fluidActive;
    let restless = 0;

    for (let p = 0; p < active; p++) {
      const o = p * 3;
      const x = position[o];
      const y = position[o + 1];
      const z = position[o + 2];
      let vx = velocity[o];
      let vy = velocity[o + 1];
      let vz = velocity[o + 2];

      const rx = x - home[o];
      const ry = y - home[o + 1];
      const rz = z - home[o + 2];
      const r2 = rx * rx + ry * ry + rz * rz;
      const d2 = r2 + soft2;
      const pull = (gravity * mass[p]) / (d2 * Math.sqrt(d2)) + tether;
      let agitated = agitation[p];
      // A cheap bump in place of a Gaussian for the capture zone.
      const q = r2 * inverseCapture2;
      const drag = baseDrag + calmDrag * (1 - agitated) + captureDrag / (1 + q * q);
      const curl = curlBase * curlRate[p] * agitated;

      let ax = -pull * rx - drag * vx - curl * vy;
      let ay = -pull * ry - drag * vy + curl * vx;
      let az = -pull * rz - drag * vz;

      if (sampling) {
        sampleFlow(u, v, x, y, false);
        const ux = flowX;
        const uy = flowY;
        const flow2 = ux * ux + uy * uy;
        if (flow2 > 0.0025) {
          // Each particle reads the flow a little askew, so the cloud scatters instead of shearing.
          const flow = Math.sqrt(flow2);
          const c = turnCos[p];
          const s = turnSin[p];
          const dx = (ux * c - uy * s) / flow;
          const dy = (ux * s + uy * c) / flow;
          const shortfall = flow - (vx * dx + vy * dy);
          if (shortfall > 0) {
            const kick = Math.min(pushBase * push[p] * shortfall, shortfall / dt);
            if (shortfall > agitated) agitated = shortfall > 1 ? 1 : shortfall;
            ax += dx * kick;
            ay += dy * kick;
            az += lift[p] * liftBase * kick;
          }
        }
      }

      if (poking) {
        const dx = x - px;
        const dy = y - py;
        const d2p = dx * dx + dy * dy;
        if (d2p < pokeReach2) {
          const t = 1 - d2p / pokeReach2;
          const force = (t * t * poke) / (Math.sqrt(d2p) + 1e-4);
          ax += dx * force;
          ay += dy * force;
        }
      }

      vx += ax * dt;
      vy += ay * dt;
      vz += az * dt;
      position[o] = x + vx * dt;
      position[o + 1] = y + vy * dt;
      position[o + 2] = z + vz * dt;
      velocity[o] = vx;
      velocity[o + 1] = vy;
      velocity[o + 2] = vz;
      agitation[p] = agitated * calm;

      const motion = (vx < 0 ? -vx : vx) + (vy < 0 ? -vy : vy) + (rx < 0 ? -rx : rx) * 0.1;
      if (motion > restless) restless = motion;
    }
    if (positionAttribute) {
      positionAttribute.clearUpdateRanges();
      positionAttribute.addUpdateRange(0, active * 3);
      positionAttribute.needsUpdate = true;
    }
    return restless;
  };

  // ---------- pointer ----------

  const onPointerMove = (event: PointerEvent) => {
    pointer.clientX = event.clientX;
    pointer.clientY = event.clientY;
    pointer.present = true;
    pointer.moved = true;
    settled = false;
    wake();
  };
  const onPointerLeave = () => {
    pointer.present = false;
    pointer.tracking = false;
    pointer.near = false;
    // Let anything the pointer was parting flow back.
    settled = false;
    wake();
  };

  /** Projects the pointer onto the mark's plane, in the mark's own coordinates. */
  const trackPointer = (dt: number) => {
    const moved = pointer.moved;
    pointer.moved = false;
    if (!pointer.present) return false;
    const bounds = canvas.getBoundingClientRect();
    pointer.ndcX = ((pointer.clientX - bounds.left) / bounds.width) * 2 - 1;
    pointer.ndcY = -((pointer.clientY - bounds.top) / bounds.height) * 2 + 1;

    group.updateMatrixWorld();
    normal.set(0, 0, 1);
    plane.setFromNormalAndCoplanarPoint(normal, hit.set(0, 0, 0)).applyMatrix4(group.matrixWorld);
    ray.origin.setFromMatrixPosition(camera.matrixWorld);
    ray.direction.set(pointer.ndcX, pointer.ndcY, 0.5).unproject(camera).sub(ray.origin).normalize();
    if (!ray.intersectPlane(plane, hit)) return false;
    hit.applyMatrix4(inverse.copy(group.matrixWorld).invert());

    pointer.previousX = pointer.tracking ? pointer.x : hit.x;
    pointer.previousY = pointer.tracking ? pointer.y : hit.y;
    pointer.tracking = true;
    pointer.x = hit.x;
    pointer.y = hit.y;
    const vx = (pointer.x - pointer.previousX) / dt;
    const vy = (pointer.y - pointer.previousY) / dt;
    const speed = Math.hypot(vx, vy);
    const scale = speed > MAX_POINTER_SPEED ? MAX_POINTER_SPEED / speed : 1;
    pointer.vx = vx * scale;
    pointer.vy = vy * scale;
    pointer.near = Math.abs(hit.x) < FLUID_HALF - 0.5 && Math.abs(hit.y) < FLUID_HALF - 0.5;
    return moved && speed > 0.05;
  };

  // ---------- loop ----------

  const resize = () => {
    const bounds = canvas.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;

    // Size the scene so the mark covers exactly the box the static image did.
    const box = frame.getBoundingClientRect();
    const image = imageAspect || 1;
    const markHeight = Math.max(1, Math.min(box.height, box.width / image) * fill);
    const halfHeight = (MARK_HALF_HEIGHT * height) / markHeight;
    camera.position.z = halfHeight / TAN_HALF_FOV;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    material.uniforms.uDistance.value = camera.position.z;
    // Dots stay about the same on screen whatever the mark's size, and large enough that the
    // dense core's light is spread rather than clipped.
    baseSize = Math.max(2.2, Math.min(4.4, markHeight / 58)) * pixelRatio;
    rasterPixelArea = ((markHeight * pixelRatio) / SAMPLE_HEIGHT) ** 2;
    updateSize();
    wake();
  };

  const updateSize = () => {
    // Fewer particles are drawn a little larger, and each carries the light of those dropped.
    const size = baseSize * Math.sqrt(particles / Math.max(active, 1)) ** 0.5;
    material.uniforms.uSize.value = size;
    material.uniforms.uGain.value =
      (rasterPixelArea / (size * size * DOT_ENERGY)) * (particles / Math.max(active, 1)) * BRIGHTNESS_CALIBRATION;
  };

  const tick = (now: number) => {
    frameId = 0;
    if (!running) return;
    const frameSeconds = Math.min(0.033, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    time += frameSeconds;
    // Simulation time; everything below runs on it except the sway.
    const dt = frameSeconds * tuning.speed;

    // Pointer parallax plus a slow sway, so the cloud reads as a solid in space.
    const targetX = (pointer.present ? -clamp(pointer.ndcY, -1.5, 1.5) * PARALLAX_X : 0) + Math.sin(time * 0.31) * 0.04;
    const targetY = (pointer.present ? clamp(pointer.ndcX, -1.5, 1.5) * PARALLAX_Y : 0) + Math.sin(time * 0.23) * 0.07;
    const ease = 1 - Math.exp(-frameSeconds * 2.5);
    group.rotation.x += (targetX - group.rotation.x) * ease;
    group.rotation.y += (targetY - group.rotation.y) * ease;

    // Measured over simulation time, so the pointer's velocity is already in the fluid's units.
    const moving = trackPointer(dt);
    let stepped = false;
    const start = performance.now();
    if (moving && pointer.near) {
      splat(pointer.previousX, pointer.previousY, pointer.x, pointer.y, pointer.vx, pointer.vy);
      fluidActive = true;
    }
    if (fluidActive && stepFluid(dt) < 0.004 && !moving) {
      u.fill(0);
      v.fill(0);
      fluidActive = false;
    }
    // The particles sleep once settled; only the shimmer and sway carry on.
    if (fluidActive || moving || !settled) {
      settled = stepParticles(dt) < SETTLED_EPSILON && !fluidActive;
      stepped = true;
    }
    if (stepped) adapt(performance.now() - start);

    // At rest, draw at half rate: the shimmer is slow enough not to show it.
    idleFrame = stepped ? 0 : idleFrame + 1;
    if (stepped || idleFrame % 2 === 0) {
      material.uniforms.uTime.value = time;
      renderer.render(scene, camera);
      if (!readied) {
        readied = true;
        onReady?.();
      }
    }
    frameId = requestAnimationFrame(tick);
  };

  // Halves the work on devices that fall behind, never below MIN_PARTICLES.
  const adapt = (ms: number) => {
    simCost = simSamples ? simCost * 0.9 + ms * 0.1 : ms;
    simSamples++;
    if (simSamples < 30 || simCost < SIM_BUDGET_MS || active <= MIN_PARTICLES || !geometry) return;
    // Any particles left behind snap home, since they are no longer simulated.
    const next = Math.max(MIN_PARTICLES, Math.floor(active * 0.7));
    for (let p = next; p < active; p++) {
      const o = p * 3;
      position[o] = home[o];
      position[o + 1] = home[o + 1];
      position[o + 2] = home[o + 2];
    }
    active = next;
    geometry.setDrawRange(0, active);
    updateSize();
    simSamples = 0;
  };

  const wake = () => {
    if (!running || frameId) return;
    last = 0;
    frameId = requestAnimationFrame(tick);
  };

  const setRunning = (next: boolean) => {
    running = next && onScreen && particles > 0 && !document.hidden;
    if (running) wake();
    else if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  };

  const onVisibility = () => setRunning(true);
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    setRunning(true);
  });
  const resizeObserver = new ResizeObserver(resize);

  let imageAspect = 0;
  const image = new Image();
  image.decoding = "async";
  image.onload = () => {
    if (disposed) return;
    imageAspect = image.naturalWidth / image.naturalHeight;
    if (!build(image)) return;
    resizeObserver.observe(canvas);
    resizeObserver.observe(frame);
    resize();
    intersection.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    pointerTarget.addEventListener("pointermove", onPointerMove, { passive: true });
    pointerTarget.addEventListener("pointerdown", onPointerMove, { passive: true });
    pointerTarget.addEventListener("pointerleave", onPointerLeave);
    pointerTarget.addEventListener("pointercancel", onPointerLeave);
  };
  image.src = src;

  return {
    dispose() {
      disposed = true;
      running = false;
      if (frameId) cancelAnimationFrame(frameId);
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      pointerTarget.removeEventListener("pointermove", onPointerMove);
      pointerTarget.removeEventListener("pointerdown", onPointerMove);
      pointerTarget.removeEventListener("pointerleave", onPointerLeave);
      pointerTarget.removeEventListener("pointercancel", onPointerLeave);
      if (devWindow.__logoCloud === tuning) delete devWindow.__logoCloud;
      geometry?.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}

/** Index of the first entry of an ascending array that is at least `value`. */
function search(cumulative: Float32Array, value: number) {
  let low = 0;
  let high = cumulative.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (cumulative[middle] < value) low = middle + 1;
    else high = middle;
  }
  return low;
}

function gaussian() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value;
}
