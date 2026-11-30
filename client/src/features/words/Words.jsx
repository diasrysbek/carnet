import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, Volume2 } from 'lucide-react';
import { api, errText } from '../../lib/api.js';
import { speak } from '../../lib/speech.js';
import { insertAtCaret } from '../../lib/caret.js';
import AccentBar from '../../components/AccentBar.jsx';

export default function Words() {
  const { t } = useTranslation();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [example, setExample] = useState('');
  const [text, setText] = useState('');
  const [found, setFound] = useState(null);
  const [mine, setMine] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const frontRef = useRef(null);
  const load = () => api('/vocab/mine').then((d) => setMine(d.cards)).catch(() => {});
  useEffect(() => { load(); }, []);

  const run = async (fn) => { setErr(''); setMsg(''); setBusy(true); try { await fn(); } catch (e) { setErr(errText(t, e)); } finally { setBusy(false); } };
  const addOne = (e) => { e.preventDefault(); return run(async () => {
    await api('/vocab', { method: 'POST', body: { front_fr: front, back, example_fr: example } });
    setFront(''); setBack(''); setExample(''); setMsg(t('words.added', { count: 1 })); await load();
  }); };
  const extract = (e) => { e.preventDefault(); return run(async () => {
    const d = await api('/vocab/extract', { method: 'POST', body: { text } });
    setFound(d.words); if (!d.words.length) setMsg(t('words.nothingNew'));
  }); };
  const addFound = () => run(async () => {
    const cards = found.filter((w) => w.back.trim()).map((w) => ({ front_fr: w.fr, back: w.back, example_fr: w.example }));
    const d = await api('/vocab/bulk', { method: 'POST', body: { cards } });
    setMsg(t('words.added', { count: d.added })); setFound(null); setText(''); await load();
  });
  const del = (id) => run(async () => { await api(`/vocab/${id}`, { method: 'DELETE' }); await load(); });
  const setBackAt = (i, v) => setFound((f) => f.map((w, k) => (k === i ? { ...w, back: v } : w)));

  return (
    <div className="narrow wide">
      <h1>{t('words.title')}</h1>
      <p>{t('words.intro')}</p>

      <h2>{t('words.addTitle')}</h2>
      <form onSubmit={addOne} className="sheet form">
        <label>{t('words.front')}
          <input ref={frontRef} className="input" lang="fr" required maxLength={80} autoCapitalize="off" spellCheck={false} value={front} onChange={(e) => setFront(e.target.value)} />
        </label>
        <AccentBar onInsert={(ch) => insertAtCaret(frontRef.current, front, setFront, ch)} />
        <label>{t('words.back')}
          <input className="input" required maxLength={120} value={back} onChange={(e) => setBack(e.target.value)} />
        </label>
        <label>{t('words.example')}
          <input className="input" lang="fr" maxLength={200} value={example} onChange={(e) => setExample(e.target.value)} />
        </label>
        <button className="btn" disabled={busy}>{t('words.add')}</button>
      </form>

      <h2>{t('words.textTitle')}</h2>
      <p>{t('words.textIntro')}</p>
      <form onSubmit={extract} className="sheet form">
        <label>{t('words.textLabel')}
          <textarea className="input" lang="fr" rows={7} required minLength={120} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <small className="muted">{t('words.privacy')}</small>
        <button className="btn" disabled={busy}>{t('words.find')}</button>
      </form>

      {found && found.length > 0 && (
        <section className="sheet">
          <ul className="found">
            {found.map((w, i) => (
              <li key={w.fr}>
                <div>
                  <b className="fr">{w.fr}</b>
                  <button type="button" className="icon-btn" onClick={() => speak(w.fr)} aria-label={t('common.listen')}><Volume2 size={18} aria-hidden="true" /></button>
                  {w.example && <p className="tr-line">{w.example}</p>}
                </div>
                <input className="input" value={w.back} placeholder={t('words.translation')} aria-label={`${w.fr}: ${t('words.translation')}`} maxLength={120} onChange={(e) => setBackAt(i, e.target.value)} />
              </li>
            ))}
          </ul>
          <button className="btn" disabled={busy || !found.some((w) => w.back.trim())} onClick={addFound}>{t('words.addFound')}</button>
        </section>
      )}

      {err && <p role="alert" className="error">{err}</p>}
      {msg && <p role="status">{msg}</p>}

      <h2>{t('words.mine')}</h2>
      {mine.length === 0 ? <p className="muted">{t('words.empty')}</p> : (
        <ul className="lines">
          {mine.map((c) => (
            <li key={c.id}>
              <span><b className="fr">{c.front_fr}</b> <span className="muted">{c.back}</span></span>
              <button className="icon-btn" onClick={() => del(c.id)} aria-label={`${t('words.delete')}: ${c.front_fr}`}><Trash2 size={18} aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
