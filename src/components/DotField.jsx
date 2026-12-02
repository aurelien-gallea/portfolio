import React, { useEffect, useRef } from 'react';

// Grille de points en arrière-plan du hero : les points proches du curseur
// s'écartent légèrement et s'allument en orange. Statique si l'utilisateur
// préfère réduire les animations, et en pause quand le hero n'est plus visible.
const SPACING = 26;
const RADIUS = 150;

const DotField = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dots = [];
    let frame = 0;
    let visible = true;
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      const offsetX = (width % SPACING) / 2;
      const offsetY = (height % SPACING) / 2;
      for (let x = offsetX; x <= width; x += SPACING) {
        for (let y = offsetY; y <= height; y += SPACING) {
          dots.push({ x, y });
        }
      }
    };

    const draw = () => {
      t += 0.006;
      pointer.x += (pointer.tx - pointer.x) * 0.12;
      pointer.y += (pointer.ty - pointer.y) * 0.12;
      ctx.clearRect(0, 0, width, height);

      for (const d of dots) {
        // Une vague lente traverse la grille pour qu'elle vive même sans souris
        const wave = Math.sin(d.x * 0.008 + d.y * 0.006 + t * 2) * 0.5 + 0.5;
        const dx = d.x - pointer.x;
        const dy = d.y - pointer.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const force = dist < RADIUS ? 1 - dist / RADIUS : 0;
        const ease = force * force;
        const px = d.x + (dist > 0 ? (dx / dist) * ease * 14 : 0);
        const py = d.y + (dist > 0 ? (dy / dist) * ease * 14 : 0);
        const size = 0.9 + wave * 0.5 + ease * 1.6;

        if (ease > 0.02) {
          ctx.fillStyle = `rgba(255, ${140 + Math.round(ease * 40)}, ${Math.round(ease * 60)}, ${0.25 + ease * 0.75})`;
        } else {
          ctx.fillStyle = `rgba(239, 239, 239, ${0.06 + wave * 0.08})`;
        }
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      if (visible) draw();
      frame = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      if (pointer.x < -1000) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
    };
    const onLeave = () => {
      pointer.tx = -9999;
      pointer.ty = -9999;
    };

    resize();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(canvas);
    window.addEventListener('resize', resize);

    if (reduceMotion) {
      draw();
    } else {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      frame = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="dot-field" aria-hidden="true" />;
};

export default DotField;
