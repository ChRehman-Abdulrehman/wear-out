import { Link } from 'react-router-dom';
import Magnetic from './motion/Magnetic';
import HeroCutout from './HeroCutout';
import { bannerUrl } from '../lib/img';

export default function Hero({ image, cutout }) {
  const backdrop = bannerUrl(image, 1800);
  const cutoutSrc = bannerUrl(cutout, 1200);

  return (
    <section className="cine-hero relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden bg-[#0B0B0D] text-[#F4F1EB]">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {backdrop && (
          <img src={backdrop} alt="" className="cine-backdrop" fetchpriority="high" decoding="async" />
        )}
        <div className="cine-light" />
        <div className="cine-halo" />
        <div className="cine-floor-glow" />
        <div className="cine-vignette" />
        <div className="cine-grain" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col px-3 sm:px-8 lg:px-12">
        <div className="cine-stage relative flex flex-1 items-center justify-center">
          <p className="cine-title" aria-hidden="true">
            <span className="cine-title-text">WEAR OUT</span>
          </p>

          <div
            className="cine-product relative z-[2] flex shrink-0 items-center justify-center"
            role="img"
            aria-label="Wear Out signature black bomber jacket in front of the Wear Out wordmark"
          >
            <div className="cine-product-float">
              {cutoutSrc ? (
                <img
                  src={cutoutSrc}
                  alt=""
                  className="cine-cutout"
                  draggable="false"
                  fetchpriority="high"
                  decoding="async"
                />
              ) : (
                <HeroCutout />
              )}
            </div>
            <div className="cine-product-shadow" aria-hidden="true" />
          </div>
        </div>

        <div className="cine-bottom relative z-30 flex shrink-0 flex-col items-center pb-7 text-center sm:pb-9 lg:pb-11">
          <Magnetic strength={0.2} max={7}>
            <Link to="/shirts/" className="cine-cta wo-press group">
              <span>Shop Collection</span>
              <svg
                className="cine-cta-arrow"
                width="20"
                height="12"
                viewBox="0 0 20 12"
                fill="none"
                aria-hidden="true"
              >
                <path d="M1 6h17M13 1l5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </Magnetic>
          <p className="cine-sub">New season streetwear, built in Pakistan.</p>
        </div>
      </div>
    </section>
  );
}
