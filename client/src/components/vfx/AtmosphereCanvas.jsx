import React, { useEffect, useRef } from 'react';

export default function AtmosphereCanvas({ isFlipped, layer = 'back', enabled = true }) {
  const canvasRef = useRef(null);
  const modeRef = useRef(isFlipped);

  useEffect(() => {
    modeRef.current = isFlipped;
  }, [isFlipped]);

  useEffect(() => {
    if (!enabled) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    let animId;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const isFront = layer === 'front';
    const count = isFront ? 22 : 34;

    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: isFront ? 1.6 + Math.random() * 2.6 : 2.5 + Math.random() * 5.5,
      vx: (Math.random() - 0.5) * (isFront ? 0.35 : 0.2),
      vy: -(0.12 + Math.random() * (isFront ? 0.35 : 0.22)),
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 0.014 + Math.random() * 0.022,
      wobbleAmp: 0.25 + Math.random() * 0.45,
      hueVariant: Math.random()
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const forestMode = modeRef.current;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.phase += p.pulseSpeed;

        // หิ่งห้อยในโหมดป่าจะลอยคดเคี้ยวออร์แกนิกกว่าละอองแดด
        const driftX = forestMode
          ? Math.sin(p.phase * 0.9) * p.wobbleAmp
          : Math.cos(p.phase * 0.5) * 0.18;

        p.x += p.vx + driftX;
        p.y += forestMode ? p.vy * 0.75 + Math.cos(p.phase * 0.7) * 0.15 : p.vy;

        // วนกลับมาอีกฝั่งเมื่อหลุดขอบจอ
        if (p.y < -30) {
          p.y = height + 30;
          p.x = Math.random() * width;
        } else if (p.y > height + 30) {
          p.y = -30;
        }
        if (p.x < -30) p.x = width + 30;
        if (p.x > width + 30) p.x = -30;

        // จังหวะหายใจสว่าง-ดับ
        const pulse = 0.28 + 0.72 * ((Math.sin(p.phase) + 1) * 0.5);
        const alpha = (isFront ? 0.85 : 0.48) * pulse;

        // ชุดสีตามสถานะ World Flip
        let coreColor;
        let glowColor;
        if (forestMode) {
          // โหมดป่า: หิ่งห้อยเขียวมิ้นต์-เหลืองอำพัน
          const isWarmFirefly = p.hueVariant > 0.45;
          coreColor = isWarmFirefly
            ? `rgba(255, 245, 168, ${alpha})`
            : `rgba(148, 247, 194, ${alpha})`;
          glowColor = isWarmFirefly
            ? `rgba(244, 211, 94, ${alpha * 0.45})`
            : `rgba(56, 189, 128, ${alpha * 0.42})`;
        } else {
          // โหมดเกาะ: ละอองแดดสีทองอุ่น-ฟ้าทะเลระยิบ
          const isSunMote = p.hueVariant > 0.3;
          coreColor = isSunMote
            ? `rgba(255, 241, 198, ${alpha})`
            : `rgba(175, 238, 238, ${alpha})`;
          glowColor = isSunMote
            ? `rgba(245, 178, 92, ${alpha * 0.42})`
            : `rgba(72, 196, 198, ${alpha * 0.36})`;
        }

        const glowRadius = p.r * (isFront ? 4.2 : 5.2);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowRadius);
        grad.addColorStop(0, coreColor);
        grad.addColorStop(0.35, glowColor);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.beginPath();
        ctx.fillStyle = grad;
        ctx.arc(p.x, p.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // จุดแกนสว่างกลางหิ่งห้อย (เฉพาะชั้นหน้า)
        if (isFront) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(255, 255, 245, ${alpha})`;
          ctx.arc(p.x, p.y, p.r * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [layer, enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none fixed inset-0 w-full h-full ${
        layer === 'front' ? 'z-30' : 'z-10'
      }`}
    />
  );
}