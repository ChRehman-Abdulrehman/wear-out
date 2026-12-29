import { useEffect, useState } from 'react';
import api from '../../api';

const PAGES = [
  { value: '/', label: 'Home page only' },
  { value: '/shirts', label: 'Shirts' },
  { value: '/winter-wear', label: 'Winter Wear' },
  { value: '/herbals', label: 'Herbals' },
  { value: '/trousers', label: 'Trousers' },
  { value: '/caps', label: 'Caps' },
  { value: '/unstitch', label: 'Un Stitch' },
  { value: '/watches', label: 'Watches' },
  { value: '/accessories', label: 'Accessories' },
  { value: '/shoes', label: 'Shoes' },
  { value: '/blog', label: 'Blog' },
  { value: '/about', label: 'About' },
  { value: '/contact', label: 'Contact' },
  { value: '/track', label: 'Track Order' },
  { value: '/faq', label: 'FAQ' },
  { value: '/returns', label: 'Returns & Exchanges' },
  { value: '/bulk-orders', label: 'Bulk Orders' },
];

export default function Announcement() {
  const [text, setText] = useState('');
  const [page, setPage] = useState('/');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [sideImage, setSideImage] = useState('');
  const [sideUploading, setSideUploading] = useState(false);
  const [sideMsg, setSideMsg] = useState('');
  const [sideErr, setSideErr] = useState('');

  useEffect(() => {
    api
      .adminGetSettings()
      .then((s) => {
        setText(s?.announcement?.text || '');
        setPage(s?.announcement?.page || '/');
        setSideImage(s?.sideAnnouncement?.image || '');
      })
      .catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      await api.adminSaveSettings({ announcement: { text: text.trim(), page } });
      setMsg(text.trim() ? 'Saved! Banner live hai.' : 'Saved! Banner off kar diya gaya.');
    } catch (error) {
      setErr(error?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const uploadSideImage = async (file) => {
    if (!file) return;
    setSideUploading(true);
    setSideErr('');
    setSideMsg('');
    try {
      const { url } = await api.adminUploadSiteImage(file);
      await api.adminSaveSettings({ sideAnnouncement: { image: url } });
      setSideImage(url);
      setSideMsg('Image upload ho gayi aur live hai.');
    } catch (error) {
      setSideErr(error?.response?.data?.message || 'Upload failed');
    } finally {
      setSideUploading(false);
    }
  };

  const removeSideImage = async () => {
    setSideUploading(true);
    setSideErr('');
    setSideMsg('');
    try {
      await api.adminSaveSettings({ sideAnnouncement: { image: '' } });
      setSideImage('');
      setSideMsg('Side announcement band kar diya gaya.');
    } catch (error) {
      setSideErr(error?.response?.data?.message || 'Save failed');
    } finally {
      setSideUploading(false);
    }
  };

  const clear = async () => {
    setText('');
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      await api.adminSaveSettings({ announcement: { text: '', page } });
      setMsg('Banner band kar diya gaya.');
    } catch (error) {
      setErr(error?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <div className="flex justify-between items-center mb-2">
        <h1 className="text-2xl font-semibold text-ink">Announcement Banner</h1>
        <button className="btn-gold" onClick={save} disabled={saving}>
          {saving ? 'Saving.' : 'Save Changes'}
        </button>
      </div>
      <p className="text-sm text-slate-500 mb-6">
        Yeh banner Home page aur neeche select kiye gaye page par headline box ki tarah chalega. Text right se left scroll
        hoga aur customer X dabakar band kar sakta hai.
      </p>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div>
          <label className="text-sm font-medium text-slate-700 block mb-1">Announcement Text</label>
          <textarea
            className="input-field min-h-[90px]"
            maxLength={300}
            value={text}
            placeholder="e.g. Eid Sale - 30% OFF on all shirts. Free delivery above Rs 5,000."
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex justify-between mt-1">
            <p className="text-xs text-slate-400">Khaali chhodne par banner show nahi hoga.</p>
            <p className="text-xs text-slate-400">{text.length}/300</p>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700 block mb-1">Extra Page</label>
          <select className="input-field" value={page} onChange={(e) => setPage(e.target.value)}>
            {PAGES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-400 mt-1">
            Banner har haal mein Home page par dikhega. Yahan jo page chuno, wahan bhi dikhega.
          </p>
        </div>

        <div>
          <p className="text-sm font-medium text-slate-700 mb-2">Preview</p>
          <div className="relative overflow-hidden rounded-md bg-[#1F1F1F] border border-[#FF1F1F]/40">
            <div className="px-9 py-2 overflow-hidden">
              <div className="flex w-max items-center whitespace-nowrap">
                <span className="mr-4 inline-block h-1.5 w-1.5 rounded-full bg-[#FF1F1F]" />
                <span className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em] text-[#E8E8E8]">
                  {text.trim() || 'Your announcement text will appear here'}
                </span>
              </div>
            </div>
            <span className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-[#E8E8E8]/80">
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                <path d="M6.3 5.3a1 1 0 0 1 1.4 0L10 7.6l2.3-2.3a1 1 0 1 1 1.4 1.4L11.4 9l2.3 2.3a1 1 0 0 1-1.4 1.4L10 10.4l-2.3 2.3a1 1 0 0 1-1.4-1.4L8.6 9 6.3 6.7a1 1 0 0 1 0-1.4Z" />
              </svg>
            </span>
          </div>
        </div>

        {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">{msg}</p>}
        {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{err}</p>}

        <div className="flex gap-3">
          <button className="btn-gold" onClick={save} disabled={saving}>
            {saving ? 'Saving.' : 'Save Changes'}
          </button>
          <button className="btn-outline" onClick={clear} disabled={saving}>
            Turn Off Banner
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 mt-6">
        <div>
          <h2 className="text-lg font-semibold text-ink">Right Side Image Announcement</h2>
          <p className="text-sm text-slate-500 mt-1">
            Yeh image website ke right side par ek box mein show hogi. Customer X dabakar band kar sakta hai, lekin
            website dobara load hone par box phir show hoga.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <div className="w-36 h-44 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
            {sideImage ? (
              <img src={sideImage} alt="Side announcement preview" className="block w-full h-full object-cover" />
            ) : (
              <span className="text-xs text-slate-400 text-center px-2">No image selected</span>
            )}
          </div>
          <div className="space-y-3">
            <label className={`btn-gold inline-block cursor-pointer ${sideUploading ? 'opacity-60' : ''}`}>
              {sideUploading ? 'Uploading.' : sideImage ? 'Change Image' : 'Upload Image'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={sideUploading}
                onChange={(e) => {
                  uploadSideImage(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {sideImage && (
              <button className="btn-outline block" onClick={removeSideImage} disabled={sideUploading}>
                Remove Image
              </button>
            )}
            <p className="text-xs text-slate-400 max-w-xs">
              Square ya portrait image best rahegi. Recommended size: 600 x 750 px.
            </p>
          </div>
        </div>

        {sideMsg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">{sideMsg}</p>}
        {sideErr && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{sideErr}</p>}
      </div>
    </div>
  );
}
