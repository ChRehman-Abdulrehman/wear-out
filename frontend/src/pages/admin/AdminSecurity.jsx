import { useEffect, useState } from 'react';
import api from '../../api';

export default function AdminSecurity() {
  const [enabled, setEnabled] = useState(null);
  const [setupData, setSetupData] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.admin2FAStatus()
      .then((res) => setEnabled(!!res.enabled))
      .catch(() => setError('Unable to load security settings.'));
  }, []);

  const startSetup = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await api.admin2FASetup();
      setSetupData(res);
      setCode('');
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not start 2FA setup.');
    } finally {
      setBusy(false);
    }
  };

  const enable = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.admin2FAEnable(code.replace(/\D/g, ''));
      setEnabled(true);
      setSetupData(null);
      setCode('');
      setMessage('Two-factor authentication is now enabled.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const disable = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api.admin2FADisable(password, code.replace(/\D/g, ''));
      setEnabled(false);
      setPassword('');
      setCode('');
      setMessage('Two-factor authentication has been disabled.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not disable 2FA.');
    } finally {
      setBusy(false);
    }
  };

  if (enabled === null && !error) {
    return <p className="text-sm text-slate-500">Loading security settings…</p>;
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold text-ink">Security</h1>
      <p className="text-slate-500 text-sm mb-6">Protect the admin panel with an authenticator app.</p>

      {error && <p className="text-red-600 text-sm mb-3">{error}</p>}
      {message && <p className="text-green-700 text-sm mb-3">{message}</p>}

      {enabled && (
        <div className="admin-surface p-5 space-y-4">
          <p className="text-sm font-medium text-green-700">Two-factor authentication is enabled.</p>
          <p className="text-sm text-slate-500">
            To turn it off, confirm your password and enter the current 6-digit code from your authenticator app.
          </p>
          <form onSubmit={disable} className="space-y-3">
            <input type="password" required autoComplete="current-password" className="input-field"
              placeholder="Admin password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={6} minLength={6} required
              autoComplete="one-time-code" className="input-field tracking-[0.3em] text-center"
              placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
            <button type="submit" disabled={busy || code.length !== 6 || !password}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white disabled:opacity-50">
              {busy ? 'Please wait…' : 'Disable 2FA'}
            </button>
          </form>
        </div>
      )}

      {!enabled && !setupData && (
        <div className="admin-surface p-5 space-y-4">
          <p className="text-sm font-medium text-slate-700">Two-factor authentication is not enabled.</p>
          <p className="text-sm text-slate-500">
            Add a second step to admin login using Google Authenticator, Microsoft Authenticator, Authy or any TOTP app.
          </p>
          <button type="button" onClick={startSetup} disabled={busy} className="btn-gold">
            {busy ? 'Please wait…' : 'Set Up 2FA'}
          </button>
        </div>
      )}

      {!enabled && setupData && (
        <div className="admin-surface p-5 space-y-4">
          <p className="text-sm font-medium text-slate-700">1. Scan this QR code with your authenticator app</p>
          {setupData.qrDataUrl && (
            <img src={setupData.qrDataUrl} alt="2FA QR code" className="w-48 h-48 border border-slate-200 rounded-lg bg-white" />
          )}
          <div>
            <p className="text-xs text-slate-500 mb-1">Or enter this setup key manually:</p>
            <code className="block text-xs bg-slate-100 rounded-lg px-3 py-2 break-all text-slate-700 select-all">
              {setupData.secret}
            </code>
          </div>
          <form onSubmit={enable} className="space-y-3">
            <p className="text-sm font-medium text-slate-700">2. Enter the 6-digit code shown in the app</p>
            <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={6} minLength={6} required autoFocus
              autoComplete="one-time-code" className="input-field tracking-[0.3em] text-center"
              placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
            <div className="flex items-center gap-3">
              <button type="submit" disabled={busy || code.length !== 6} className="btn-gold">
                {busy ? 'Verifying…' : 'Enable 2FA'}
              </button>
              <button type="button" disabled={busy} className="text-sm text-slate-500 hover:text-ink"
                onClick={() => { setSetupData(null); setCode(''); setError(''); }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
