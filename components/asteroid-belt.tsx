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
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      } catch {
        return;
      }
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
      camera.position.z = 7;
      const orbit = new THREE.Group();
      orbit.rotation.set(0.34, 0, 0.22, "ZXY");
      scene.add(orbit);

      const alphabet = ".:+*%&#@";
      const sheet = document.createElement("canvas");
      const cell = 64;
      sheet.width = cell * alphabet.length;
      sheet.height = cell;
      const pen = sheet.getContext("2d");
      if (!pen) { renderer.dispose(); return; }
      pen.font = "bold 52px monospace";
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = "#d4edff";
      Array.from(alphabet).forEach((symbol, i) => pen.fillText(symbol, (i + 0.5) * cell, cell / 2));

      const positions: number[] = [];
      const offsets: number[] = [];
      const uvs: number[] = [];
      const corners = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
      // The Sandbox posters have long spiral arms with denser type near the core.
      let seed = 18;
      const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let arm = 0; arm < 3; arm++) {
        for (let i = 0; i < 150; i++) {
          const t = (i + random()) / 150;
          const angle = t * 6.4 + arm * Math.PI * 2 / 3;
          const radius = 0.15 + 2.7 * t + (random() - 0.5) * 0.16;
          const lift = (random() - 0.5) * 0.1;
          const size = 0.045 + random() ** 2 * 0.13;
          const glyph = Math.floor(random() * alphabet.length);
          for (const [u, v] of corners) {
            positions.push(radius * Math.cos(angle), lift, radius * Math.sin(angle));
            offsets.push((u - 0.5) * size, (v - 0.5) * size);
            uvs.push((glyph + u) / alphabet.length, v);
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("offset", new THREE.Float32BufferAttribute(offsets, 2));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      const atlas = new THREE.CanvasTexture(sheet);
      atlas.colorSpace = THREE.SRGBColorSpace;
      const surface = new THREE.ShaderMaterial({
        uniforms: { atlas: { value: atlas } },
        transparent: true,
        depthWrite: false,
        vertexShader: `
          attribute vec2 offset;
          varying vec2 atlasUV;
          void main() {
            atlasUV = uv;
            vec4 center = modelViewMatrix * vec4(position, 1.0);
            center.xy += offset;
            gl_Position = projectionMatrix * center;
          }`,
        fragmentShader: `
          uniform sampler2D atlas;
          varying vec2 atlasUV;
          void main() {
            gl_FragColor = texture2D(atlas, atlasUV);
            #include <colorspace_fragment>
          }`,
      });
      const belt = new THREE.Mesh(geometry, surface);
      orbit.add(belt);

      const motion = matchMedia("(prefers-reduced-motion: reduce)");
      let visible = true;
      let last = 0;
      function draw(time: number) {
        if (last && !motion.matches) belt.rotation.y += Math.min(time - last, 100) * 0.00006;
        last = time;
        renderer.render(scene, camera);
      }
      function update() {
        last = 0;
        renderer.setAnimationLoop(visible && !motion.matches ? draw : null);
        draw(0);
      }
      function resize() {
        const { width, height } = canvas.getBoundingClientRect();
        if (!height || !width) return;
        camera.aspect = width / height;
        camera.position.z = Math.max(6.4, 12.2 / camera.aspect);
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        renderer.setSize(width, height, false);
        update();
      }
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
      intersection.observe(canvas);
      motion.addEventListener("change", update);
      resize();
      dispose = () => {
        observer.disconnect();
        intersection.disconnect();
        motion.removeEventListener("change", update);
        renderer.setAnimationLoop(null);
        geometry.dispose();
        atlas.dispose();
        surface.dispose();
        renderer.dispose();
      };
    }
    void mount(canvas);
    return () => { cancelled = true; dispose?.(); };
  }, []);
  return <span className="title-spiral" aria-hidden="true"><canvas ref={ref} /></span>;
}
