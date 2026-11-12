import { Link } from 'react-router-dom';
import { bannerUrl } from '../lib/img';

export default function Hero({ image }) {
  return (
    <section className="relative h-[85vh] min-h-[560px] overflow-hidden bg-[#2B2B2B]">
      <img
        src={bannerUrl(image) || '/assets/featured-hero.webp'}
        alt="Wear Out seasonal campaign"
        className="absolute inset-0 w-full h-full object-cover"
        fetchpriority="high"
        decoding="async"
      />
      <div className="absolute inset-0 bg-[#2B2B2B]/45" />
      <div className="absolute inset-0 bg-[radial-gradient(60%_85%_at_85%_45%,rgba(255,31,31,0.30),transparent_62%)]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#2B2B2B]/85 via-[#2B2B2B]/25 to-transparent" />

      <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-4">
        <p className="text-[#E8E8E8]/70 text-[10px] uppercase tracking-[0.3em] mb-4">
          Season 2026 · Pakistan
        </p>
        <h1 className="text-[#E8E8E8] text-4xl md:text-6xl font-bold uppercase tracking-tighter leading-none mb-8">
          Bold Fits. Clean Lines.
        </h1>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            to="/hoodies"
            className="px-8 py-3 bg-[#FF1F1F] border border-[#FF1F1F] text-white text-[10px] uppercase tracking-widest font-medium hover:bg-[#CC0000] hover:border-[#CC0000] transition-colors duration-200"
          >
            Shop Hoodies
          </Link>
          <Link
            to="/shoes"
            className="px-8 py-3 border border-[#E8E8E8]/60 text-[#E8E8E8] text-[10px] uppercase tracking-widest font-medium hover:bg-[#E8E8E8] hover:text-[#2B2B2B] transition-colors duration-200"
          >
            Shop Shoes
          </Link>
        </div>
      </div>
    </section>
  );
}
