"use client";

import { useEffect, useRef } from "react";
import type * as Three from "three";

export function AsteroidBelt() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    async function mount(canvas: HTMLCanvasElement) {
      const THREE = await import("three");
      if (cancelled) return;
      let renderer: Three.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, depth: false, powerPreference: "low-power" });
      } catch {
        return;
      }
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
      camera.position.z = 7;
      const orbit = new THREE.Group();
      orbit.rotation.set(0.34, 0, 0.22, "ZXY");
      scene.add(orbit);

      const positions: number[] = [];
      const sizes: number[] = [];
      const phases: number[] = [];
      const particlesPerArm = 800;
      let seed = 18;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let arm = 0; arm < 3; arm++) {
        for (let i = 0; i < particlesPerArm; i++) {
          const t = (i + random()) / particlesPerArm;
          const angle = t * 6.4 + arm * Math.PI * 2 / 3;
          const radius = 0.15 + 2.7 * t + (random() - 0.5) * 0.16;
          const lift = (random() - 0.5) * 0.1;
          positions.push(radius * Math.cos(angle), lift, radius * Math.sin(angle));
          phases.push(random() * Math.PI * 2);
          sizes.push(2.5 + random() ** 2 * 6);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("diameter", new THREE.Float32BufferAttribute(sizes, 1));
      geometry.setAttribute("phase", new THREE.Float32BufferAttribute(phases, 1));
      const surface = new THREE.ShaderMaterial({
        uniforms: {
          scale: { value: 1 },
          elapsed: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        vertexShader: `
          attribute float diameter;
          attribute float phase;
          uniform float scale, elapsed;
          varying float brightness;
          void main() {
            float radius = length(position.xz);
            float wave = elapsed * (0.45 + 0.25 * sin(phase)) + phase;
            // Bound the extra orbital travel so the spiral never winds apart.
            float angle = 0.28 * sin(elapsed * 0.18) / (radius + 0.5);
            angle += 0.035 * sin(wave);
            float c = cos(angle), s = sin(angle);
            vec3 star = position;
            star.xz = mat2(c, -s, s, c) * star.xz;
            star.y += 0.035 * sin(wave * 1.3);
            vec4 center = modelViewMatrix * vec4(star, 1.0);
            brightness = clamp((0.86 + 0.14 * sin(wave * 2.3)) * (1.0 + 0.1 * center.z + 0.1 * length(cameraPosition)), 0.45, 1.0);
            gl_Position = projectionMatrix * center;
            gl_PointSize = diameter * scale / -center.z;
          }`,
        fragmentShader: `
          varying float brightness;
          void main() {
            vec2 offset = gl_PointCoord - 0.5;
            float r2 = dot(offset, offset) * 4.0;
            if (r2 >= 1.0) discard;
            float glow = exp(-r2 * 5.0) * 0.85 + (1.0 - r2) * 0.15;
            gl_FragColor = vec4(0.83, 0.93, 1.0, glow * brightness);
          }`,
      });
      const belt = new THREE.Points(geometry, surface);
      orbit.add(belt);

      const motion = matchMedia("(prefers-reduced-motion: reduce)");
      const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
      let visible = false;
      let lost = false;
      let frameInterval = 0;
      let last = 0;
      function draw(time: number) {
        if (last && time - last < frameInterval - 1) return;
        const dt = last ? Math.min(time - last, 100) / 1000 : 0;
        surface.uniforms.elapsed.value += dt;
        belt.rotation.y = surface.uniforms.elapsed.value * 0.06;
        last = time;
        renderer.render(scene, camera);
      }
      function update() {
        last = 0;
        const active = visible && !document.hidden && !lost;
        renderer.setAnimationLoop(active && !motion.matches ? draw : null);
        if (active) draw(0);
      }
      function contextLost() {
        lost = true;
        update();
      }
      function contextRestored() {
        lost = false;
        resize();
      }
      function resize() {
        const { width, height } = canvas.getBoundingClientRect();
        if (!height || !width) return;
        camera.aspect = width / height;
        camera.position.z = Math.max(6.4, 12.2 / camera.aspect);
        camera.updateProjectionMatrix();
        const compact = width < 768 || !finePointer.matches;
        frameInterval = 1000 / (compact ? 30 : 60);
        const budget = compact ? 500_000 : 1_600_000;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, Math.sqrt(budget / (width * height))));
        surface.uniforms.scale.value = renderer.getPixelRatio() * camera.position.z * Math.min(1, width / 800 + 0.25);
        renderer.setSize(width, height, false);
        update();
      }
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
      intersection.observe(canvas);
      document.addEventListener("visibilitychange", update);
      canvas.addEventListener("webglcontextlost", contextLost);
      canvas.addEventListener("webglcontextrestored", contextRestored);
      motion.addEventListener("change", update);
      resize();
      dispose = () => {
        observer.disconnect();
        intersection.disconnect();
        document.removeEventListener("visibilitychange", update);
        canvas.removeEventListener("webglcontextlost", contextLost);
        canvas.removeEventListener("webglcontextrestored", contextRestored);
        motion.removeEventListener("change", update);
        renderer.setAnimationLoop(null);
        geometry.dispose();
        surface.dispose();
        renderer.dispose();
      };
    }
    void mount(canvas);
    return () => { cancelled = true; dispose?.(); };
  }, []);
  return <span className="title-spiral" aria-hidden="true"><canvas ref={ref} /></span>;
}
