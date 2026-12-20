import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import { useAdminAuth } from '../../context/AdminAuth';
import WoLogo from '../../components/WoLogo';
import SEO from '../../components/SEO';
import { ADMIN_LOGIN_PATH } from '../../authPaths';

export default function AdminLogin() {
  const navigate = useNavigate();
  const { login } = useAdminAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.login(form.email, form.password);
      if (res.requires2FA) {
        setChallenge(res.tempToken);
        setCode('');
        return;
      }
      login(res.token, res.email);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const submit2FA = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.verifyAdmin2FA(challenge, code.replace(/\s+/g, ''));
      login(res.token, res.email);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mist flex items-center justify-center px-4">
      <SEO
        title="Admin Sign In | Wear Out"
        description="Secure admin sign-in for Wear Out store management."
        url={ADMIN_LOGIN_PATH}
        robots="noindex, nofollow, noarchive"
      />
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
        <div className="flex flex-col items-center mb-6">
          <WoLogo mode="nav" size={56} />
          <h1 className="font-display text-3xl text-ink tracking-widest mt-2">WEAR OUT</h1>
          <p className="text-slate-500 text-sm tracking-wide">Admin Control Center</p>
        </div>
        {error && <p className="text-red-600 text-sm mb-3 text-center">{error}</p>}
        {!challenge ? (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-sm text-slate-600">Email</label>
              <input type="email" required autoComplete="username" className="input-field" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" />
            </div>
            <div>
              <label className="text-sm text-slate-600">Password</label>
              <input type="password" required autoComplete="current-password" className="input-field" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="btn-gold w-full">
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={submit2FA} className="space-y-4">
            <div>
              <label className="text-sm text-slate-600">Authenticator Code</label>
              <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={6} minLength={6} required
                autoComplete="one-time-code" autoFocus className="input-field text-center tracking-[0.4em]"
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
              <p className="text-xs text-slate-400 mt-2">Enter the 6-digit code from your authenticator app.</p>
            </div>
            <button type="submit" disabled={loading || code.length !== 6} className="btn-gold w-full">
              {loading ? 'Verifying…' : 'Verify & Sign In'}
            </button>
            <button type="button" disabled={loading} className="w-full text-xs text-slate-500 hover:text-ink"
              onClick={() => { setChallenge(null); setCode(''); setError(''); }}>
              Back to email & password
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
