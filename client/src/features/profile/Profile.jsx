import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, errText } from '../../lib/api.js';
import { SUPPORTED } from '../../i18n/index.js';
import { LANG_NAMES } from '../auth/AuthPage.jsx';
import { useAuth } from '../../app/auth.jsx';

const GOALS = ['travel', 'work', 'study', 'move', 'family', 'media', 'fluent', 'interest', 'other'];

export default function Profile() {
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const { user, goal, level, refresh } = useAuth();
  const [lang, setLang] = useState(user.language);
  const [type, setType] = useState(goal?.type || 'travel');
  const [other, setOther] = useState(goal?.custom_text || '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault(); setErr(''); setMsg(''); setBusy(true);
    try {
      if (lang !== user.language) { await api('/me', { method: 'PATCH', body: { language: lang } }); await i18n.changeLanguage(lang); }
      if (type !== goal?.type || (type === 'other' && other !== goal?.custom_text)) await api('/profile/goal', { method: 'PATCH', body: { type, customText: other } });
      await refresh();
      setMsg(t('profile.saved'));
    } catch (x) { setErr(errText(t, x)); } finally { setBusy(false); }
  }
  async function logout() { await api('/auth/logout', { method: 'POST' }); await refresh(); nav('/login'); }

  return (
    <div className="narrow">
      <h1>{t('profile.title')}</h1>
      <p className="muted">{user.email}{level ? `, ${t('profile.level', { level })}` : ''}</p>
      <form onSubmit={save} className="sheet form">
        <label>{t('profile.language')}
          <select className="input" value={lang} onChange={(e) => setLang(e.target.value)}>
            {SUPPORTED.map((l) => <option key={l} value={l}>{LANG_NAMES[l]}</option>)}
          </select>
        </label>
        <label>{t('profile.goal')}
          <select className="input" value={type} onChange={(e) => setType(e.target.value)}>
            {GOALS.map((g) => <option key={g} value={g}>{t(`onboarding.goal.${g}`)}</option>)}
          </select>
        </label>
        {type === 'other' && <textarea className="input" rows={3} maxLength={300} placeholder={t('onboarding.goalOtherPlaceholder')} value={other} onChange={(e) => setOther(e.target.value)} />}
        <small className="muted">{t('profile.rebuild')}</small>
        {err && <p role="alert" className="error">{err}</p>}
        {msg && <p role="status">{msg}</p>}
        <button className="btn" disabled={busy}>{t('common.save')}</button>
      </form>
      <button className="btn ghost" onClick={logout}>{t('auth.logout')}</button>
    </div>
  );
}
