import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, errText } from '../../lib/api.js';
import { SUPPORTED } from '../../i18n/index.js';
import { useAuth } from '../../app/auth.jsx';
import MascotSay from '../../components/MascotSay.jsx';

export const LANG_NAMES = { ru: 'Русский', kk: 'Қазақша', en: 'English' };

export default function AuthPage({ mode }) {
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const reg = mode === 'register';

  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api(`/auth/${reg ? 'register' : 'login'}`, { method: 'POST', body: { email, password, language: i18n.language } });
      await refresh();
      nav('/dashboard', { replace: true });
    } catch (x) { setErr(errText(t, x)); } finally { setBusy(false); }
  }

  return (
    <main className="page narrow">
      <MascotSay mood="cheer" size={110}>{t('mascot.welcome')}</MascotSay>
      <h1>{reg ? t('auth.registerTitle') : t('auth.loginTitle')}</h1>
      <form onSubmit={submit} className="sheet form">
        {reg && (
          <label>{t('common.language')}
            <select className="input" value={i18n.language} onChange={(e) => i18n.changeLanguage(e.target.value)}>
              {SUPPORTED.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
            </select>
          </label>
        )}
        <label>{t('auth.email')}
          <input className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>{t('auth.password')}
          <input className="input" type="password" autoComplete={reg ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
          {reg && <small className="muted">{t('auth.passwordHint')}</small>}
        </label>
        {err && <p role="alert" className="error">{err}</p>}
        <button className="btn" disabled={busy}>{reg ? t('auth.register') : t('auth.login')}</button>
      </form>
      <p><Link to={reg ? '/login' : '/register'}>{reg ? t('auth.toLogin') : t('auth.toRegister')}</Link></p>
    </main>
  );
}
