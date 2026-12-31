import { useEffect, useRef, useState } from 'react';
import api from '../../api';
import { imgUrl } from '../../lib/img';

const FIELDS = [
  {
    key: 'heroCutout',
    label: 'Hero Product Cutout (transparent PNG)',
    hint: 'WEAR OUT heading ke aage overlap karne wali transparent product image. Khali chhoro to built-in jacket cutout chalti hai.',
    cutout: true,
  },
  {
    key: 'hero',
    label: 'Home Hero Backdrop (optional)',
    hint: 'Hero ke peeche halki si dark texture ke liye. Khali chhoro to sirf studio lighting aur dark background dikhega.',
  },
  { key: 'newArrivals', label: 'New Arrivals Banner', hint: 'Banner above the New Arrivals slide row' },
  { key: 'shoes', label: 'Shoes Banner', hint: 'Banner above the Shoes slide row' },
  { key: 'shirts', label: 'Shirts Banner', hint: 'Banner above the Shirts slide row' },
  { key: 'winterWear', label: 'Winter Wear Banner', hint: 'Banner above the Winter Wear slide row' },
  { key: 'unstitch', label: 'Un Stitch Banner', hint: 'Banner above the Un Stitch slide row' },
  { key: 'trousers', label: 'Trousers Banner', hint: 'Banner above the Trousers slide row' },
  { key: 'accessories', label: 'Accessories Banner', hint: 'Banner above the Accessories slide row' },
];

const resolve = (v) => {
  if (!v) return '';
  if (v.startsWith('http') || v.startsWith('/')) return v;
  return imgUrl(v);
};

export default function HomeImages() {
  const [images, setImages] = useState({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [uploadingKey, setUploadingKey] = useState('');
  const inputsRef = useRef({});

  useEffect(() => {
    api
      .adminGetSettings()
      .then((s) => setImages(s.homeImages || {}))
      .catch(() => {});
  }, []);

  const setField = (key, value) => setImages((prev) => ({ ...prev, [key]: value }));

  const onPick = async (key, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setMsg('');
    setUploadingKey(key);
    try {
      const { url } = await api.adminUploadSiteImage(file);
      setField(key, url);
      setMsg('Image uploaded — neeche Save Changes dabao');
    } catch (error) {
      setErr(error?.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingKey('');
    }
  };

  const save = async () => {
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      await api.adminSaveSettings({ homeImages: images });
      setMsg('Saved! Home page par nayi images aa gayi hain.');
    } catch (error) {
      setErr(error?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-2xl font-semibold text-ink">Home Page Images</h1>
        <button className="btn-gold" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
      <p className="text-sm text-slate-500 mb-4">
        Yahan se home page ka cinematic hero aur har section ke banner change karo. Image na lagao to built-in design ya automatic product image chalti rahegi.
      </p>
      {msg && <p className="text-sm text-green-600 mb-3">{msg}</p>}
      {err && <p className="text-sm text-red-500 mb-3">{err}</p>}

      <div className="space-y-4">
        {FIELDS.map((f) => {
          const val = images[f.key] || '';
          return (
            <div key={f.key} className="admin-surface p-4 flex flex-col sm:flex-row gap-4">
              <div
                className={`relative w-full sm:w-64 h-36 shrink-0 rounded-md overflow-hidden border ${
                  f.cutout ? 'border-slate-700 bg-[#0B0B0D]' : 'border-slate-200 bg-slate-100'
                }`}
              >
                {val ? (
                  <img
                    src={resolve(val)}
                    alt={f.label}
                    className={`absolute inset-0 w-full h-full ${f.cutout ? 'object-contain p-2' : 'object-cover'}`}
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                    {f.cutout ? 'Built-in jacket cutout' : 'Studio lighting (default)'}
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink">{f.label}</p>
                <p className="text-xs text-slate-400 mb-3">{f.hint}</p>
                <div className="flex flex-wrap gap-2 items-center">
                  <button
                    className="btn-outline !py-2"
                    onClick={() => inputsRef.current[f.key]?.click()}
                    disabled={uploadingKey === f.key}
                  >
                    {uploadingKey === f.key ? 'Uploading…' : 'Upload Image'}
                  </button>
                  {val && (
                    <button
                      className="text-xs text-red-500 hover:text-red-600"
                      onClick={() => setField(f.key, '')}
                    >
                      Remove
                    </button>
                  )}
                  <input
                    ref={(el) => (inputsRef.current[f.key] = el)}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => onPick(f.key, e)}
                  />
                </div>
                <input
                  className="input-field mt-3 text-xs"
                  placeholder="…ya image ka direct URL paste karo"
                  value={val}
                  onChange={(e) => setField(f.key, e.target.value)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
