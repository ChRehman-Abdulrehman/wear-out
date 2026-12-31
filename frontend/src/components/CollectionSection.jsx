import { Link } from 'react-router-dom';
import HangingRail from './HangingRail';
import Magnetic from './motion/Magnetic';
import { bannerUrl } from '../lib/img';

export default function CollectionSection({
  image,
  label,
  title,
  buttons = [],
  products = [],
  viewAllHref,
}) {
  if (!products.length) return null;

  return (
    <section className="bg-mist py-10 md:py-14">
      <div className="relative h-[280px] w-full overflow-hidden bg-[#2B2B2B] sm:h-[380px] lg:h-[480px]">
        {image ? (
          <img
            src={bannerUrl(image)}
            alt={`${title} collection`}
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#2B2B2B]/85 via-[#2B2B2B]/45 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_90%_at_88%_60%,rgba(255,31,31,0.28),transparent_60%)]" />
        <div className="absolute bottom-0 left-0 right-0 p-6 md:px-14 md:pb-10">
          {label && (
            <span className="mb-3 inline-block border border-[#E8E8E8]/40 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-[#E8E8E8]">
              {label}
            </span>
          )}
          <h2 className="mb-5 text-2xl font-bold uppercase leading-none tracking-tighter text-[#E8E8E8] md:text-4xl">
            {title}
          </h2>
          <div className="flex flex-wrap gap-2">
            {buttons.map((b) => (
              <Magnetic key={b.to + b.label} strength={0.18} max={6}>
                <Link
                  to={b.to}
                  className="wo-press inline-flex items-center justify-center bg-[#FF1F1F] border border-[#FF1F1F] px-5 py-2.5 text-[10px] font-medium uppercase tracking-[0.2em] text-white transition-colors duration-200 hover:border-[#CC0000] hover:bg-[#CC0000]"
                >
                  {b.label}
                </Link>
              </Magnetic>
            ))}
          </div>
        </div>
      </div>

      <HangingRail
        compact
        products={products}
        viewAllHref={viewAllHref}
        className="mt-5"
      />
    </section>
  );
}
