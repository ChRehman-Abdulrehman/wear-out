import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, OrbitControls, useGLTF } from '@react-three/drei';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useStudioStore } from '../store/studio';
import { DEFAULT_GARMENT_COLOR, SLOT_LABELS, SLOT_TRANSFORMS, slotEntriesByLayer } from '../lib/studio';
import { imgUrl } from '../lib/img';
import { STUDIO_ASSET_SPEC } from '../lib/studioAssets';

const STUDIO_BG = '#141417';

function resolveAssetUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('/')) return url;
  return `/${url}`;
}

function Mannequin() {
  const material = (
    <meshPhysicalMaterial
      color='#e9e2d6'
      roughness={0.62}
      metalness={0.02}
      clearcoat={0.2}
      clearcoatRoughness={0.45}
    />
  );
  return (
    <group>
      <mesh position={[0, 1.47, 0]} scale={[0.9, 1.06, 0.94]} castShadow receiveShadow>
        <sphereGeometry args={[0.27, 28, 20]} />
        {material}
      </mesh>
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.11, 0.2, 24]} />
        {material}
      </mesh>
      <mesh position={[0, 0.83, 0]} scale={[1.28, 0.42, 0.56]} castShadow receiveShadow>
        <sphereGeometry args={[0.4, 28, 20]} />
        {material}
      </mesh>
      <mesh position={[0, 0.47, 0]} scale={[1.06, 1, 0.62]} castShadow receiveShadow>
        <capsuleGeometry args={[0.33, 0.46, 10, 28]} />
        {material}
      </mesh>
      <mesh position={[0, -0.18, 0]} scale={[1.05, 1, 0.66]} castShadow receiveShadow>
        <capsuleGeometry args={[0.3, 0.22, 10, 28]} />
        {material}
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.51, 0.4, 0]} rotation={[0, 0, side * 0.1]} castShadow receiveShadow>
            <capsuleGeometry args={[0.095, 0.62, 8, 20]} />
            {material}
          </mesh>
          <mesh position={[side * 0.56, -0.11, 0.01]} castShadow>
            <sphereGeometry args={[0.095, 18, 16]} />
            {material}
          </mesh>
          <mesh position={[side * 0.17, -0.78, 0]} scale={[1, 1, 0.9]} castShadow receiveShadow>
            <capsuleGeometry args={[0.145, 0.72, 8, 24]} />
            {material}
          </mesh>
          <mesh position={[side * 0.17, -1.33, 0.09]} scale={[1, 1, 1]} castShadow receiveShadow>
            <boxGeometry args={[0.23, 0.1, 0.42]} />
            {material}
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Pedestal() {
  const ringRef = useRef();
  useFrame((_, delta) => {
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.15;
  });
  return (
    <group>
      <mesh position={[0, -1.47, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.6, 64]} />
        <meshStandardMaterial color='#17171b' roughness={0.92} metalness={0.08} />
      </mesh>
      <mesh position={[0, -1.42, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.88, 0.94, 0.1, 64]} />
        <meshStandardMaterial color='#202025' roughness={0.55} metalness={0.35} />
      </mesh>
      <mesh ref={ringRef} position={[0, -1.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.9, 0.012, 12, 96]} />
        <meshStandardMaterial color='#ff1f1f' emissive='#ff1f1f' emissiveIntensity={0.85} metalness={0.65} roughness={0.22} />
      </mesh>
    </group>
  );
}

function PlaceholderGarment({ slot, secondary = false }) {
  const material = (
    <meshPhysicalMaterial
      color={DEFAULT_GARMENT_COLOR}
      roughness={0.56}
      metalness={0.06}
      clearcoat={0.3}
      clearcoatRoughness={0.45}
      transparent
      opacity={secondary ? 0.68 : 0.9}
      emissive='#ff1f1f'
      emissiveIntensity={0.035}
    />
  );

  if (slot === 'top') {
    return (
      <group>
        <mesh position={[0, 0.02, 0.01]} scale={[1.08, 1, 0.74]} castShadow>
          <capsuleGeometry args={[0.41, 0.5, 10, 28]} />
          {material}
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.5, 0.1, 0]} rotation={[0, 0, side * 0.1]} castShadow>
              <capsuleGeometry args={[0.14, 0.62, 8, 20]} />
              {material}
            </mesh>
            <mesh position={[side * 0.34, 0.44, 0]} scale={[1.05, 0.72, 0.85]} castShadow>
              <sphereGeometry args={[0.22, 20, 16]} />
              {material}
            </mesh>
          </group>
        ))}
        <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.15, 0.035, 12, 32]} />
          {material}
        </mesh>
        <mesh position={[0, 0.42, -0.23]} scale={[1.15, 0.72, 0.65]} castShadow>
          <sphereGeometry args={[0.25, 24, 18]} />
          {material}
        </mesh>
      </group>
    );
  }

  if (slot === 'bottom') {
    return (
      <group>
        <mesh position={[0, 0.22, 0]} scale={[1.12, 0.62, 0.76]} castShadow>
          <sphereGeometry args={[0.31, 24, 18]} />
          {material}
        </mesh>
        <mesh position={[0, 0.35, 0]} scale={[1.08, 1, 0.74]} castShadow>
          <cylinderGeometry args={[0.36, 0.37, 0.24, 32]} />
          {material}
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.18, -0.12, 0]} scale={[1, 1, 0.95]} castShadow>
            <capsuleGeometry args={[0.185, 0.62, 8, 24]} />
            {material}
          </mesh>
        ))}
      </group>
    );
  }

  if (slot === 'shoes') {
    return (
      <group>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 0.17, 0, 0]}>
            <mesh position={[0, -0.015, 0.02]} castShadow>
              <boxGeometry args={[0.24, 0.14, 0.46]} />
              {material}
            </mesh>
            <mesh position={[0, -0.055, 0.03]} scale={[1, 0.32, 1.04]}>
              <boxGeometry args={[0.25, 0.14, 0.48]} />
              <meshStandardMaterial color='#d9d9dd' roughness={0.84} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (slot === 'head') {
    return (
      <group>
        <mesh position={[0, 0.03, 0]} scale={[0.94, 1.04, 0.97]} castShadow>
          <sphereGeometry args={[0.285, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          {material}
        </mesh>
        <mesh position={[0, 0.02, 0.27]} rotation={[0.12, 0, 0]} castShadow>
          <boxGeometry args={[0.42, 0.035, 0.3]} />
          {material}
        </mesh>
      </group>
    );
  }

  if (slot === 'accessory') {
    return (
      <group rotation={[0, -0.25, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.25, 0.3, 0.11]} />
          {material}
        </mesh>
        <mesh position={[0, 0.16, 0.02]} rotation={[0.05, 0, 0]}>
          <boxGeometry args={[0.26, 0.08, 0.12]} />
          <meshPhysicalMaterial color='#1f1f23' roughness={0.5} metalness={0.2} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      <mesh position={[0, 0.25, 0.01]} scale={[1.1, 1, 0.74]} castShadow>
        <capsuleGeometry args={[0.39, 0.55, 10, 28]} />
        {material}
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.18, -0.42, 0]} scale={[1, 1, 0.92]} castShadow>
          <capsuleGeometry args={[0.175, 0.58, 8, 24]} />
          {material}
        </mesh>
      ))}
    </group>
  );
}

class GarmentErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function GarmentGLB({ url }) {
  const { scene } = useGLTF(url);
  const copy = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return cloned;
  }, [scene]);
  return <primitive object={copy} />;
}

function GarmentSlot({ entry }) {
  const transform = SLOT_TRANSFORMS[entry.slot] || SLOT_TRANSFORMS.full;
  const assetUrl = resolveAssetUrl(entry.assetUrl);
  const fallback = <PlaceholderGarment slot={entry.slot} secondary={entry.trackSuit} />;
  return (
    <group position={transform.position} scale={transform.scale}>
      {assetUrl ? (
        <GarmentErrorBoundary resetKey={assetUrl} fallback={fallback}>
          <Suspense fallback={fallback}>
            <GarmentGLB url={assetUrl} />
          </Suspense>
        </GarmentErrorBoundary>
      ) : (
        fallback
      )}
    </group>
  );
}

function StudioScene({ outfit, autoRotate, reducedMotion, onCanvasReady }) {
  const entries = slotEntriesByLayer(outfit);
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, preserveDrawingBuffer: true, alpha: false, powerPreference: 'high-performance' }}
      camera={{ position: [0, 0.12, 7.0], fov: 32, near: 0.1, far: 40 }}
      onCreated={({ gl }) => onCanvasReady(gl.domElement)}
    >
      <color attach='background' args={[STUDIO_BG]} />
      <fog attach='fog' args={[STUDIO_BG, 6.5, 13]} />
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[3.5, 5.5, 4.5]}
        intensity={2.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={14}
      />
      <directionalLight position={[-4, 2.5, -3.5]} intensity={1.15} color='#ffd7d7' />
      <pointLight position={[0, 0.8, 4]} intensity={2.6} decay={0} color='#fff3e8' />
      <group position={[0, -0.03, 0]}>
        <Mannequin />
        {entries.map((entry) => (
          <GarmentSlot key={`${entry.slot}-${entry.productId || 'piece'}`} entry={entry} />
        ))}
      </group>
      <Pedestal />
      <ContactShadows position={[0, -1.41, 0]} opacity={0.5} scale={3.2} blur={2.4} far={3} color='#000000' />
      <OrbitControls
        makeDefault
        target={[0, 0.12, 0]}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={3.2}
        maxDistance={9.5}
        minPolarAngle={Math.PI / 3.4}
        maxPolarAngle={Math.PI / 1.8}
        autoRotate={autoRotate && !reducedMotion}
        autoRotateSpeed={0.9}
      />
    </Canvas>
  );
}

export default function VirtualStudio() {
  const open = useStudioStore((s) => s.open);
  const outfit = useStudioStore((s) => s.outfit);
  const autoRotate = useStudioStore((s) => s.autoRotate);
  const closeStudio = useStudioStore((s) => s.closeStudio);
  const toggleAutoRotate = useStudioStore((s) => s.toggleAutoRotate);
  const removeSlot = useStudioStore((s) => s.removeSlot);
  const clearOutfit = useStudioStore((s) => s.clearOutfit);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const canvasRef = useRef(null);
  const closeButtonRef = useRef(null);

  const entries = slotEntriesByLayer(outfit);
  const pieceCount = Object.keys(outfit).length;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);

  useEffect(() => {
    if (!open) {
      setCanvasReady(false);
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeStudio();
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 40);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open, closeStudio]);

  const handleCanvasReady = useCallback((canvas) => {
    canvasRef.current = canvas;
    setCanvasReady(true);
  }, []);

  const downloadSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const link = document.createElement('a');
      link.download = `wearout-virtual-studio-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      toast.error('Could not save the studio snapshot');
    }
  };

  return (
    <div
      className='fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4'
      role='dialog'
      aria-modal='true'
      aria-labelledby='studio-title'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeStudio();
      }}
    >
      <div className='flex h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111114] text-white shadow-2xl sm:h-[90vh]'>
        <header className='flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5'>
          <div className='min-w-0'>
            <p className='text-[10px] font-semibold uppercase tracking-[0.28em] text-[#FF1F1F]'>WearOut Virtual Studio</p>
            <h2 id='studio-title' className='mt-0.5 truncate font-display text-lg tracking-wide sm:text-xl'>Build your fit in 3D</h2>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <button
              type='button'
              onClick={toggleAutoRotate}
              aria-pressed={autoRotate && !reducedMotion}
              disabled={reducedMotion}
              className={`hidden rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors sm:inline-flex ${
                autoRotate && !reducedMotion
                  ? 'border-[#FF1F1F] bg-[#FF1F1F]/15 text-white'
                  : 'border-white/15 text-white/60 hover:border-white/35 hover:text-white'
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {reducedMotion ? 'Motion reduced' : autoRotate ? 'Auto-rotate on' : 'Auto-rotate off'}
            </button>
            <button
              ref={closeButtonRef}
              type='button'
              onClick={closeStudio}
              className='flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/75 transition-colors hover:border-white/40 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1F1F]'
              aria-label='Close virtual studio'
            >
              <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
                <path d='M6 6l12 12M18 6L6 18' />
              </svg>
            </button>
          </div>
        </header>

        <div className='flex min-h-0 flex-1 flex-col lg:flex-row'>
          <div className='relative h-[46vh] shrink-0 overflow-hidden bg-[#141417] lg:h-auto lg:flex-1'>
            <StudioScene
              outfit={outfit}
              autoRotate={autoRotate}
              reducedMotion={reducedMotion}
              onCanvasReady={handleCanvasReady}
            />
            <div className='pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2'>
              <span className='rounded-full border border-white/10 bg-black/45 px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/75 backdrop-blur'>
                {pieceCount > 0 ? `${pieceCount} piece${pieceCount === 1 ? '' : 's'} on mannequin` : 'Preview mannequin'}
              </span>
              {entries.some((entry) => entry.trackSuit) && (
                <span className='rounded-full border border-[#FF1F1F]/30 bg-[#FF1F1F]/15 px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/85'>
                  Track suit · top + bottom
                </span>
              )}
            </div>
            <p className='pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-3 py-1 text-[10px] text-white/55 backdrop-blur'>
              Drag to rotate · pinch or scroll to zoom
            </p>
          </div>

          <aside className='min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-white/10 p-4 lg:w-[340px] lg:flex-none lg:border-l lg:border-t-0'>
            <section>
              <div className='flex items-center justify-between gap-2'>
                <h3 className='text-xs font-semibold uppercase tracking-[0.2em] text-white/55'>Your outfit</h3>
                {pieceCount > 0 && (
                  <button
                    type='button'
                    onClick={clearOutfit}
                    className='text-[11px] text-white/45 underline-offset-2 hover:text-white hover:underline'
                  >
                    Clear all
                  </button>
                )}
              </div>

              {entries.length === 0 ? (
                <div className='mt-3 rounded-xl border border-dashed border-white/15 bg-white/[0.03] p-4 text-center'>
                  <div className='mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-white/50'>
                    <svg width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' aria-hidden='true'>
                      <path d='M12 2.5 21 7v10l-9 4.5L3 17V7l9-4.5Z' />
                      <path d='m3 7 9 4.5L21 7M12 11.5v10' />
                    </svg>
                  </div>
                  <p className='text-sm text-white/80'>Your fitting room is empty.</p>
                  <p className='mt-1 text-xs leading-relaxed text-white/45'>
                    Open any product and tap “Try On in Virtual Studio” to add it to the mannequin. Your outfit stays saved while you browse.
                  </p>
                </div>
              ) : (
                <ul className='mt-3 space-y-2'>
                  {entries.map((entry) => (
                    <li key={entry.slot} className='flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-2.5'>
                      <div className='h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/5'>
                        {entry.image ? (
                          <img
                            src={imgUrl(entry.image, 160)}
                            alt={entry.name}
                            className='h-full w-full object-cover'
                            loading='lazy'
                            decoding='async'
                            onError={(event) => {
                              if (!event.currentTarget.src.endsWith('/wo.svg')) event.currentTarget.src = '/wo.svg';
                            }}
                          />
                        ) : (
                          <div className='flex h-full w-full items-center justify-center text-[9px] uppercase tracking-wider text-white/35'>3D</div>
                        )}
                      </div>
                      <div className='min-w-0 flex-1'>
                        <div className='flex items-center gap-1.5'>
                          <span className='text-[10px] font-semibold uppercase tracking-wider text-[#FF6B6B]'>{SLOT_LABELS[entry.slot] || entry.slot}</span>
                          <span className='rounded border border-white/10 px-1 text-[9px] text-white/40'>L{entry.layer || 1}</span>
                          {entry.trackSuit && (
                            <span className='rounded border border-[#FF1F1F]/25 px-1 text-[9px] text-white/50'>Track suit</span>
                          )}
                        </div>
                        <Link
                          to={entry.productHref || '/'}
                          onClick={closeStudio}
                          className='block truncate text-sm font-medium text-white/90 underline-offset-2 hover:text-[#FF6B6B] hover:underline'
                        >
                          {entry.name}
                        </Link>
                        <p className='truncate text-[11px] text-white/40'>
                          {entry.categoryLabel}{entry.size ? ` · Size ${entry.size}` : ''}
                        </p>
                      </div>
                      <button
                        type='button'
                        onClick={() => removeSlot(entry.slot)}
                        className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-white/45 transition-colors hover:border-red-400/50 hover:bg-red-500/10 hover:text-red-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1F1F]'
                        aria-label={`Remove ${entry.name} from ${SLOT_LABELS[entry.slot] || entry.slot}`}
                      >
                        <svg width='13' height='13' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' aria-hidden='true'>
                          <path d='M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13' />
                        </svg>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className='grid grid-cols-2 gap-2'>
              <button
                type='button'
                onClick={downloadSnapshot}
                disabled={!canvasReady || entries.length === 0}
                className='rounded-lg border border-white/15 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-white/80 transition-colors hover:border-white/35 hover:text-white disabled:cursor-not-allowed disabled:opacity-35'
              >
                Save snapshot
              </button>
              <button
                type='button'
                onClick={closeStudio}
                className='rounded-lg bg-[#FF1F1F] px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-[#d91616]'
              >
                Continue shopping
              </button>
            </div>

            <details className='rounded-xl border border-white/10 bg-white/[0.025] p-3 text-xs text-white/50'>
              <summary className='cursor-pointer font-semibold uppercase tracking-wider text-white/70'>
                {STUDIO_ASSET_SPEC.title}
              </summary>
              <ul className='mt-2 space-y-1 leading-relaxed'>
                {STUDIO_ASSET_SPEC.lines.map((line) => <li key={line}>{line}</li>)}
              </ul>
            </details>

            <p className='text-[11px] leading-relaxed text-white/35'>
              Preview pieces on the Wear Out mannequin. Actual fit, fabric and colour may vary slightly from the 3D preview.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
