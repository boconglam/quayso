import React, {useEffect, useMemo, useRef, useState} from 'react';
import {playTickSound} from '../utils/sound';

interface LuckyWheelProps {
  pool: number[];
  isSpinning: boolean;
  targetNumber: number | null;
  spinRequestId: number;
  durationMs: number;
  soundEnabled: boolean;
  canSpin: boolean;
  onSpinClick: () => void;
  onSpinComplete: () => void;
  lastWinningNumber: number | null;
}

interface SegmentPalette {
  fill: string;
  text: string;
}

const PALETTE: SegmentPalette[] = [
  {fill: '#D92D20', text: '#FFFFFF'},
  {fill: '#FAF9F6', text: '#141413'},
  {fill: '#1F2937', text: '#FFFFFF'},
  {fill: '#D97706', text: '#FFFFFF'},
];

function getSegmentPalette(index: number, total: number): SegmentPalette {
  if (total % 2 === 0 && total <= 24) {
    return index % 2 === 0 ? PALETTE[0] : PALETTE[1];
  }
  if (total % 3 === 0) {
    return PALETTE[index % 3];
  }
  const palette = PALETTE[index % 4];
  if (index === total - 1 && palette.fill === PALETTE[0].fill) {
    return PALETTE[2];
  }
  return palette;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArc,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

export const LuckyWheel: React.FC<LuckyWheelProps> = ({
  pool,
  isSpinning,
  targetNumber,
  spinRequestId,
  durationMs,
  soundEnabled,
  canSpin,
  onSpinClick,
  onSpinComplete,
  lastWinningNumber,
}) => {
  const [rotation, setRotation] = useState(0);
  const [pointerKick, setPointerKick] = useState(0);
  const [rollingDisplay, setRollingDisplay] = useState<number | null>(
    lastWinningNumber,
  );

  const rotationRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const kickTimeoutRef = useRef<number | null>(null);
  const onSpinCompleteRef = useRef(onSpinComplete);
  onSpinCompleteRef.current = onSpinComplete;

  const isExactWheelMode = pool.length > 0 && pool.length <= 24;

  const visualSegments = useMemo(() => {
    if (pool.length === 0) {
      return Array.from({length: 12}, (_, i) => ({
        label: '—',
        value: null as number | null,
        palette: getSegmentPalette(i, 12),
      }));
    }
    if (isExactWheelMode) {
      return pool.map((num, idx) => ({
        label: String(num),
        value: num,
        palette: getSegmentPalette(idx, pool.length),
      }));
    }
    // High-range mode (> 24 numbers): 24 precision sectors with evenly spaced reference markers
    const count = 24;
    return Array.from({length: count}, (_, idx) => {
      const sampleIdx = Math.min(
        pool.length - 1,
        Math.floor((idx / count) * pool.length),
      );
      return {
        label: idx % 2 === 0 ? String(pool[sampleIdx]) : '★',
        value: pool[sampleIdx],
        palette: getSegmentPalette(idx, count),
      };
    });
  }, [pool, isExactWheelMode]);

  const segmentCount = visualSegments.length;
  const sliceAngle = 360 / segmentCount;

  useEffect(() => {
    if (!isSpinning) {
      setRollingDisplay(lastWinningNumber);
    }
  }, [lastWinningNumber, isSpinning]);

  useEffect(() => {
    if (!isSpinning || targetNumber === null || spinRequestId === 0) {
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const effectiveDuration = prefersReducedMotion ? 260 : durationMs;
    const startRot = rotationRef.current;

    let targetIndex = 0;
    if (isExactWheelMode) {
      const idx = pool.indexOf(targetNumber);
      targetIndex = idx >= 0 ? idx : 0;
    } else {
      const idx = pool.indexOf(targetNumber);
      targetIndex =
        idx >= 0 ? Math.floor((idx / Math.max(pool.length, 1)) * segmentCount) : 0;
    }

    const targetCenterMod = (360 - ((targetIndex * sliceAngle) % 360)) % 360;
    const safeJitter =
      segmentCount > 1
        ? (Math.random() - 0.5) * sliceAngle * 0.55
        : 0;
    const desiredMod = (targetCenterMod + safeJitter + 360) % 360;
    const currentMod = ((startRot % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;

    const fullTurns = prefersReducedMotion
      ? 1
      : durationMs >= 4500
        ? 9
        : durationMs >= 3000
          ? 7
          : 5;

    const totalDelta = fullTurns * 360 + deltaMod;
    const startTime = performance.now();
    let lastSectorTick = Math.floor((startRot + sliceAngle / 2) / sliceAngle);
    let lastRollUpdate = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / effectiveDuration, 1);
      // Smooth quintic ease-out for physical friction deceleration
      const eased = 1 - Math.pow(1 - t, 4.4);
      const currentRot = startRot + totalDelta * eased;

      rotationRef.current = currentRot;
      setRotation(currentRot);

      const currentSector = Math.floor(
        (currentRot + sliceAngle / 2) / sliceAngle,
      );
      if (currentSector !== lastSectorTick) {
        lastSectorTick = currentSector;
        const velocity = 1 - t;
        if (soundEnabled && !prefersReducedMotion) {
          playTickSound(velocity);
        }
        setPointerKick(-14);
        if (kickTimeoutRef.current) {
          window.clearTimeout(kickTimeoutRef.current);
        }
        kickTimeoutRef.current = window.setTimeout(() => {
          setPointerKick(0);
        }, 75);
      }

      if (!isExactWheelMode && pool.length > 0 && t < 0.96) {
        if (now - lastRollUpdate > 45 + t * 90) {
          lastRollUpdate = now;
          const randomCandidate =
            pool[Math.floor(Math.random() * pool.length)];
          setRollingDisplay(randomCandidate);
        }
      }

      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        setRollingDisplay(targetNumber);
        setPointerKick(0);
        onSpinCompleteRef.current();
      }
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (kickTimeoutRef.current) {
        window.clearTimeout(kickTimeoutRef.current);
      }
    };
  }, [
    isSpinning,
    targetNumber,
    spinRequestId,
    durationMs,
    isExactWheelMode,
    pool,
    segmentCount,
    sliceAngle,
    soundEnabled,
  ]);

  const cx = 190;
  const cy = 190;
  const wheelRadius = 158;
  const rimRadius = 174;
  const textRadius = segmentCount > 16 ? 122 : 114;
  const fontSize =
    segmentCount <= 8
      ? 20
      : segmentCount <= 14
        ? 16
        : segmentCount <= 20
          ? 13
          : 11;

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Top Pointer Needle */}
      <div
        className="relative z-20 -mb-5 transition-transform duration-75 ease-out"
        style={{
          transform: `rotate(${pointerKick}deg)`,
          transformOrigin: '50% 10px',
        }}
        aria-hidden="true"
      >
        <svg width="38" height="44" viewBox="0 0 38 44" fill="none">
          <path
            d="M19 42L4 12C2.5 8.5 5 4 9 4H29C33 4 35.5 8.5 34 12L19 42Z"
            fill="#F59E0B"
            stroke="#78350F"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="14" r="4.5" fill="#FAF9F6" stroke="#78350F" strokeWidth="2" />
        </svg>
      </div>

      {/* Main Wheel SVG */}
      <div className="relative w-full max-w-[340px] sm:max-w-[380px] aspect-square">
        <svg
          viewBox="0 0 380 380"
          className="w-full h-full drop-shadow-[0_14px_28px_rgba(20,20,19,0.14)]"
          role="img"
          aria-label="Vòng quay số may mắn"
        >
          <defs>
            <linearGradient id="brassRim" x1="0" y1="0" x2="380" y2="380" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="45%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>

          {/* Outer Bezel */}
          <circle cx={cx} cy={cy} r={rimRadius} fill="#1F2937" stroke="url(#brassRim)" strokeWidth="7" />

          {/* Rotating Wheel Group */}
          <g
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              willChange: 'transform',
            }}
          >
            {segmentCount === 1 ? (
              <circle
                cx={cx}
                cy={cy}
                r={wheelRadius}
                fill={PALETTE[0].fill}
                stroke="#E7E5E0"
                strokeWidth="1.5"
              />
            ) : (
              visualSegments.map((seg, idx) => {
                const startAngle = idx * sliceAngle - sliceAngle / 2;
                const endAngle = idx * sliceAngle + sliceAngle / 2;
                const midAngle = idx * sliceAngle;
                const labelPos = polarToCartesian(cx, cy, textRadius, midAngle);

                return (
                  <g key={idx}>
                    <path
                      d={describeSlice(cx, cy, wheelRadius, startAngle, endAngle)}
                      fill={seg.palette.fill}
                      stroke="rgba(20,20,19,0.16)"
                      strokeWidth="1.2"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill={seg.palette.text}
                      fontSize={fontSize}
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      textAnchor="middle"
                      dominantBaseline="central"
                      transform={`rotate(${midAngle}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {seg.label}
                    </text>
                  </g>
                );
              })
            )}

            {/* Rim Peg Pins */}
            {visualSegments.map((_, idx) => {
              const pegAngle = idx * sliceAngle - sliceAngle / 2;
              const pos = polarToCartesian(cx, cy, wheelRadius + 8, pegAngle);
              return (
                <circle
                  key={`peg-${idx}`}
                  cx={pos.x}
                  cy={pos.y}
                  r="3.2"
                  fill="#FDE68A"
                  stroke="#78350F"
                  strokeWidth="1"
                />
              );
            })}
          </g>

          {/* Inner Hub Ring */}
          <circle cx={cx} cy={cy} r="50" fill="#FAF9F6" stroke="url(#brassRim)" strokeWidth="6" />
        </svg>

        {/* Interactive Center Hub Button / Digital Tumbler Readout */}
        <button
          type="button"
          onClick={onSpinClick}
          disabled={!canSpin || isSpinning}
          aria-label={isSpinning ? 'Đang quay số' : 'Quay số ngay'}
          className="absolute inset-0 m-auto w-[84px] h-[84px] sm:w-[92px] sm:h-[92px] rounded-full flex flex-col items-center justify-center bg-[#FAF9F6] text-[#141413] shadow-inner hover:bg-white active:scale-95 disabled:opacity-75 disabled:cursor-not-allowed transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D92D20]"
        >
          {isSpinning && !isExactWheelMode && rollingDisplay !== null ? (
            <>
              <span className="text-[11px] font-semibold text-neutral-500">
                Đang quay
              </span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#D92D20] leading-none mt-0.5">
                {rollingDisplay}
              </span>
            </>
          ) : isSpinning ? (
            <span className="text-xs font-bold tracking-wide text-[#D92D20]">
              ĐANG QUAY
            </span>
          ) : !isExactWheelMode && rollingDisplay !== null ? (
            <>
              <span className="text-[10px] font-semibold text-neutral-500">
                Số vừa ra
              </span>
              <span className="font-mono text-2xl font-bold tabular-nums text-[#D92D20] leading-none mt-0.5">
                {rollingDisplay}
              </span>
            </>
          ) : (
            <span className="text-sm font-extrabold tracking-wide text-[#D92D20]">
              QUAY
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
