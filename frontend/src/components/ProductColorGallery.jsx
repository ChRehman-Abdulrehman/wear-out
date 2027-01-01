import { imgUrl } from '../lib/img';
import {
  getColorHex,
  getExtraGalleryImages,
  getProductColors,
  isLightHex,
} from '../lib/productVariants';

function GalleryGrid({ images, alt, onImageClick, label }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {images.map((image, index) => (
        <button
          type="button"
          key={`${image}-${index}`}
          onClick={onImageClick}
          className="group relative aspect-[3/4] overflow-hidden rounded-lg border border-gold/20 bg-[#F4F2EE] text-left transition-shadow duration-300 hover:shadow-[0_12px_26px_rgba(43,43,43,0.14)] focus:outline-none focus:ring-2 focus:ring-gold"
          aria-label={label ? `View photo ${index + 1} for ${label}` : `View product photo ${index + 1}`}
        >
          <img
            src={imgUrl(image, 640)}
            alt={label ? `${alt} - ${label} photo ${index + 1}` : `${alt} photo ${index + 1}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-1.5 transition-transform duration-500 ease-out group-hover:scale-[1.045]"
            onError={(e) => {
              if (!e.currentTarget.src.endsWith('/wo.svg')) e.currentTarget.src = '/wo.svg';
            }}
          />
        </button>
      ))}
    </div>
  );
}

export default function ProductColorGallery({ product, selectedColor, onSelectColor }) {
  const colors = getProductColors(product);
  const extraImages = getExtraGalleryImages(product);

  if (colors.length === 0 && extraImages.length === 0) return null;

  return (
    <section className="mt-12 border-t border-gold/20 pt-8" aria-label="Available colors and product photos">
      {colors.length > 0 && (
        <>
          <div className="mb-5">
            <h2 className="font-display text-3xl text-metallic tracking-wider">Available Colors</h2>
            <p className="mt-1 text-sm text-slate-500">
              Browse photos color by color. Select a color to see it in the product gallery above.
            </p>
          </div>

          <div className="space-y-7">
            {colors.map((color) => {
              const swatch = getColorHex(color.name, color.hex);
              const light = isLightHex(swatch);
              const selected = String(selectedColor || '').toLowerCase() === color.name.toLowerCase();
              return (
                <div key={color.name}>
                  <button
                    type="button"
                    onClick={() => onSelectColor(color.name)}
                    aria-pressed={selected}
                    className={`inline-flex flex-wrap items-center gap-2.5 rounded-full border px-3 py-1.5 transition-colors ${
                      selected
                        ? 'border-gold bg-gold/10 text-ink'
                        : 'border-gold/25 bg-white text-slate-700 hover:border-gold'
                    }`}
                  >
                    <span
                      className={`h-6 w-6 rounded-full border ${light ? 'border-slate-300' : 'border-black/10'}`}
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="text-sm font-semibold uppercase tracking-wider">{color.name}</span>
                    <span className="text-xs text-slate-400">
                      {color.images.length} {color.images.length === 1 ? 'photo' : 'photos'}
                    </span>
                    {selected && (
                      <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">
                        Selected
                      </span>
                    )}
                  </button>

                  {color.images.length > 0 ? (
                    <GalleryGrid
                      images={color.images}
                      alt={product.name}
                      label={color.name}
                      onImageClick={() => onSelectColor(color.name)}
                    />
                  ) : (
                    <p className="mt-2 text-xs text-slate-400">
                      Photos for {color.name} are coming soon.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {extraImages.length > 0 && (
        <div className={colors.length > 0 ? 'mt-9' : ''}>
          <h2 className="font-display text-3xl text-metallic tracking-wider">
            {colors.length > 0 ? 'More Product Photos' : 'Product Photos'}
          </h2>
          <GalleryGrid
            images={extraImages}
            alt={product.name}
            onImageClick={() => onSelectColor?.(selectedColor)}
          />
        </div>
      )}
    </section>
  );
}
