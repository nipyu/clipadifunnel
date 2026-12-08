import { useEffect, useRef } from 'react';

interface EarningParticle {
  xRatio: number;
  y: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  label: string;
  size: number;
  alpha: number;
  isSymbolOnly: boolean;
  trailLength: number;
}

const PAYOUT_LABELS = [
  '+₹300',
  '+₹450',
  '+₹680',
  '+₹920',
  '+₹1,250',
  '+₹1,640',
  '+₹1,980',
  '+₹2,350',
  '+₹2,500',
  '₹',
  '₹',
  '↗',
];

function createParticle(width: number, height: number, randomY: boolean): EarningParticle {
  // Bias particles slightly toward outer lanes on wider screens so the center video stays crisp
  const isWide = width >= 768;
  let xRatio = Math.random();
  if (isWide && Math.random() < 0.72) {
    xRatio = Math.random() < 0.5 ? 0.04 + Math.random() * 0.27 : 0.69 + Math.random() * 0.27;
  } else {
    xRatio = 0.06 + Math.random() * 0.88;
  }

  const label = PAYOUT_LABELS[Math.floor(Math.random() * PAYOUT_LABELS.length)];
  const isSymbolOnly = label === '₹' || label === '↗';

  return {
    xRatio,
    y: randomY ? Math.random() * height : height + 30 + Math.random() * 140,
    speed: 0.28 + Math.random() * 0.42,
    swayAmp: 6 + Math.random() * 14,
    swayFreq: 0.004 + Math.random() * 0.005,
    phase: Math.random() * Math.PI * 2,
    label,
    size: isSymbolOnly ? 14 + Math.random() * 6 : 11 + Math.random() * 3,
    alpha: 0.35 + Math.random() * 0.45,
    isSymbolOnly,
    trailLength: 36 + Math.random() * 56,
  };
}

export function MoneyStreamBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const particleCount = width < 640 ? 18 : 30;
    const particles: EarningParticle[] = Array.from({ length: particleCount }, () =>
      createParticle(width, height, true)
    );

    // Subtle rising vertical graph bars along the very bottom edge
    const barCount = width < 640 ? 14 : 26;
    const bars = Array.from({ length: barCount }, (_, idx) => ({
      xRatio: (idx + 0.5) / barCount,
      baseHeight: 28 + Math.random() * 65,
      amp: 14 + Math.random() * 28,
      speed: 0.015 + Math.random() * 0.02,
      phase: idx * 0.55,
    }));

    let rafId = 0;
    let tick = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 1;

      // 1. Minimalist pulsing revenue bars along the bottom horizon
      const barWidth = Math.max(2, Math.min(4, width / (barCount * 5)));
      for (const bar of bars) {
        const bx = bar.xRatio * width;
        const bh = bar.baseHeight + Math.sin(tick * bar.speed + bar.phase) * bar.amp;
        const grad = ctx.createLinearGradient(bx, height, bx, height - bh);
        grad.addColorStop(0, 'rgba(244, 63, 94, 0.35)');
        grad.addColorStop(0.6, 'rgba(253, 164, 175, 0.16)');
        grad.addColorStop(1, 'rgba(255, 228, 230, 0)');

        ctx.fillStyle = grad;
        ctx.fillRect(bx - barWidth / 2, height - bh, barWidth, bh);
      }

      // 2. Ascending payout & currency stream particles
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.y -= p.speed;
        }

        const x = p.xRatio * width + Math.sin(p.y * p.swayFreq + p.phase) * p.swayAmp;

        // Smooth fade in at bottom, fade out near top
        const verticalProgress = Math.max(0, Math.min(1, p.y / height));
        const edgeFade =
          verticalProgress > 0.85
            ? (1 - verticalProgress) / 0.15
            : verticalProgress < 0.15
              ? verticalProgress / 0.15
              : 1;

        const opacity = p.alpha * Math.max(0, Math.min(1, edgeFade));

        // Vertical light trail beneath each rising node
        const trailGrad = ctx.createLinearGradient(x, p.y, x, p.y + p.trailLength);
        trailGrad.addColorStop(0, `rgba(251, 113, 133, ${opacity * 0.55})`);
        trailGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, p.y + 8);
        ctx.lineTo(x, p.y + p.trailLength);
        ctx.stroke();

        // Tiny glowing dot above trail
        ctx.fillStyle = `rgba(255, 228, 230, ${opacity * 0.7})`;
        ctx.beginPath();
        ctx.arc(x, p.y + 8, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Minimal currency / payout text
        ctx.font = p.isSymbolOnly
          ? `600 ${p.size}px "Plus Jakarta Sans", Inter, sans-serif`
          : `600 ${p.size}px ui-monospace, SFMono-Regular, Menlo, monospace`;

        ctx.fillStyle = p.isSymbolOnly
          ? `rgba(254, 205, 211, ${opacity})`
          : `rgba(255, 241, 242, ${opacity * 0.9})`;
        ctx.fillText(p.label, x, p.y - 4);

        if (p.y < -40) {
          particles[i] = createParticle(width, height, false);
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-50"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
