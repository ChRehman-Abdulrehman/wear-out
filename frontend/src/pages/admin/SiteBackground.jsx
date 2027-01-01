import { useEffect, useRef, useState } from 'react';
import api from '../../api';
import { imgUrl } from '../../lib/img';

const EMPTY = { type: '', url: '', poster: '' };

const looksLikeVideo = (url) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url || '');

const resolve = (v) => {
  if (!v) return '';
  if (v.startsWith('http') || v.startsWith('/')) return v;
  return imgUrl(v);
};

export default function SiteBackground() {
  const [bg, setBg] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const [progress, setProgress] = useState(0);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const mediaInputRef = useRef(null);
  const posterInputRef = useRef(null);

  useEffect(() => {
    api
      .adminGetSettings()
      .then((s) => {
        const b = s.siteBackground || {};
        setBg({
          type: b.type || '',
          url: b.url || '',
          poster: b.poster || '',
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const setField = (key, value) => setBg((prev) => ({ ...prev, [key]: value }));

  const onPickMedia = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setMsg('');
    setProgress(0);
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setErr('Sirf image ya video file upload karo (jpg, png, webp, mp4, webm, mov).');
      return;
    }
    setUploading('media');
    try {
      if (isVideo) {
        const { url } = await api.adminUploadSiteVideo(file, setProgress);
        setBg((prev) => ({ ...prev, type: 'video', url }));
        setMsg('Video upload ho gaya — neeche Save Changes dabao.');
      } else {
        const { url } = await api.adminUploadSiteImage(file);
        setBg((prev) => ({ ...prev, type: 'image', url }));
        setMsg('Image upload ho gayi — neeche Save Changes dabao.');
      }
    } catch (error) {
      setErr(error?.response?.data?.message || 'Upload failed');
    } finally {
      setUploading('');
      setProgress(0);
    }
  };

  const onPickPoster = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    setMsg('');
    setUploading('poster');
    try {
      const { url } = await api.adminUploadSiteImage(file);
      setField('poster', url);
      setMsg('Poster upload ho gaya — Save Changes dabao.');
    } catch (error) {
      setErr(error?.response?.data?.message || 'Upload failed');
    } finally {
      setUploading('');
    }
  };

  const save = async (payloadOverride) => {
    setSaving(true);
    setErr('');
    setMsg('');
    try {
      const payload = payloadOverride || {
        type: bg.type || (looksLikeVideo(bg.url) ? 'video' : 'image'),
        url: (bg.url || '').trim(),
        poster: (bg.poster || '').trim(),
      };
      await api.adminSaveSettings({ siteBackground: payload });
      if (payloadOverride) setBg(EMPTY);
      setMsg('Saved! Site background live ho gaya.');
    } catch (error) {
      setErr(error?.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const busy = saving || Boolean(uploading);
  const isVideo = bg.type === 'video' || looksLikeVideo(bg.url);

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-2">
        <h1 className="text-2xl font-semibold text-ink">Site Background</h1>
        <div className="flex items-center gap-2">
          {bg.url && (
            <button
              type="button"
              className="text-sm text-red-500 hover:text-red-600 px-2"
              disabled={busy}
              onClick={() => save(EMPTY)}
            >
              Remove Background
            </button>
          )}
          <button className="btn-gold" onClick={() => save()} disabled={busy}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
      <p className="text-sm text-slate-500 mb-4">
        Puri site ke peeche ek fixed background lagao — image ya video. Background content ke peeche rehta hai, text ya product images ke upar nahi aata.
        Video 15–20 second ki rakho (mp4/webm, max 80 MB) — wo scroll ke saath scrub hoti hai.
      </p>
      {msg && <p className="text-sm text-green-600 mb-3">{msg}</p>}
      {err && <p className="text-sm text-red-500 mb-3">{err}</p>}

      <div className="admin-surface p-4 mb-4">
        <div className="relative w-full h-56 sm:h-72 rounded-lg overflow-hidden border border-slate-200 bg-[#0e0e0e]">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">Loading…</div>
          ) : bg.url ? (
            isVideo ? (
              <>
                {bg.poster ? (
                  <img src={resolve(bg.poster)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : null}
                <video
                  key={bg.url}
                  src={resolve(bg.url)}
                  poster={bg.poster ? resolve(bg.poster) : undefined}
                  className="absolute inset-0 h-full w-full object-cover"
                  muted
                  loop
                  autoPlay
                  playsInline
                  controls
                />
              </>
            ) : (
              <>
                <img src={resolve(bg.url)} alt="Site background preview" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(244,244,241,0.7),rgba(244,244,241,0.6),rgba(244,244,241,0.76))]" />
                <span className="absolute left-3 top-3 rounded bg-black/45 px-2 py-1 text-[10px] uppercase tracking-widest text-white">
                  Preview with readability overlay
                </span>
              </>
            )
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-300">
              <span className="text-4xl leading-none">▦</span>
              <span className="text-xs uppercase tracking-widest">No background set</span>
            </div>
          )}
        </div>
      </div>

      <div className="admin-surface p-4 space-y-4">
        <div>
          <p className="text-sm font-medium text-ink mb-1">Upload Image / Video</p>
          <p className="text-xs text-slate-400 mb-3">
            Image (jpg, png, webp) ya video (mp4, webm, mov — 15–20 sec recommended, max 80 MB). Mobile par bhi auto cover hota hai.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn-outline"
              onClick={() => mediaInputRef.current?.click()}
              disabled={busy}
            >
              {uploading === 'media' ? (progress ? `Uploading… ${progress}%` : 'Uploading…') : 'Upload Media'}
            </button>
            {uploading === 'media' && progress > 0 && (
              <div className="h-2 w-40 overflow-hidden rounded bg-slate-200">
                <div className="h-full bg-[#FF1F1F] transition-[width] duration-200" style={{ width: `${progress}%` }} />
              </div>
            )}
            <input
              ref={mediaInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={onPickMedia}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-ink mb-2" htmlFor="bg-type">
              Background Type
            </label>
            <select
              id="bg-type"
              className="input-field"
              value={isVideo ? 'video' : bg.url ? 'image' : bg.type || 'image'}
              onChange={(e) => setField('type', e.target.value)}
            >
              <option value="image">Image</option>
              <option value="video">Video (scroll scrub)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-2" htmlFor="bg-url">
              Media URL
            </label>
            <input
              id="bg-url"
              className="input-field text-xs"
              placeholder="https://…  ya  /uploads/…"
              value={bg.url}
              onChange={(e) => {
                const value = e.target.value;
                setBg((prev) => ({
                  ...prev,
                  url: value,
                  type: prev.type === 'video' || looksLikeVideo(value) ? 'video' : 'image',
                }));
              }}
            />
          </div>
        </div>

        {isVideo && (
          <div className="border-t border-slate-200 pt-4">
            <p className="text-sm font-medium text-ink mb-1">Video Poster (optional)</p>
            <p className="text-xs text-slate-400 mb-3">
              Slow internet par video load hone tak ye image dikhegi (aur reduced-motion users ko bhi). Image upload karo.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="btn-outline"
                onClick={() => posterInputRef.current?.click()}
                disabled={busy}
              >
                {uploading === 'poster' ? 'Uploading…' : 'Upload Poster Image'}
              </button>
              {bg.poster && (
                <button
                  type="button"
                  className="text-xs text-red-500 hover:text-red-600"
                  onClick={() => setField('poster', '')}
                >
                  Remove Poster
                </button>
              )}
              <input
                ref={posterInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={onPickPoster}
              />
            </div>
            <input
              className="input-field mt-3 text-xs"
              placeholder="…ya poster image ka direct URL paste karo"
              value={bg.poster || ''}
              onChange={(e) => setField('poster', e.target.value)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
