"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  buildEcosystemNodes,
  buildShapes,
  LAYOUT_NARROW,
  LAYOUT_WIDE,
  PARTICLE_PALETTE,
  type EcosystemNode,
} from "./scene-shapes";

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}
function clamp01(t: number) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function supportsWebgl() {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

/**
 * Nuage de particules en arrière-plan de l'accueil : une métaphore des données,
 * jamais un objet physique. Morphe entre 7 formes au fil du scroll (voir
 * scene-shapes.ts). Chargé uniquement sur l'accueil, dynamiquement, sans SSR.
 * Repli automatique (images fixes par section, cf. globals.css `.no-3d`) si
 * l'utilisateur préfère un mouvement réduit ou si WebGL est indisponible.
 */
export function Scene3D({ nodeLabels }: { nodeLabels: Record<string, string> }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const labelsHostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !supportsWebgl()) {
      root.classList.add("no-3d");
      return;
    }

    const host = hostRef.current;
    const labelsHost = labelsHostRef.current;
    if (!host || !labelsHost) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      root.classList.add("no-3d");
      return;
    }
    if (!renderer.getContext()) {
      root.classList.add("no-3d");
      return;
    }

    const small = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
    const N = small ? 1800 : 6000;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
    renderer.setClearColor(0x000000, 0);
    host.insertBefore(renderer.domElement, host.firstChild);
    renderer.domElement.setAttribute("aria-hidden", "true");

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 10);
    const group = new THREE.Group();
    scene.add(group);

    const nodes: EcosystemNode[] = buildEcosystemNodes(nodeLabels);
    const SHAPES = buildShapes(N, nodes);

    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const delay = new Float32Array(N);
    const drift = new Float32Array(N * 3);
    const phase = new Float32Array(N);
    const palette = PARTICLE_PALETTE.map((c) => new THREE.Color(c));
    let seed = 11;
    function rnd() {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    }
    function gauss() {
      const u = rnd() || 1e-6;
      const v = rnd();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    for (let i = 0; i < N; i++) {
      const r = rnd();
      const c = r < 0.45 ? palette[0] : r < 0.65 ? palette[1] : r < 0.85 ? palette[2] : palette[3];
      const b = 0.7 + rnd() * 0.3;
      col[i * 3] = c.r * b;
      col[i * 3 + 1] = c.g * b;
      col[i * 3 + 2] = c.b * b;
      delay[i] = rnd();
      phase[i] = rnd() * 6.283;
      drift[i * 3] = gauss() * 0.9;
      drift[i * 3 + 1] = gauss() * 0.9;
      drift[i * 3 + 2] = gauss() * 0.9;
    }
    pos.set(SHAPES[0]);

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(col, 3));

    const spr = document.createElement("canvas");
    spr.width = spr.height = 64;
    const g = spr.getContext("2d")!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(0.25, "rgba(255,255,255,.75)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const sprTexture = new THREE.CanvasTexture(spr);

    const mat = new THREE.PointsMaterial({
      size: small ? 0.085 : 0.072,
      map: sprTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const points = new THREE.Points(geom, mat);
    group.add(points);

    const haloMat = new THREE.PointsMaterial({
      size: small ? 0.24 : 0.22,
      map: sprTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    group.add(new THREE.Points(geom, haloMat));

    const lp: number[] = [];
    nodes.forEach((n, k) => {
      const m = nodes[(k + 1) % nodes.length];
      lp.push(0, 0, 0, n.pos[0], n.pos[1], 0, n.pos[0], n.pos[1], 0, m.pos[0], m.pos[1], 0);
    });
    const lgeom = new THREE.BufferGeometry();
    lgeom.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    const lmat = new THREE.LineBasicMaterial({
      color: 0x6389d9,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    group.add(new THREE.LineSegments(lgeom, lmat));

    const labelEls = nodes.map((n) => {
      const el = document.createElement("span");
      el.className = "node-label" + (n.core ? " node-label--core" : "");
      el.textContent = n.label;
      el.setAttribute("aria-hidden", "true");
      labelsHost.appendChild(el);
      return el;
    });

    const markers = Array.from(document.querySelectorAll<HTMLElement>("[data-stage]"));
    function scrollStage() {
      const anchor = innerHeight / 2;
      const list: [number, number][] = markers.map((m) => {
        const r = m.getBoundingClientRect();
        return [r.top + r.height / 2, parseFloat(m.dataset.stage ?? "0")];
      });
      if (!list.length) return 0;
      if (anchor <= list[0][0]) return list[0][1];
      for (let k = 0; k < list.length - 1; k++) {
        if (anchor >= list[k][0] && anchor <= list[k + 1][0]) {
          const t = (anchor - list[k][0]) / (list[k + 1][0] - list[k][0]);
          return list[k][1] + (list[k + 1][1] - list[k][1]) * t;
        }
      }
      return list[list.length - 1][1];
    }

    let stage = scrollStage();
    let target = stage;
    let spinTarget = 0;
    let spinAngle = 0;
    let tipTarget = 0;
    let tipAngle = 0;
    let lastPX: number | null = null;
    let lastPY: number | null = null;
    let visible = 0;
    let running = false;
    let last = 0;
    let destroyed = false;

    function resize() {
      const w = innerWidth;
      const h = innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      requestRender();
    }
    function onScroll() {
      requestRender();
    }
    function onPointerMove(e: PointerEvent) {
      if (lastPX !== null && e.pointerType !== "touch") {
        spinTarget += ((e.clientX - lastPX) / innerWidth) * Math.PI * 2;
        tipTarget += ((e.clientY - lastPY!) / innerHeight) * Math.PI * 2;
      }
      lastPX = e.clientX;
      lastPY = e.clientY;
      requestRender();
    }
    function onPointerLeave() {
      lastPX = lastPY = null;
    }

    addEventListener("resize", resize);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);
    resize();

    const onScreen = new Set<Element>();
    const scenes = document.querySelectorAll(".scene");
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) onScreen.add(e.target);
        else onScreen.delete(e.target);
      });
      visible = onScreen.size;
      requestRender();
    });
    scenes.forEach((s) => io.observe(s));
    document.addEventListener("visibilitychange", requestRender);

    function requestRender() {
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    }

    const v3 = new THREE.Vector3();
    function frame(now: number) {
      if (destroyed) return;
      const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
      last = now;
      target = scrollStage();
      stage = lerp(stage, target, 1 - Math.pow(0.0015, dt));
      const time = now / 1000;

      const i0 = Math.max(0, Math.min(SHAPES.length - 1, Math.floor(stage)));
      const i1 = Math.min(SHAPES.length - 1, i0 + 1);
      const f = stage - i0;
      const A = SHAPES[i0];
      const B = SHAPES[i1];
      for (let i = 0; i < N; i++) {
        const t = smooth(clamp01(f * 1.6 - delay[i] * 0.6));
        const swirl = Math.sin(Math.PI * t) * 0.55;
        const j = i * 3;
        const wob = 0.03;
        pos[j] = A[j] + (B[j] - A[j]) * t + drift[j] * swirl + Math.sin(time * 0.8 + phase[i]) * wob;
        pos[j + 1] =
          A[j + 1] + (B[j + 1] - A[j + 1]) * t + drift[j + 1] * swirl + Math.cos(time * 0.7 + phase[i]) * wob;
        pos[j + 2] = A[j + 2] + (B[j + 2] - A[j + 2]) * t + drift[j + 2] * swirl;
      }
      geom.attributes.position.needsUpdate = true;

      const narrow = camera.aspect < 0.95;
      const L = narrow ? LAYOUT_NARROW : LAYOUT_WIDE;
      const fs = smooth(clamp01(f));
      const halfW = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
      const xk = narrow ? 1 : halfW;
      const sk = narrow ? 1 : Math.min(1, halfW / 5.6);
      group.position.set(lerp(L[i0][0], L[i1][0], fs) * xk, lerp(L[i0][1], L[i1][1], fs), 0);
      group.scale.setScalar(lerp(L[i0][2], L[i1][2], fs) * sk);

      const cw = smooth(clamp01(1 - stage));
      const sw = smooth(clamp01(stage - 5));
      const ease = 1 - Math.pow(0.004, dt);
      spinAngle += (spinTarget - spinAngle) * ease;
      tipAngle += (tipTarget - tipAngle) * ease;
      const auto = time * 0.15;
      const sway = Math.sin(time * 0.12) * 0.25;
      group.rotation.order = "YXZ";
      group.rotation.y = spinAngle + auto * (cw + 0.6 * sw) + sway * (1 - cw - sw);
      group.rotation.x = tipAngle + 0.12 * cw;
      group.rotation.z = 0;
      mat.opacity = narrow ? 0.65 : 1;
      haloMat.opacity = narrow ? 0.06 : 0.1;

      const net = clamp01(1 - Math.abs(stage - 4) * 1.6);
      lmat.opacity = net * 0.38;
      group.updateMatrixWorld();
      nodes.forEach((n, idx) => {
        const el = labelEls[idx];
        if (net < 0.05) {
          el.style.opacity = "0";
          return;
        }
        v3.set(n.pos[0], n.pos[1], 0);
        group.localToWorld(v3);
        v3.project(camera);
        const half = (el.offsetWidth || 120) / 2 + 12;
        el.style.left = Math.max(half, Math.min(innerWidth - half, ((v3.x + 1) / 2) * innerWidth)) + "px";
        el.style.top = ((1 - v3.y) / 2) * innerHeight + "px";
        el.style.opacity = narrow ? "0" : String(net);
      });

      renderer.render(scene, camera);
      const settling =
        Math.abs(target - stage) > 0.001 ||
        Math.abs(spinTarget - spinAngle) > 0.002 ||
        Math.abs(tipTarget - tipAngle) > 0.002;
      if (!document.hidden && (visible > 0 || settling)) requestAnimationFrame(frame);
      else running = false;
    }
    requestRender();

    return () => {
      destroyed = true;
      removeEventListener("resize", resize);
      removeEventListener("scroll", onScroll);
      removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", requestRender);
      io.disconnect();
      labelEls.forEach((el) => el.remove());
      renderer.domElement.remove();
      renderer.dispose();
      geom.dispose();
      lgeom.dispose();
      mat.dispose();
      haloMat.dispose();
      lmat.dispose();
      sprTexture.dispose();
    };
  }, [nodeLabels]);

  return (
    <>
      <div
        ref={hostRef}
        className="scene-stage-host pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
      />
      <div ref={labelsHostRef} className="scene-node-labels pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
    </>
  );
}
