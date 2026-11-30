import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ExternalLink } from 'lucide-react';
import { api, errText } from '../../lib/api.js';

export default function Sources() {
  const { t } = useTranslation();
  const [tab, setTab] = useState('link');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [list, setList] = useState([]);
  const [out, setOut] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api('/sources').then((d) => setList(d.sources)).catch(() => {});
  useEffect(() => { load(); }, []);

  async function submit(e) {
    e.preventDefault(); setErr(''); setOut(null); setBusy(true);
    try { setOut(await api('/sources', { method: 'POST', body: tab === 'link' ? { url } : { text } })); setUrl(''); setText(''); load(); }
    catch (x) { setErr(errText(t, x)); } finally { setBusy(false); }
  }

  return (
    <div className="narrow">
      <h1>{t('sources.title')}</h1>
      <p>{t('sources.intro')}</p>
      <div role="tablist" className="tabs">
        {['link', 'text'].map((k) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t(k === 'link' ? 'sources.tabLink' : 'sources.tabText')}</button>)}
      </div>
      <form onSubmit={submit} className="sheet form">
        {tab === 'link'
          ? <label>{t('sources.url')}<input className="input" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} /></label>
          : <label>{t('sources.text')}<textarea className="input" rows={8} required minLength={200} value={text} onChange={(e) => setText(e.target.value)} /></label>}
        <small className="muted">{t('sources.privacy')}</small>
        {err && <p role="alert" className="error">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? t('sources.creating') : t('sources.create')}</button>
      </form>
      {out && (
        <section className="sheet">
          <h2>{t('sources.ready')}</h2>
          <p>{out.title}, {out.level}</p>
          <p>{t('sources.cards', { count: out.cards })}</p>
          <Link className="btn" to={`/lesson/${out.lessonId}`}>{t('common.start')}</Link>
        </section>
      )}
      {list.length === 0 && !out ? <p className="muted">{t('sources.empty')}</p> : (
        <ul className="lines">
          {list.map((s) => (
            <li key={s.id}>
              <Link to={`/lesson/${s.lesson_id}`}>{s.title || `#${s.id}`}</Link>
              {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="muted inline-icon">{t('sources.original')}<ExternalLink size={14} aria-hidden="true" /></a>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
