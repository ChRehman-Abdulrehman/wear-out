import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const RADIUS = 15;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function HoldToConfirmButton({
  onConfirm,
  children,
  holdMs = 650,
  confirmLabel = 'Release to confirm',
  className = '',
  disabled = false,
  ...rest
}) {
  const [holding, setHolding] = useState(false);
  const ringRef = useRef(null);
  const fillRef = useRef(null);
  const tlRef = useRef(null);
  const holdingRef = useRef(false);

  useEffect(() => () => {
    tlRef.current?.kill();
  }, []);

  const begin = () => {
    if (disabled || holdingRef.current) return;
    holdingRef.current = true;
    setHolding(true);
    tlRef.current?.kill();
    const tl = gsap.timeline({
      onComplete: () => {
        holdingRef.current = false;
        setHolding(false);
        tlRef.current = null;
        onConfirm?.();
      },
    });
    if (ringRef.current) {
      tl.fromTo(
        ringRef.current,
        { strokeDashoffset: CIRCUMFERENCE },
        { strokeDashoffset: 0, duration: holdMs / 1000, ease: 'none' },
        0
      );
    }
    if (fillRef.current) {
      tl.fromTo(
        fillRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: holdMs / 1000, ease: 'none' },
        0
      );
    }
    tlRef.current = tl;
  };

  const cancel = () => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    tlRef.current?.kill();
    tlRef.current = null;
    if (ringRef.current) gsap.to(ringRef.current, { strokeDashoffset: CIRCUMFERENCE, duration: 0.2, ease: 'power2.out' });
    if (fillRef.current) gsap.to(fillRef.current, { scaleX: 0, duration: 0.2, ease: 'power2.out' });
  };

  return (
    <button
      {...rest}
      type="button"
      disabled={disabled}
      aria-label={typeof children === 'string' ? `${children}. Press and hold to confirm.` : undefined}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        begin();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') cancel();
      }}
      onBlur={cancel}
      onClick={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative select-none overflow-hidden ${className}`}
      style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
    >
      <span
        ref={fillRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 origin-left bg-current opacity-10"
        style={{ transform: 'scaleX(0)' }}
      />
      <span className="relative z-[1] inline-flex items-center justify-center gap-2">
        {holding && (
          <svg viewBox="0 0 36 36" className="h-4 w-4 shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="18" cy="18" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3.2" />
            <circle
              ref={ringRef}
              cx="18"
              cy="18"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE}
            />
          </svg>
        )}
        <span>{holding ? confirmLabel : children}</span>
      </span>
    </button>
  );
}
