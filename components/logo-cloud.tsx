"use client";

import { useEffect, useRef, useState } from "react";

const SRC = "/blueprint-graphics/banner-b-cutout.webp";
// Share of the frame's height the mark fills, as the static image did.
const FILL = 0.78;
const FULL_COUNT = 16000;
const LITE_COUNT = 6000;

// Phones, small-memory and few-core devices start with the lighter cloud; the engine sheds
// more on its own if frames still run long.
function isLowEnd() {
  const device = navigator as Navigator & { deviceMemory?: number };
  return (
    (navigator.hardwareConcurrency ?? 8) <= 4 ||
    (device.deviceMemory ?? 8) <= 4 ||
    window.matchMedia("(pointer: coarse)").matches
  );
}

/**
 * The BizTech mark as a point cloud the pointer can stir; it always drifts back into shape.
 * Shows the static image until the cloud is ready, and keeps it under reduced motion.
 */
export function LogoCloud({ className }: { className?: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    const pointerTarget = frame?.closest<HTMLElement>("[data-hero-section]") ?? frame?.parentElement;
    if (!frame || !canvas || !pointerTarget) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let dispose: (() => void) | undefined;
    // Three.js loads after the page, so the hero paints with the static image first.
    import("./logo-cloud-engine").then(({ createLogoCloud }) => {
      if (cancelled) return;
      const lowEnd = isLowEnd();
      dispose = createLogoCloud(canvas, {
        src: SRC,
        count: lowEnd ? LITE_COUNT : FULL_COUNT,
        frame,
        fill: FILL,
        pointerTarget,
        maxPixelRatio: lowEnd ? 1 : 1.5,
        onReady: () => setReady(true),
      }).dispose;
    });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div ref={frameRef} className={className} data-cloud={ready ? "ready" : undefined} aria-hidden="true">
      <canvas ref={canvasRef} className="hero-art-cloud" />
    </div>
  );
}
