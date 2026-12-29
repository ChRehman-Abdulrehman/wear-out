import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { imgUrl } from '../lib/img';
import { MAX_UPLOAD_BYTES, compressImageFiles } from '../lib/imageCompression';
import {
  MAX_COLOR_VARIANTS,
  MAX_GALLERY_IMAGES,
  MAX_IMAGES_PER_COLOR,
  MAX_TOTAL_IMAGES,
  getColorHex,
  getPresetColorHex,
  isLightHex,
  isValidHexColor,
} from '../lib/productVariants';
import { createColorRow } from '../lib/productForm';
import { useCategories } from '../context/CategoryContext';
import { findTopCategory, getSizePolicy, sortSizesForPolicy } from '../categories';

const ACCEPTED_IMAGES = 'image/jpeg,image/png,image/webp,image/gif';

function isFileImage(image) {
  return typeof image !== 'string';
}

function ImageThumb({ image, onRemove, blocked, label }) {
  const preview = useMemo(() => (isFileImage(image) ? URL.createObjectURL(image) : ''), [image]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <div className="group relative h-20 w-16 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
      <img
        src={isFileImage(image) ? preview : imgUrl(image, 200)}
        alt={typeof label === 'string' ? label : ''}
        className="h-full w-full object-cover"
        decoding="async"
        onError={(e) => {
          if (!e.currentTarget.src.endsWith('/wo.svg')) e.currentTarget.src = '/wo.svg';
        }}
      />
      {isFileImage(image) && (
        <span className="absolute bottom-0 left-0 bg-emerald-600 px-1 text-[8px] font-semibold uppercase text-white">
          New
        </span>
      )}
      <button
        type="button"
        onClick={onRemove}
        disabled={blocked}
        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/70 text-xs leading-none text-white hover:bg-red-600 disabled:opacity-40"
        aria-label="Remove image"
        title="Remove image"
      >
        x
      </button>
    </div>
  );
}

export default function ProductVariantsEditor({ form, onPatch, onProcessingChange, disabled = false }) {
  const [busy, setBusy] = useState(false);
  const { categories } = useCategories();
  const topCategory = findTopCategory(categories, form.category);
  const sizePolicy = getSizePolicy(form.category, form.subcategory, categories, form.subSubcategory);
  const letterSizes = sizePolicy.letterSizes;
  const numberSizes = sizePolicy.numberSizes;
  const allowedSizes = sizePolicy.allowedSizes;
  const colors = form.colors || [];
  const galleryImages = form.galleryImages || [];
  const galleryNewFiles = form.galleryNewFiles || [];
  const blocked = disabled || busy;

  const totalImages =
    colors.reduce(
      (sum, color) => sum + (color.existingImages?.length || 0) + (color.newFiles?.length || 0),
      0
    ) +
    galleryImages.length +
    galleryNewFiles.length;

  const setBusyState = (value) => {
    setBusy(value);
    onProcessingChange?.(value);
  };

  const prepareFiles = async (incoming, maxAllowed) => {
    if (!incoming.length) return [];
    let picked = incoming;
    if (maxAllowed <= 0) {
      toast.error('Image limit reached');
      return [];
    }
    if (picked.length > maxAllowed) {
      toast.error(`Only ${maxAllowed} more image${maxAllowed === 1 ? '' : 's'} can be added`);
      picked = picked.slice(0, maxAllowed);
    }
    setBusyState(true);
    try {
      const compressed = await compressImageFiles(picked);
      for (const file of compressed) {
        if (file.size > MAX_UPLOAD_BYTES) {
          throw new Error(`"${file.name}" is larger than 8 MB after compression`);
        }
      }
      return compressed;
    } catch (err) {
      toast.error(err?.message || 'Could not process the selected images');
      return [];
    } finally {
      setBusyState(false);
    }
  };

  const updateColor = (index, patch) => {
    onPatch({
      colors: colors.map((color, i) => (i === index ? { ...color, ...patch } : color)),
    });
  };

  const addColor = () => {
    if (colors.length >= MAX_COLOR_VARIANTS) {
      toast.error(`A product can have at most ${MAX_COLOR_VARIANTS} colors`);
      return;
    }
    onPatch({ colors: [...colors, createColorRow()] });
  };

  const removeColor = (index) => {
    onPatch({ colors: colors.filter((_, i) => i !== index) });
  };

  const addColorImages = async (index, fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    const color = colors[index];
    const colorRemaining = MAX_IMAGES_PER_COLOR - (color.existingImages.length + color.newFiles.length);
    const totalRemaining = MAX_TOTAL_IMAGES - totalImages;
    const accepted = await prepareFiles(incoming, Math.min(colorRemaining, totalRemaining));
    if (!accepted.length) return;
    onPatch({
      colors: colors.map((item, i) =>
        i === index ? { ...item, newFiles: [...item.newFiles, ...accepted] } : item
      ),
    });
  };

  const removeColorImage = (index, imageType, imageIndex) => {
    const color = colors[index];
    if (imageType === 'existing') {
      updateColor(index, { existingImages: color.existingImages.filter((_, i) => i !== imageIndex) });
    } else {
      updateColor(index, { newFiles: color.newFiles.filter((_, i) => i !== imageIndex) });
    }
  };

  const addGalleryFiles = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    const galleryRemaining = MAX_GALLERY_IMAGES - (galleryImages.length + galleryNewFiles.length);
    const totalRemaining = MAX_TOTAL_IMAGES - totalImages;
    const accepted = await prepareFiles(incoming, Math.min(galleryRemaining, totalRemaining));
    if (!accepted.length) return;
    onPatch({ galleryNewFiles: [...galleryNewFiles, ...accepted] });
  };

  const removeGalleryImage = (imageType, imageIndex) => {
    if (imageType === 'existing') {
      onPatch({ galleryImages: galleryImages.filter((_, i) => i !== imageIndex) });
    } else {
      onPatch({ galleryNewFiles: galleryNewFiles.filter((_, i) => i !== imageIndex) });
    }
  };

  const toggleSize = (size) => {
    const active = form.sizes.map(String).includes(String(size));
    const next = active
      ? form.sizes.filter((item) => String(item) !== String(size))
      : [...form.sizes, String(size)];
    onPatch({ sizes: sortSizesForPolicy(next, sizePolicy) });
  };

  const legacySizes = form.sizes.filter((size) => !allowedSizes.includes(String(size)));

  return (
    <div className="md:col-span-2 space-y-5">
      <section className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Available Sizes{topCategory ? ` - ${topCategory.label}` : ''}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {sizePolicy.mode === 'letter' && 'Select any sizes from S, M, L, XL and XXL.'}
              {sizePolicy.mode === 'numeric' && 'Select Pants / Trousers sizes from 20 to 42.'}
              {sizePolicy.mode === 'legacy' && 'Select any mix of letter sizes and numeric sizes from 10 to 60.'}
              {sizePolicy.mode === 'custom' && 'Select from the sizes configured for this category.'}
            </p>
          </div>
          <span className="rounded-full bg-white px-2 py-1 text-[11px] text-slate-500 border border-slate-200">
            {form.sizes.length} selected
          </span>
        </div>

        {letterSizes.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Letter sizes
          </p>
          <div className="flex flex-wrap gap-2">
            {letterSizes.map((size) => {
              const active = form.sizes.map(String).includes(String(size));
              return (
                <button
                  type="button"
                  key={size}
                  onClick={() => toggleSize(size)}
                  disabled={blocked || disabled}
                  aria-pressed={active}
                  className={`h-9 min-w-[3rem] rounded-md border px-3 text-xs font-semibold transition-colors disabled:opacity-50 ${
                    active
                      ? 'border-gold bg-gold text-ink'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-gold'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
        )}

        {legacySizes.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Existing sizes on this product
            </p>
            <div className="flex flex-wrap gap-2">
              {legacySizes.map((size) => (
                <button
                  type="button"
                  key={size}
                  onClick={() => toggleSize(size)}
                  disabled={blocked || disabled}
                  aria-pressed
                  className="h-9 rounded-md border border-gold bg-gold px-3 text-xs font-semibold text-ink disabled:opacity-50"
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        )}

        {numberSizes.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {sizePolicy.mode === 'numeric' ? 'Number sizes (20-42)' : 'Number sizes (10-60)'}
          </p>
          <div className="grid max-h-52 grid-cols-[repeat(10,minmax(0,1fr))] gap-1.5 overflow-y-auto pr-1 sm:grid-cols-[repeat(13,minmax(0,1fr))] lg:grid-cols-[repeat(17,minmax(0,1fr))]">
            {numberSizes.map((size) => {
              const active = form.sizes.map(String).includes(String(size));
              return (
                <button
                  type="button"
                  key={size}
                  onClick={() => toggleSize(size)}
                  disabled={blocked || disabled}
                  aria-pressed={active}
                  className={`h-8 rounded border text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                    active
                      ? 'border-gold bg-gold text-ink'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-gold'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
        )}

        {form.sizes.length === 0 && (
          <p className="mt-3 text-xs font-medium text-red-600">Select at least one size.</p>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Colors & Color Photos</h3>
            <p className="mt-1 text-xs text-slate-500">
              Add each available color and attach multiple photos to it. Photos are resized and
              compressed automatically for fast loading.
            </p>
          </div>
          <button
            type="button"
            onClick={addColor}
            disabled={blocked || disabled || colors.length >= MAX_COLOR_VARIANTS}
            className="btn-outline !py-2 disabled:opacity-50"
          >
            + Add Color
          </button>
        </div>

        {busy && (
          <p className="mt-3 rounded-md border border-gold/30 bg-gold/10 px-3 py-2 text-xs font-medium text-gold-dark">
            Optimizing selected images...
          </p>
        )}

        {colors.length === 0 && (
          <p className="mt-4 rounded-md border border-dashed border-slate-300 bg-white px-3 py-4 text-center text-xs text-slate-400">
            No colors added yet. Add a color to attach its photos and show color choices to customers.
          </p>
        )}

        <div className="mt-4 space-y-4">
          {colors.map((color, index) => {
            const colorCount = color.existingImages.length + color.newFiles.length;
            const colorFull = colorCount >= MAX_IMAGES_PER_COLOR || totalImages >= MAX_TOTAL_IMAGES;
            const swatchHex = getColorHex(color.name, color.hex);
            const pickerValue = isValidHexColor(color.hex) ? color.hex : swatchHex;
            const lightSwatch = isLightHex(swatchHex);
            return (
              <div key={color.key} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_5.5rem_auto] sm:items-end">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">
                      Color name *
                    </span>
                    <input
                      className="input-field"
                      placeholder="e.g. Black, White, Yellow"
                      maxLength={40}
                      value={color.name}
                      disabled={blocked || disabled}
                      onChange={(e) => {
                        const name = e.target.value;
                        const preset = getPresetColorHex(name);
                        const previousPreset = getPresetColorHex(color.name);
                        const patch = { name };
                        if (preset && (!color.hex || color.hex.toLowerCase() === previousPreset)) {
                          patch.hex = preset;
                        }
                        updateColor(index, patch);
                      }}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-slate-600">Swatch</span>
                    <input
                      type="color"
                      value={pickerValue}
                      disabled={blocked || disabled}
                      onChange={(e) => updateColor(index, { hex: e.target.value })}
                      className="h-[42px] w-full cursor-pointer rounded-md border border-slate-200 bg-white p-1"
                      aria-label={`Pick swatch color for ${color.name || `color ${index + 1}`}`}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeColor(index)}
                    disabled={blocked || disabled}
                    className="h-[42px] rounded-md border border-red-200 px-3 text-xs font-medium text-red-500 hover:bg-red-50 disabled:opacity-50"
                  >
                    Remove Color
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-2.5 text-xs text-slate-600"
                    title={color.name || 'Color preview'}
                  >
                    <span
                      className={`h-5 w-5 rounded-full border ${lightSwatch ? 'border-slate-300' : 'border-black/10'}`}
                      style={{ backgroundColor: swatchHex }}
                    />
                    {color.name.trim() || 'Color preview'}
                  </span>
                  {color.hex && (
                    <span className="text-[11px] uppercase text-slate-400">{color.hex}</span>
                  )}
                  <span className="ml-auto text-[11px] text-slate-400">
                    {colorCount}/{MAX_IMAGES_PER_COLOR} images
                  </span>
                </div>

                {(color.existingImages.length > 0 || color.newFiles.length > 0) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {color.existingImages.map((image, imageIndex) => (
                      <ImageThumb
                        key={`${image}-${imageIndex}`}
                        image={image}
                        label={color.name}
                        blocked={blocked || disabled}
                        onRemove={() => removeColorImage(index, 'existing', imageIndex)}
                      />
                    ))}
                    {color.newFiles.map((file, imageIndex) => (
                      <ImageThumb
                        key={`${file.name}-${file.size}-${file.lastModified}-${imageIndex}`}
                        image={file}
                        label={color.name}
                        blocked={blocked || disabled}
                        onRemove={() => removeColorImage(index, 'new', imageIndex)}
                      />
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label
                    className={`inline-flex cursor-pointer items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-gold ${
                      blocked || disabled || colorFull ? 'pointer-events-none opacity-50' : ''
                    }`}
                  >
                    + Add images
                    <input
                      type="file"
                      accept={ACCEPTED_IMAGES}
                      multiple
                      className="sr-only"
                      disabled={blocked || disabled || colorFull}
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        e.target.value = '';
                        addColorImages(index, files);
                      }}
                    />
                  </label>
                  <span className="text-[11px] text-slate-400">
                    JPG, PNG, WebP or GIF - compressed automatically
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Other Product Photos (optional)</h3>
            <p className="mt-1 text-xs text-slate-500">
              Extra photos not tied to a color, such as detail shots, size labels or packaging.
            </p>
          </div>
          <span className="text-[11px] text-slate-400">
            {galleryImages.length + galleryNewFiles.length}/{MAX_GALLERY_IMAGES} - total {totalImages}/{MAX_TOTAL_IMAGES}
          </span>
        </div>

        {(galleryImages.length > 0 || galleryNewFiles.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {galleryImages.map((image, imageIndex) => (
              <ImageThumb
                key={`${image}-${imageIndex}`}
                image={image}
                label="Product photo"
                blocked={blocked || disabled}
                onRemove={() => removeGalleryImage('existing', imageIndex)}
              />
            ))}
            {galleryNewFiles.map((file, imageIndex) => (
              <ImageThumb
                key={`${file.name}-${file.size}-${file.lastModified}-${imageIndex}`}
                image={file}
                label="Product photo"
                blocked={blocked || disabled}
                onRemove={() => removeGalleryImage('new', imageIndex)}
              />
            ))}
          </div>
        )}

        <div className="mt-3">
          <label
            className={`inline-flex cursor-pointer items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-gold ${
              blocked ||
              disabled ||
              galleryImages.length + galleryNewFiles.length >= MAX_GALLERY_IMAGES ||
              totalImages >= MAX_TOTAL_IMAGES
                ? 'pointer-events-none opacity-50'
                : ''
            }`}
          >
            + Add product photos
            <input
              type="file"
              accept={ACCEPTED_IMAGES}
              multiple
              className="sr-only"
              disabled={
                blocked ||
                disabled ||
                galleryImages.length + galleryNewFiles.length >= MAX_GALLERY_IMAGES ||
                totalImages >= MAX_TOTAL_IMAGES
              }
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                e.target.value = '';
                addGalleryFiles(files);
              }}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
