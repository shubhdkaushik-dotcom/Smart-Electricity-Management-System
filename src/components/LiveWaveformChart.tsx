import React, { useEffect, useRef } from 'react';

interface LiveWaveformChartProps {
  currentValue: number; // e.g. Current or Power
  voltage: number;
  color?: string; // hex color e.g. #00F0FF
  height?: number;
  width?: number;
  unit?: string;
  isCompact?: boolean;
}

export const LiveWaveformChart: React.FC<LiveWaveformChartProps> = ({
  currentValue,
  voltage,
  color = '#00F0FF',
  height = 70,
  unit = 'W',
  isCompact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dataPointsRef = useRef<number[]>([]);
  const phaseRef = useRef<number>(0);

  // Initialize buffer
  useEffect(() => {
    if (dataPointsRef.current.length === 0) {
      dataPointsRef.current = Array.from({ length: 60 }, () => currentValue);
    }
  }, []);

  useEffect(() => {
    let animId: number;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;

      // Clear with dark subtle fade
      ctx.clearRect(0, 0, w, h);

      // Advance phase for realistic AC waveform micro-oscillation
      phaseRef.current += 0.12;

      // Add new sample with gentle organic AC frequency noise
      const noise = (Math.sin(phaseRef.current) + Math.cos(phaseRef.current * 1.7) * 0.4) * (currentValue > 0 ? 0.08 * currentValue : 0);
      const val = Math.max(0, currentValue + noise);

      const buffer = dataPointsRef.current;
      buffer.push(val);
      if (buffer.length > (isCompact ? 40 : 80)) {
        buffer.shift();
      }

      const minVal = 0;
      const maxVal = Math.max(...buffer, 100) * 1.25;

      // Draw subtle grid lines if not compact
      if (!isCompact) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let y = 15; y < h; y += 20) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        ctx.stroke();
      }

      // Draw Waveform Path
      if (buffer.length > 1) {
        const step = w / (buffer.length - 1);

        // Path creation with smooth bezier / catmull-rom
        ctx.beginPath();
        const getCoord = (idx: number) => {
          const x = idx * step;
          const normalized = (buffer[idx] - minVal) / (maxVal - minVal);
          const y = h - 6 - normalized * (h - 14);
          return { x, y: Math.min(h - 4, Math.max(4, y)) };
        };

        const first = getCoord(0);
        ctx.moveTo(first.x, first.y);

        for (let i = 0; i < buffer.length - 1; i++) {
          const p0 = getCoord(i);
          const p1 = getCoord(i + 1);
          const cpX = (p0.x + p1.x) / 2;
          ctx.quadraticCurveTo(p0.x, p0.y, cpX, (p0.y + p1.y) / 2);
        }
        const last = getCoord(buffer.length - 1);
        ctx.lineTo(last.x, last.y);

        // Gradient Fill Under Waveform
        const fillPath = new Path2D();
        fillPath.moveTo(first.x, h);
        fillPath.lineTo(first.x, first.y);
        for (let i = 0; i < buffer.length - 1; i++) {
          const p0 = getCoord(i);
          const p1 = getCoord(i + 1);
          const cpX = (p0.x + p1.x) / 2;
          fillPath.quadraticCurveTo(p0.x, p0.y, cpX, (p0.y + p1.y) / 2);
        }
        fillPath.lineTo(last.x, last.y);
        fillPath.lineTo(last.x, h);
        fillPath.closePath();

        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, `${color}44`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fill(fillPath);

        // Stroke line with intense neon glow
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.strokeStyle = color;
        ctx.lineWidth = isCompact ? 2 : 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Reset shadow
        ctx.shadowBlur = 0;

        // Current tip head ping
        ctx.beginPath();
        ctx.arc(last.x, last.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [currentValue, color, height, isCompact]);

  return (
    <div className="relative w-full overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        width={isCompact ? 220 : 420}
        height={height}
        className="w-full block"
        style={{ height: `${height}px` }}
      />
    </div>
  );
};
