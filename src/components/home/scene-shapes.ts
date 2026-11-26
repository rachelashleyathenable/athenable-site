// Génération procédurale des 7 formes du nuage de particules de l'accueil,
// porté depuis athenable-site-maquette/assets/scene.js (même algorithme,
// nécessaire pour une fidélité visuelle exacte à la maquette validée).
// Chaque forme est un repère symbolique pour les données, jamais un objet physique :
//   0 Crystal (précision), 1 Scattered (données éparpillées), 2 Lattice (structurées),
//   3 Capsule (secteur pharma), 4 Network (écosystème), 5 Axes (3 activités), 6 Sphere (intelligence en action)

export type EcosystemNode = {
  key: string;
  label: string;
  core?: boolean;
  pos: [number, number, number];
};

const ECOSYSTEM_NODE_KEYS = [
  "research",
  "suppliers",
  "manufacturers",
  "analytical",
  "distribution",
  "pharmacies",
  "patients",
] as const;

// Seule "manufacturers" est au centre de l'écosystème (cf. maquette).
const CORE_NODE_KEY: (typeof ECOSYSTEM_NODE_KEYS)[number] = "manufacturers";

export function buildEcosystemNodes(labels: Record<string, string>): EcosystemNode[] {
  return ECOSYSTEM_NODE_KEYS.map((key, k) => {
    const a = Math.PI / 2 - k * ((2 * Math.PI) / ECOSYSTEM_NODE_KEYS.length);
    return {
      key,
      label: labels[key] ?? key,
      core: key === CORE_NODE_KEY,
      pos: [Math.cos(a) * 2.45, Math.sin(a) * 2.05, 0],
    };
  });
}

// Petit générateur pseudo-aléatoire à graine fixe : le nuage de particules doit
// avoir le même aspect à chaque chargement (pas de scintillement entre visites).
function makeRng(seed: number) {
  let s = seed;
  function rnd() {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  }
  function gauss() {
    const u = rnd() || 1e-6;
    const v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  return { rnd, gauss };
}

function segSampler(segs: number[][], rnd: () => number) {
  let total = 0;
  const acc: number[] = [];
  segs.forEach((s) => {
    const l = Math.hypot(s[2] - s[0], s[3] - s[1]);
    total += l;
    acc.push(total);
  });
  return function sample(): [number, number] {
    const r = rnd() * total;
    let i = 0;
    while (acc[i] < r) i++;
    const s = segs[i];
    const t = rnd();
    return [s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t];
  };
}

function rot(x: number, y: number, a: number): [number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c - y * s, x * s + y * c];
}

function snowflakeSegs(R: number) {
  const segs: number[][] = [];
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const p0 = rot(R * 0.12, 0, a);
    const p1 = rot(R, 0, a);
    segs.push([p0[0], p0[1], p1[0], p1[1]]);
    [
      [0.36, 0.3],
      [0.58, 0.24],
      [0.78, 0.15],
    ].forEach((b) => {
      const base = rot(R * b[0], 0, a);
      [-1, 1].forEach((sgn) => {
        const tip = rot(R * b[1], 0, a + (sgn * Math.PI) / 3);
        segs.push([base[0], base[1], base[0] + tip[0], base[1] + tip[1]]);
      });
    });
    const h0 = rot(R * 0.2, 0, a);
    const h1 = rot(R * 0.2, 0, a + Math.PI / 3);
    segs.push([h0[0], h0[1], h1[0], h1[1]]);
  }
  return segs;
}

function capsulePoint(
  scale: number,
  interior: boolean,
  rnd: () => number,
  gauss: () => number,
): [number, number, number] {
  const r = 0.9 * scale;
  const L = 1.15 * scale;
  let x: number, y: number, z: number;
  if (interior) {
    const u = rnd() * 2 - 1;
    const rr = r * 0.82 * Math.sqrt(rnd());
    const th = rnd() * 6.283;
    y = u * (L + r * 0.4);
    x = Math.cos(th) * rr;
    z = Math.sin(th) * rr;
  } else if (rnd() < L / (L + r)) {
    const th2 = rnd() * 6.283;
    y = (rnd() * 2 - 1) * L;
    x = Math.cos(th2) * r;
    z = Math.sin(th2) * r;
  } else {
    const v = [gauss(), gauss(), gauss()];
    const n = Math.hypot(v[0], v[1], v[2]) || 1;
    x = (v[0] / n) * r;
    z = (v[2] / n) * r;
    y = Math.abs((v[1] / n) * r) * (rnd() < 0.5 ? -1 : 1);
    y += y > 0 ? L : -L;
  }
  const p = rot(x, y, -0.62);
  return [p[0], p[1], z];
}

export function buildShapes(N: number, nodes: EcosystemNode[]): Float32Array[] {
  const { rnd, gauss } = makeRng(7);

  function shapeCrystal(scale: number) {
    const out = new Float32Array(N * 3);
    const sample = segSampler(snowflakeSegs(2.9 * scale), rnd);
    for (let i = 0; i < N; i++) {
      let x: number, y: number, z: number;
      if (rnd() < 0.9) {
        const p = sample();
        x = p[0] + gauss() * 0.025;
        y = p[1] + gauss() * 0.025;
        z = gauss() * 0.06;
      } else {
        const r = 3.4 * scale * Math.sqrt(rnd());
        const a = rnd() * 6.283;
        x = Math.cos(a) * r;
        y = Math.sin(a) * r;
        z = gauss() * 0.6;
      }
      out[i * 3] = x;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = z;
    }
    return out;
  }

  function shapeScattered() {
    const out = new Float32Array(N * 3);
    const c = [
      [-1.7, 1.25],
      [1.6, 1.4],
      [-1.5, -1.3],
      [1.8, -1.2],
    ];
    for (let i = 0; i < N; i++) {
      let x: number, y: number, z: number;
      if (rnd() < 0.8) {
        const k = i % 4;
        x = c[k][0] + gauss() * 0.5;
        y = c[k][1] + gauss() * 0.42;
        z = gauss() * 0.5;
      } else {
        x = (rnd() - 0.5) * 7;
        y = (rnd() - 0.5) * 5.6;
        z = (rnd() - 0.5) * 3;
      }
      out[i * 3] = x;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = z;
    }
    return out;
  }

  function shapeLattice() {
    const segs: number[][] = [];
    const s = 0.42;
    const h = (s * Math.sqrt(3)) / 2;
    const R = 3.1;
    for (let q = -9; q <= 9; q++) {
      for (let r = -9; r <= 9; r++) {
        const cx = 1.5 * s * q;
        const cy = h * (2 * r + (q & 1));
        if (Math.hypot(cx, cy) > R) continue;
        for (let k = 0; k < 3; k++) {
          const a0 = (k * Math.PI) / 3;
          const a1 = ((k + 1) * Math.PI) / 3;
          segs.push([cx + s * Math.cos(a0), cy + s * Math.sin(a0), cx + s * Math.cos(a1), cy + s * Math.sin(a1)]);
        }
      }
    }
    const sample = segSampler(segs, rnd);
    const out = new Float32Array(N * 3);
    const tilt = -1.0;
    const ca = Math.cos(tilt);
    const sa = Math.sin(tilt);
    for (let i = 0; i < N; i++) {
      const p = sample();
      const x = p[0] + gauss() * 0.012;
      const y = p[1] + gauss() * 0.012;
      const z = 0.12 * Math.sin(x * 1.4) * Math.cos(y * 1.1);
      const yy = y * ca - z * sa;
      const zz = y * sa + z * ca;
      const rr = rot(x, yy, 0.25);
      out[i * 3] = rr[0] * 1.05;
      out[i * 3 + 1] = rr[1] * 1.05 + 0.1;
      out[i * 3 + 2] = zz;
    }
    return out;
  }

  function shapeCapsule() {
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const p = capsulePoint(1.15, rnd() < 0.22, rnd, gauss);
      out[i * 3] = p[0];
      out[i * 3 + 1] = p[1];
      out[i * 3 + 2] = p[2];
    }
    return out;
  }

  function shapeNetwork() {
    const out = new Float32Array(N * 3);
    const edges: [number, number][][] = [];
    nodes.forEach((n, k) => {
      const m = nodes[(k + 1) % nodes.length];
      edges.push([[0, 0], [n.pos[0], n.pos[1]]]);
      edges.push([[n.pos[0], n.pos[1]], [m.pos[0], m.pos[1]]]);
    });
    for (let i = 0; i < N; i++) {
      const r = rnd();
      let x: number, y: number, z: number;
      if (r < 0.42) {
        const p = capsulePoint(0.5, rnd() < 0.2, rnd, gauss);
        x = p[0];
        y = p[1];
        z = p[2];
      } else if (r < 0.72) {
        const n = nodes[i % nodes.length].pos;
        x = n[0] + gauss() * 0.11;
        y = n[1] + gauss() * 0.11;
        z = gauss() * 0.11;
      } else {
        const e = edges[i % edges.length];
        const t = rnd();
        x = e[0][0] + (e[1][0] - e[0][0]) * t;
        y = e[0][1] + (e[1][1] - e[0][1]) * t;
        z = gauss() * 0.02;
      }
      out[i * 3] = x;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = z;
    }
    return out;
  }

  function shapeAxes() {
    const out = new Float32Array(N * 3);
    const R = 2.7;
    const angles = [Math.PI / 2, Math.PI / 2 + Math.PI / 3, Math.PI / 2 - Math.PI / 3];
    for (let i = 0; i < N; i++) {
      const r = rnd();
      const k = r < 0.5 ? 0 : r < 0.75 ? 1 : 2;
      const a = angles[k];
      let x: number, y: number, z: number;
      if (rnd() < 0.7) {
        const t = (rnd() * 2 - 1) * R;
        x = Math.cos(a) * t + gauss() * 0.03;
        y = Math.sin(a) * t + gauss() * 0.03;
        z = gauss() * 0.05;
      } else {
        const end = rnd() < 0.5 ? R : -R;
        x = Math.cos(a) * end + gauss() * 0.16;
        y = Math.sin(a) * end + gauss() * 0.16;
        z = gauss() * 0.16;
      }
      out[i * 3] = x;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = z;
    }
    return out;
  }

  function shapeSphere() {
    const out = new Float32Array(N * 3);
    const core = shapeCrystal(0.32);
    const shell = Math.floor(N * 0.72);
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      if (i < shell) {
        const y = 1 - (i / (shell - 1)) * 2;
        const rr = Math.sqrt(1 - y * y);
        const th = ga * i;
        const R = 2.45;
        out[i * 3] = Math.cos(th) * rr * R;
        out[i * 3 + 1] = y * R;
        out[i * 3 + 2] = Math.sin(th) * rr * R;
      } else {
        out[i * 3] = core[i * 3];
        out[i * 3 + 1] = core[i * 3 + 1];
        out[i * 3 + 2] = core[i * 3 + 2];
      }
    }
    return out;
  }

  // Ordre = index de stage (0 à 6), voir le mapping data-stage des sections.
  return [
    shapeCrystal(1),
    shapeScattered(),
    shapeLattice(),
    shapeCapsule(),
    shapeNetwork(),
    shapeAxes(),
    shapeSphere(),
  ];
}

// Position/échelle de chaque forme à l'écran, pour ne jamais gêner le texte.
export const LAYOUT_WIDE: [number, number, number][] = [
  [0.62, -0.2, 0.74],
  [0.5, 0, 0.85],
  [-0.5, 0, 0.88],
  [0.5, 0, 0.95],
  [0.5, 0, 0.88],
  [0.55, 0, 0.85],
  [0, 0.2, 1.15],
];
export const LAYOUT_NARROW: [number, number, number][] = [
  [0, 0.6, 0.72],
  [0, 0.4, 0.7],
  [0, 0.5, 0.75],
  [0, 0.6, 0.8],
  [0, 0.9, 0.72],
  [0, 0.6, 0.7],
  [0, 0.2, 0.9],
];

export const PARTICLE_PALETTE = ["#BFD3FF", "#FFFFFF", "#6389D9", "#9DB6EC"] as const;
