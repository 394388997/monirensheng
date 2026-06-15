// 命运引擎 · 3D 宇宙背景
// 固定全屏 Canvas，pointer-events: none 不阻塞 UI
// 点击触发粒子涟漪 + 滑动产生火花拖尾 + 流动粒子轨迹

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass';
import './CosmicBackground.css';

// ── 常量 ──────────────────────────────────────────────
const BG_COLOR = 0x010108;
const PARTICLE_COUNT = 2800;
const DUST_COUNT = 1200;
const TRAIL_PARTICLE_COUNT = 210; // 3条曲线 × 70 个流动粒子
const BURST_COUNT = 280;
const HALO_COUNT = 600;
const MOUSE_TRAIL_MAX = 120;       // 鼠标拖尾粒子最大数

interface RingDef {
  rMin: number;
  rMax: number;
  yMin: number;
  yMax: number;
  colorHex: string;
  speed: number;
}

const RINGS: RingDef[] = [
  { rMin: 2.6, rMax: 4.4, yMin: -1.2, yMax: 1.2, colorHex: '#ff77bb', speed: 0.0024 },
  { rMin: 3.9, rMax: 5.8, yMin: -1.6, yMax: 1.6, colorHex: '#55bbff', speed: 0.0016 },
  { rMin: 5.3, rMax: 7.1, yMin: -1.0, yMax: 1.0, colorHex: '#ffaa44', speed: 0.0019 },
  { rMin: 1.8, rMax: 3.4, yMin: -2.0, yMax: 2.0, colorHex: '#44ffaa', speed: 0.0028 },
  { rMin: 6.6, rMax: 8.6, yMin: -0.8, yMax: 0.8, colorHex: '#aa77ff', speed: 0.0013 },
];

interface ParticleProp {
  radius: number;
  angle: number;
  angSpeed: number;
  yBase: number;
  yAmp: number;
  yFreq: number;
}

// 流动轨迹粒子（沿曲线游走 → 像小动物飞动形成轨迹）
interface FlowParticle {
  curveIdx: number;     // 属于哪条曲线
  t: number;            // 曲线进度 0~1
  speed: number;        // 前进速度
  size: number;         // 大小（有领头和跟随的变化）
  colorHex: string;     // 颜色
  wobbleAmp: number;    // 摆动幅度
  wobblePhase: number;  // 摆动相位
}

// 鼠标/滑动拖尾粒子
interface SparkParticle {
  x: number; y: number; z: number;
  life: number;         // 0 → 1 → 0
  maxLife: number;
  size: number;
  colorHex: string;
}

// ── 粒子纹理（径向渐变，边缘羽化） ──────────────────
function createGlowTexture(color1: string, color2: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, color1);
  g.addColorStop(0.3, color2);
  g.addColorStop(0.7, 'rgba(60,30,90,0.3)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// ── 轨迹曲线 ─────────────────────────────────────────
function makeCurvePoints(
  seed: number, radius: number, height: number, count: number,
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = radius + (rng() - 0.5) * 2.2;
    const y = (rng() - 0.5) * height;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  pts.push(pts[0].clone());
  return pts;
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── 暖萌色板（流动粒子 / 拖尾火花） ──────────────
const WARM_COLORS = ['#ffcc88', '#ff9977', '#ffbbaa', '#ffdd99', '#88ddbb', '#ccaadd', '#ffcc66', '#ffaa88'];

// ── 组件 ─────────────────────────────────────────────
export default function CosmicBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ── Scene / Camera / Renderer ──────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG_COLOR);
    scene.fog = new THREE.FogExp2(BG_COLOR, 0.0035);

    const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 1.6, 13);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 0.65;

    const container = containerRef.current;
    if (!container) return;
    renderer.domElement.classList.add('cosmic-canvas');
    container.appendChild(renderer.domElement);

    // ── Post-processing ────────────────────────────
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.35, 0.3, 0.25,
    );
    composer.addPass(bloomPass);

    // ── Lights ─────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x111122, 0.35));
    const pl = new THREE.PointLight(0x9988cc, 0.35, 20);
    pl.position.set(2, 3, 5);
    scene.add(pl);
    const bl = new THREE.PointLight(0x3355aa, 0.25, 15);
    bl.position.set(-2, -1, -4);
    scene.add(bl);

    // ── Particle Galaxy (环形星轨) ──────────────────
    const ringColors = RINGS.map((r) => new THREE.Color(r.colorHex));
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const particleProps: ParticleProp[] = [];

    let idx = 0;
    const ringWeights = [0.22, 0.22, 0.22, 0.17, 0.17];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const roll = Math.random();
      let cum = 0; let ri = 0;
      for (let j = 0; j < ringWeights.length; j++) {
        cum += ringWeights[j];
        if (roll <= cum) { ri = j; break; }
      }
      const ring = RINGS[ri];
      const r = ring.rMin + Math.random() * (ring.rMax - ring.rMin);
      const angle = Math.random() * Math.PI * 2;
      const yBase = ring.yMin + Math.random() * (ring.yMax - ring.yMin);
      positions[idx] = Math.cos(angle) * r;
      positions[idx + 1] = yBase;
      positions[idx + 2] = Math.sin(angle) * r;
      const c = ringColors[ri];
      colors[idx] = c.r * (0.25 + Math.random() * 0.45);
      colors[idx + 1] = c.g * (0.25 + Math.random() * 0.45);
      colors[idx + 2] = c.b * (0.25 + Math.random() * 0.45);
      particleProps.push({ radius: r, angle, angSpeed: ring.speed * (0.6 + Math.random() * 0.8), yBase, yAmp: 0.15 + Math.random() * 0.4, yFreq: 0.4 + Math.random() * 1.2 });
      idx += 3;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const glowTex = createGlowTexture('rgba(255,255,255,0.7)', 'rgba(200,160,255,0.5)');
    const particleMat = new THREE.PointsMaterial({
      size: prefersReduced ? 0.05 : 0.08, map: glowTex, vertexColors: true,
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    // ── Background Dust ────────────────────────────
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      const rad = 7.5 + Math.random() * 7;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dustPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      dustPos[i * 3 + 1] = rad * Math.sin(phi) * Math.sin(theta) * 0.45;
      dustPos[i * 3 + 2] = rad * Math.cos(phi);
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({ color: 0x446688, size: 0.025, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending });
    const dustField = new THREE.Points(dustGeo, dustMat);
    scene.add(dustField);

    // ── Flowing Trail Particles (流动粒子 → 像小动物飞动形成轨迹) ─
    const CURVE_COLORS = ['#ffcc88', '#ff9977', '#88ddbb'];
    const curvePaths: THREE.CatmullRomCurve3[] = [
      new THREE.CatmullRomCurve3(makeCurvePoints(42, 3.6, 2.2, 14)),
      new THREE.CatmullRomCurve3(makeCurvePoints(137, 4.4, 2.6, 14)),
      new THREE.CatmullRomCurve3(makeCurvePoints(251, 3.2, 2.0, 14)),
    ];

    const trailGeo = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(TRAIL_PARTICLE_COUNT * 3);
    const trailColors = new Float32Array(TRAIL_PARTICLE_COUNT * 3);
    const flowParticles: FlowParticle[] = [];

    for (let i = 0; i < TRAIL_PARTICLE_COUNT; i++) {
      const ci = i % 3;
      const t = Math.random();
      const pt = curvePaths[ci].getPoint(t);
      trailPositions[i * 3] = pt.x;
      trailPositions[i * 3 + 1] = pt.y;
      trailPositions[i * 3 + 2] = pt.z;

      const colorHex = CURVE_COLORS[ci];
      const c = new THREE.Color(colorHex);
      trailColors[i * 3] = c.r;
      trailColors[i * 3 + 1] = c.g;
      trailColors[i * 3 + 2] = c.b;

      flowParticles.push({
        curveIdx: ci,
        t,
        speed: 0.0006 + Math.random() * 0.0022,
        size: 0.03 + Math.random() * 0.09,     // 大小不一 → 有领头有跟班
        colorHex,
        wobbleAmp: 0.06 + Math.random() * 0.18,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }

    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
    const trailTex = createGlowTexture('rgba(255,240,220,0.8)', 'rgba(255,180,150,0.6)');
    const trailMat = new THREE.PointsMaterial({
      size: 0.09, map: trailTex, vertexColors: true,
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    });
    const trailSystem = new THREE.Points(trailGeo, trailMat);
    scene.add(trailSystem);

    // ── Wandering Orbs + 鎏金拖尾 (光球沿轨跑 → 身后留下渐淡金色尾迹，像飞机划过) ─
    const ORB_TRAIL_LEN = 50;
    const ORB_COLORS = ['#ffbb66', '#ffcc88', '#ffdd99'];
    interface OrbState {
      mesh: THREE.Mesh;         // 光球
      trailGeo: THREE.BufferGeometry;  // 拖尾几何体
      trailMat: THREE.PointsMaterial;
      trailPts: THREE.Points;
      t: number;
      speed: number;
      baseScale: number;
      history: THREE.Vector3[]; // 环形缓冲区
      histHead: number;
    }
    const orbStates: OrbState[] = [];

    for (let oi = 0; oi < 3; oi++) {
      const colorHex = ORB_COLORS[oi];
      // 光球
      const orbGeo = new THREE.SphereGeometry(0.06, 20, 20);
      const orbMat = new THREE.MeshStandardMaterial({
        color: colorHex, emissive: colorHex, emissiveIntensity: 0.35,
        roughness: 0.2, metalness: 0.5,
      });
      const orbMesh = new THREE.Mesh(orbGeo, orbMat);
      orbMesh.userData.curveIdx = oi;
      // 初始位置
      const initPt = curvePaths[oi].getPoint(oi / 3);
      orbMesh.position.copy(initPt);
      scene.add(orbMesh);

      // 拖尾粒子
      const trailGeo = new THREE.BufferGeometry();
      const trailPosArr = new Float32Array(ORB_TRAIL_LEN * 3);
      const trailColArr = new Float32Array(ORB_TRAIL_LEN * 3);
      trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPosArr, 3));
      trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColArr, 3));
      const trailMat = new THREE.PointsMaterial({
        size: 0.05, vertexColors: true, blending: THREE.AdditiveBlending,
        transparent: true, depthWrite: false, opacity: 0.5,
      });
      const trailPts = new THREE.Points(trailGeo, trailMat);
      scene.add(trailPts);

      // 环形缓冲区（全部初始化为轨道起点）
      const history: THREE.Vector3[] = [];
      const startPt = curvePaths[oi].getPoint(oi / 3);
      for (let h = 0; h < ORB_TRAIL_LEN; h++) history.push(startPt.clone());

      orbStates.push({
        mesh: orbMesh, trailGeo, trailMat, trailPts,
        t: oi / 3 + Math.random() * 0.05,
        speed: 0.0004 + Math.random() * 0.001,
        baseScale: 0.9 + Math.random() * 0.3,
        history, histHead: 0,
      });
    }

    // ── Abstract Glowing Creatures (抽象发光小动物，沿独立曲线游走) ─
    const creatureCurves: THREE.CatmullRomCurve3[] = [
      new THREE.CatmullRomCurve3(makeCurvePoints(77, 2.8, 1.8, 12)),
      new THREE.CatmullRomCurve3(makeCurvePoints(199, 5.2, 1.4, 12)),
      new THREE.CatmullRomCurve3(makeCurvePoints(313, 4.0, 2.4, 12)),
    ];
    const CREATURE_COLORS = ['#ffcc88', '#ff9977', '#88ddbb'];

    interface Creature {
      group: THREE.Group;
      curveIdx: number;
      t: number;
      speed: number;
      baseY: number;
      // 动画子部件引用
      wings?: THREE.Mesh[];
      halo?: THREE.Mesh;
    }
    const creatures: Creature[] = [];

    function createFirefly(colorHex: string): THREE.Group {
      const g = new THREE.Group();
      const bodyGeo = new THREE.OctahedronGeometry(0.06, 0);
      const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.4, roughness: 0.3, metalness: 0.4 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      g.add(body);
      // 翅膀
      const wingGeo = new THREE.SphereGeometry(0.04, 8, 4);
      wingGeo.scale(1, 0.15, 1.6);
      const wingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: colorHex, emissiveIntensity: 0.25, transparent: true, opacity: 0.5, roughness: 0.1 });
      const wingL = new THREE.Mesh(wingGeo, wingMat);
      wingL.position.set(-0.05, 0.01, 0);
      const wingR = new THREE.Mesh(wingGeo, wingMat);
      wingR.position.set(0.05, 0.01, 0);
      g.add(wingL); g.add(wingR);
      g.userData = { wings: [wingL, wingR] };
      return g;
    }

    function createSprite(colorHex: string): THREE.Group {
      const g = new THREE.Group();
      const bodyGeo = new THREE.DodecahedronGeometry(0.05, 0);
      const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.5 });
      g.add(new THREE.Mesh(bodyGeo, bodyMat));
      // 光环
      const haloGeo = new THREE.TorusGeometry(0.07, 0.012, 8, 24);
      const haloMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.3, transparent: true, opacity: 0.5 });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      g.add(halo);
      g.userData = { halo };
      return g;
    }

    function createWisp(colorHex: string): THREE.Group {
      const g = new THREE.Group();
      const bodyGeo = new THREE.IcosahedronGeometry(0.05, 0);
      const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.3 });
      g.add(new THREE.Mesh(bodyGeo, bodyMat));
      // 尾巴 (拉长的球体在后面)
      const tailGeo = new THREE.SphereGeometry(0.025, 6, 4);
      tailGeo.scale(0.6, 0.6, 1.8);
      const tailMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: colorHex, emissiveIntensity: 0.25, transparent: true, opacity: 0.45, roughness: 0.1 });
      const tail = new THREE.Mesh(tailGeo, tailMat);
      tail.position.set(0, 0, -0.08);
      g.add(tail);
      return g;
    }

    const creatureFactories = [createFirefly, createSprite, createWisp];
    for (let ci = 0; ci < 3; ci++) {
      const factory = creatureFactories[ci];
      const colorHex = CREATURE_COLORS[ci];
      for (let i = 0; i < 3; i++) {
        const group = factory(colorHex);
        group.position.set(0, -99, 0); // 初始藏在远处
        scene.add(group);
        creatures.push({
          group,
          curveIdx: ci,
          t: i / 3 + Math.random() * 0.1,
          speed: 0.0004 + Math.random() * 0.0012,
          baseY: (Math.random() - 0.5) * 0.3,
          wings: (group.userData as Record<string, THREE.Mesh[]>).wings,
          halo: (group.userData as Record<string, THREE.Mesh>).halo,
        });
      }
    }

    // ── Central Hub ────────────────────────────────
    const centerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.08, 64, 200),
      new THREE.MeshStandardMaterial({ color: 0xaa88ff, emissive: 0x7744cc, emissiveIntensity: 0.4, transparent: true, opacity: 0.4, metalness: 0.7 }),
    );
    scene.add(centerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.05, 56, 160),
      new THREE.MeshStandardMaterial({ color: 0xff88aa, emissive: 0xff44aa, emissiveIntensity: 0.35, transparent: true, opacity: 0.35 }),
    );
    scene.add(innerRing);

    const crystal = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0xffddaa, emissive: 0xcc88ff, emissiveIntensity: 0.2, roughness: 0.2, metalness: 0.85 }),
    );
    scene.add(crystal);

    // ── Halo Particles ─────────────────────────────
    const haloGeo = new THREE.BufferGeometry();
    const haloPositions = new Float32Array(HALO_COUNT * 3);
    for (let i = 0; i < HALO_COUNT; i++) {
      const rad = 1.2 + Math.random() * 0.55;
      const ang = Math.random() * Math.PI * 2;
      const yOff = (Math.random() - 0.5) * 0.6;
      haloPositions[i * 3] = Math.cos(ang) * rad;
      haloPositions[i * 3 + 1] = yOff;
      haloPositions[i * 3 + 2] = Math.sin(ang) * rad;
    }
    haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPositions, 3));
    const haloPts = new THREE.Points(haloGeo, new THREE.PointsMaterial({ color: 0xcc88cc, size: 0.02, blending: THREE.AdditiveBlending }));
    scene.add(haloPts);

    // ── Burst System (点击/触摸爆发) ────────────────
    const burstGeo = new THREE.BufferGeometry();
    const burstPositions = new Float32Array(BURST_COUNT * 3);
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({ color: 0xffaa88, size: 0.04, blending: THREE.AdditiveBlending, transparent: true, opacity: 0 });
    const burstSystem = new THREE.Points(burstGeo, burstMat);
    scene.add(burstSystem);

    let burstActive = false;
    let burstTimer = 0;
    const burstOrigin = new THREE.Vector3();

    function screenToWorld(clientX: number, clientY: number): THREE.Vector3 {
      const mx = (clientX / renderer.domElement.clientWidth) * 2 - 1;
      const my = -(clientY / renderer.domElement.clientHeight) * 2 + 1;
      const dir = new THREE.Vector3(mx, my, 0.5).unproject(camera).sub(camera.position).normalize();
      const t = -camera.position.z / dir.z;
      return camera.position.clone().add(dir.multiplyScalar(t));
    }

    function triggerBurst(clientX: number, clientY: number): void {
      const pt = screenToWorld(clientX, clientY);
      burstOrigin.copy(pt);

      burstActive = true;
      burstTimer = 0.5;

      const arr = burstGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < BURST_COUNT; i++) {
        const a1 = Math.random() * Math.PI * 2;
        const a2 = Math.random() * Math.PI * 2;
        const rad = 0.08 + Math.random() * 1.0;
        arr[i * 3] = burstOrigin.x + Math.sin(a1) * Math.cos(a2) * rad;
        arr[i * 3 + 1] = burstOrigin.y + Math.sin(a1) * Math.sin(a2) * rad;
        arr[i * 3 + 2] = burstOrigin.z + Math.cos(a1) * rad;
      }
      burstGeo.attributes.position.needsUpdate = true;
      burstMat.opacity = 0.3;
      // 每次爆发随机选暖色
      burstMat.color.setHex(Math.random() < 0.5 ? 0xffaa77 : 0xff9988);

      bloomPass.strength = 0.55;
      setTimeout(() => { bloomPass.strength = 0.35; }, 260);
    }

    // ── Mouse Trail (滑动火花拖尾) ─────────────────
    const sparkGeo = new THREE.BufferGeometry();
    const sparkPositions = new Float32Array(MOUSE_TRAIL_MAX * 3);
    const sparkColors = new Float32Array(MOUSE_TRAIL_MAX * 3);
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkColors, 3));
    const sparkMat = new THREE.PointsMaterial({
      size: 0.05, map: glowTex, vertexColors: true,
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.9,
    });
    const sparkSystem = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparkSystem);

    const sparkPool: SparkParticle[] = [];
    let sparkWriteHead = 0;

    function addSpark(x: number, y: number, z: number): void {
      const spark: SparkParticle = {
        x, y, z,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.4,
        size: 0.02 + Math.random() * 0.05,
        colorHex: WARM_COLORS[Math.floor(Math.random() * WARM_COLORS.length)],
      };
      if (sparkPool.length < MOUSE_TRAIL_MAX) {
        sparkPool.push(spark);
      } else {
        sparkPool[sparkWriteHead % MOUSE_TRAIL_MAX] = spark;
      }
      sparkWriteHead++;
    }

    // 鼠标/触摸位置追踪
    let mouseWorld = new THREE.Vector3(0, 0, 0);
    let mouseActive = false;

    function onPointerDown(e: MouseEvent | TouchEvent): void {
      let cx: number; let cy: number;
      if ('touches' in e) {
        if (!e.touches.length) return;
        cx = e.touches[0].clientX; cy = e.touches[0].clientY;
      } else {
        cx = e.clientX; cy = e.clientY;
      }
      triggerBurst(cx, cy);
    }

    function onPointerMove(e: MouseEvent | TouchEvent): void {
      let cx: number; let cy: number;
      if ('touches' in e) {
        if (!e.touches.length) return;
        cx = e.touches[0].clientX; cy = e.touches[0].clientY;
      } else {
        cx = e.clientX; cy = e.clientY;
      }
      mouseWorld = screenToWorld(cx, cy);
      mouseActive = true;
    }

    function onPointerUp(): void {
      mouseActive = false;
    }

    window.addEventListener('click', onPointerDown, { passive: true });
    window.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('mouseup', onPointerUp);
    window.addEventListener('touchend', onPointerUp);

    // ── Resize ─────────────────────────────────────
    function onResize(): void {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    }
    window.addEventListener('resize', onResize);

    // ── Animation Loop ─────────────────────────────
    let time = 0;
    let animId = 0;

    function animate(): void {
      animId = requestAnimationFrame(animate);
      time += prefersReduced ? 0.003 : 0.01;

      // 更新粒子环
      const posArr = particleGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particleProps[i];
        p.angle += p.angSpeed;
        if (p.angle > Math.PI * 2) p.angle -= Math.PI * 2;
        posArr[i * 3] = Math.cos(p.angle) * p.radius;
        posArr[i * 3 + 1] = p.yBase + Math.sin(time * p.yFreq + p.radius * 1.1) * p.yAmp + Math.sin(time * 0.7 + p.radius) * 0.04;
        posArr[i * 3 + 2] = Math.sin(p.angle) * p.radius;
      }
      particleGeo.attributes.position.needsUpdate = true;

      // 流动轨迹粒子 → 像小动物群沿曲线飞
      const tPosArr = trailGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < TRAIL_PARTICLE_COUNT; i++) {
        const fp = flowParticles[i];
        fp.t += fp.speed;
        if (fp.t > 1) fp.t -= 1;
        const curve = curvePaths[fp.curveIdx];
        const pt = curve.getPoint(fp.t);
        // 切线方向 → 计算垂直偏移实现左右轻微摆动
        const tangent = curve.getTangent(fp.t).normalize();
        const wobX = Math.sin(time * 3.5 + fp.wobblePhase) * fp.wobbleAmp;
        const wobY = Math.cos(time * 4.2 + fp.wobblePhase) * fp.wobbleAmp * 0.7;
        // 用切线构建垂直方向
        const up = new THREE.Vector3(0, 1, 0);
        const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
        const localUp = new THREE.Vector3().crossVectors(right, tangent).normalize();
        tPosArr[i * 3] = pt.x + right.x * wobX + localUp.x * wobY;
        tPosArr[i * 3 + 1] = pt.y + right.y * wobX + localUp.y * wobY;
        tPosArr[i * 3 + 2] = pt.z + right.z * wobX + localUp.z * wobY;
      }
      trailGeo.attributes.position.needsUpdate = true;

      // 小动物沿独立曲线游走
      for (const cr of creatures) {
        cr.t += cr.speed;
        if (cr.t > 1) cr.t -= 1;
        const curve = creatureCurves[cr.curveIdx];
        const pt = curve.getPoint(cr.t);
        const tangent = curve.getTangent(cr.t).normalize();
        cr.group.position.copy(pt);
        cr.group.position.y += cr.baseY + Math.sin(time * 2 + cr.t * 10) * 0.08;
        // 朝向运动方向
        cr.group.lookAt(pt.x + tangent.x, pt.y + tangent.y, pt.z + tangent.z);
        // 翅膀拍动
        if (cr.wings) {
          const flap = Math.sin(time * 18 + cr.t * 30) * 0.6;
          cr.wings.forEach((w) => { w.rotation.z = flap; });
        }
        // 光环旋转
        if (cr.halo) {
          cr.halo.rotation.x += 0.04;
          cr.halo.rotation.y += 0.03;
        }
      }

      // 光球沿轨跑 + 更新鎏金拖尾
      for (const os of orbStates) {
        os.t += os.speed;
        if (os.t > 1) os.t -= 1;
        const curve = curvePaths[os.mesh.userData.curveIdx as number];
        const pt = curve.getPoint(os.t);
        os.mesh.position.copy(pt);
        const s = os.baseScale + Math.sin(time * 3.5 + os.t * 16) * 0.12;
        os.mesh.scale.setScalar(s);

        // 写入环形缓冲区
        os.history[os.histHead].copy(pt);
        os.histHead = (os.histHead + 1) % ORB_TRAIL_LEN;

        // 重建拖尾 buffer：从旧到新排列
        const tpa = os.trailGeo.attributes.position.array as Float32Array;
        const tca = os.trailGeo.attributes.color.array as Float32Array;
        const col = new THREE.Color(ORB_COLORS[os.mesh.userData.curveIdx as number]);
        for (let h = 0; h < ORB_TRAIL_LEN; h++) {
          const idx = (os.histHead + h) % ORB_TRAIL_LEN;
          const hp = os.history[idx];
          tpa[h * 3] = hp.x; tpa[h * 3 + 1] = hp.y; tpa[h * 3 + 2] = hp.z;
          const fade = h / ORB_TRAIL_LEN; // 0=最旧(暗) → 1=最新(亮)
          tca[h * 3] = col.r * fade;
          tca[h * 3 + 1] = col.g * fade;
          tca[h * 3 + 2] = col.b * fade;
        }
        os.trailGeo.attributes.position.needsUpdate = true;
        os.trailGeo.attributes.color.needsUpdate = true;
      }

      // 鼠标拖尾粒子
      if (mouseActive && sparkPool.length < MOUSE_TRAIL_MAX * 0.9) {
        // 每次添加 2-3 个火花
        const count = 2 + Math.floor(Math.random() * 2);
        for (let c = 0; c < count; c++) {
          const jx = (Math.random() - 0.5) * 0.4;
          const jy = (Math.random() - 0.5) * 0.4;
          const jz = (Math.random() - 0.5) * 0.4;
          addSpark(mouseWorld.x + jx, mouseWorld.y + jy, mouseWorld.z + jz);
        }
      }

      // 更新拖尾粒子寿命 + 写入 buffer
      const sPosArr = sparkGeo.attributes.position.array as Float32Array;
      const sColArr = sparkGeo.attributes.color.array as Float32Array;
      let alive = 0;
      for (let i = sparkPool.length - 1; i >= 0; i--) {
        const sp = sparkPool[i];
        sp.life += 0.016;
        if (sp.life >= sp.maxLife) {
          // 移除过期粒子
          sparkPool.splice(i, 1);
          continue;
        }
        const progress = sp.life / sp.maxLife;
        // 粒子微微上浮 + 外扩
        const driftY = progress * 0.3;
        const driftR = progress * 0.2;
        const ang = Math.atan2(sp.z, sp.x) || 0;
        sPosArr[alive * 3] = sp.x + Math.cos(ang) * driftR;
        sPosArr[alive * 3 + 1] = sp.y + driftY;
        sPosArr[alive * 3 + 2] = sp.z + Math.sin(ang) * driftR;

        const col = new THREE.Color(sp.colorHex);
        const fade = 1 - progress;
        sColArr[alive * 3] = col.r * fade;
        sColArr[alive * 3 + 1] = col.g * fade;
        sColArr[alive * 3 + 2] = col.b * fade;
        alive++;
      }
      // 清零剩余 slot
      for (let i = alive; i < MOUSE_TRAIL_MAX; i++) {
        sPosArr[i * 3] = 0; sPosArr[i * 3 + 1] = -999;
        sPosArr[i * 3 + 2] = 0;
        sColArr[i * 3] = 0; sColArr[i * 3 + 1] = 0; sColArr[i * 3 + 2] = 0;
      }
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.color.needsUpdate = true;
      sparkMat.opacity = alive > 0 ? 0.6 : 0;

      // 爆发粒子衰减
      if (burstActive) {
        burstTimer -= 0.016;
        if (burstTimer <= 0) {
          burstActive = false;
          burstMat.opacity = 0;
        } else {
          burstMat.opacity = Math.min(0.30, burstTimer * 1.3);
          const bArr = burstGeo.attributes.position.array as Float32Array;
          for (let i = 0; i < BURST_COUNT; i++) {
            const dx = bArr[i * 3] - burstOrigin.x;
            const dy = bArr[i * 3 + 1] - burstOrigin.y;
            const dz = bArr[i * 3 + 2] - burstOrigin.z;
            const dist = Math.hypot(dx, dy, dz) + 0.001;
            const speed = 0.05;
            bArr[i * 3] += (dx / dist) * speed;
            bArr[i * 3 + 1] += (dy / dist) * speed;
            bArr[i * 3 + 2] += (dz / dist) * speed;
          }
          burstGeo.attributes.position.needsUpdate = true;
        }
      }

      // 旋转
      particleSystem.rotation.y += 0.0004;
      dustField.rotation.y -= 0.0003;
      dustField.rotation.x += 0.00015;
      haloPts.rotation.y += 0.0012;
      haloPts.rotation.x = Math.sin(time * 0.2) * 0.08;

      centerRing.rotation.z += 0.005;
      centerRing.rotation.x = Math.sin(time * 0.5) * 0.06;
      innerRing.rotation.z -= 0.007;
      crystal.rotation.x += 0.01;
      crystal.rotation.y += 0.006;
      crystal.position.y = Math.sin(time * 1.8) * 0.05;

      // 相机微漂
      const tx = Math.sin(time * 0.08) * 0.4;
      const ty = 1.6 + Math.sin(time * 0.1) * 0.06;
      camera.position.x += (tx - camera.position.x) * 0.004;
      camera.position.y += (ty - camera.position.y) * 0.015;
      camera.lookAt(0, 0, 0);

      composer.render();
    }
    animate();

    // ── Cleanup ────────────────────────────────────
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('click', onPointerDown);
      window.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('touchend', onPointerUp);
      window.removeEventListener('resize', onResize);

      renderer.dispose();
      composer.passes.forEach((p: { dispose?: () => void }) => p.dispose?.());

      scene.traverse((obj: THREE.Object3D) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m: THREE.Material) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      glowTex.dispose();
      trailTex.dispose();
      container?.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={containerRef} className="cosmic-bg" />;
}
