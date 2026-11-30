import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Info, Volume2 } from 'lucide-react';
import { api, errText } from '../../lib/api.js';
import { speak } from '../../lib/speech.js';
import { checkDictation } from '../../lib/dictation.js';
import { insertAtCaret } from '../../lib/caret.js';
import AccentBar from '../../components/AccentBar.jsx';
import MascotSay from '../../components/MascotSay.jsx';

const RATES = [['again', 1], ['hard', 3], ['good', 4], ['easy', 5]];
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

export default function Vocab() {
  const { t } = useTranslation();
  const [cards, setCards] = useState(null);
  const [total, setTotal] = useState(0);
  const [mode, setMode] = useState('flip');
  const [show, setShow] = useState(false);
  const [picked, setPicked] = useState(null);
  const [typed, setTyped] = useState('');
  const [dict, setDict] = useState(null); // null | ok | accent | wrong
  const [err, setErr] = useState('');
  const pool = useRef([]);
  const inputRef = useRef(null);

  useEffect(() => {
    api('/vocab/due').then((d) => { setCards(d.cards); setTotal(d.cards.length); pool.current = d.cards; }).catch((e) => setErr(errText(t, e)));
  }, [t]);

  const c = cards?.[0];
  const canChoose = pool.current.length >= 4;
  const options = useMemo(() => {
    if (!c) return [];
    const others = shuffle(pool.current.filter((x) => x.id !== c.id && x.back !== c.back)).slice(0, 3);
    return shuffle([c, ...others]);
  }, [c?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (c && mode === 'choose') speak(c.front_fr); }, [c?.id, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (c && mode === 'dictation') { speak(c.front_fr); inputRef.current?.focus(); } }, [c?.id, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <p role="alert" className="error">{err}</p>;
  if (!cards) return <p className="muted">{t('common.loading')}</p>;

  const reset = () => { setShow(false); setPicked(null); setTyped(''); setDict(null); };
  async function rate(quality) {
    try { await api(`/vocab/${c.id}/review`, { method: 'POST', body: { quality } }); setCards((x) => x.slice(1)); reset(); }
    catch (e) { setErr(errText(t, e)); }
  }
  const reveal = () => { setShow(true); speak(c.front_fr); };
  const pick = (o) => { setPicked(o.id); speak(c.front_fr); };
  const checkTyped = () => { if (dict === null && typed.trim()) { setDict(checkDictation(typed, c.front_fr)); speak(c.front_fr); } };
  const switchMode = (m) => { setMode(m); reset(); };
  const done = total - cards.length;
  const dictQuality = { ok: 4, accent: 3, wrong: 1 };

  return (
    <div className="narrow">
      <h1>{t('vocab.title')}</h1>
      {total > 0 && (<>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><span style={{ width: `${(done / total) * 100}%` }} /></div>
        <p className="muted">{t('vocab.progress', { done, total })}</p>
      </>)}

      {total === 0 && (<><MascotSay mood="happy" size={96}>{t('mascot.cardsEmpty')}</MascotSay><p>{t('vocab.empty')}</p></>)}

      {total > 0 && !c && (
        <div className="finish">
          <span className="mark big-mark stamp-in" aria-hidden="true"><Check size={44} /></span>
          <MascotSay mood="cheer" size={96}>{t('mascot.cardsDone')}</MascotSay>
          <h2>{t('vocab.finished')}</h2>
          <p>{t('vocab.reviewedCount', { count: total })}</p>
          <Link className="btn" to="/dashboard">{t('vocab.backToRoute')}</Link>
        </div>
      )}

      {c && (<>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === 'flip'} className={mode === 'flip' ? 'on' : ''} onClick={() => switchMode('flip')}>{t('vocab.modeFlip')}</button>
          <button role="tab" aria-selected={mode === 'choose'} className={mode === 'choose' ? 'on' : ''} disabled={!canChoose} onClick={() => switchMode('choose')}>{t('vocab.modeChoose')}</button>
          <button role="tab" aria-selected={mode === 'dictation'} className={mode === 'dictation' ? 'on' : ''} onClick={() => switchMode('dictation')}>{t('vocab.modeDictation')}</button>
        </div>
        {!canChoose && mode !== 'dictation' && <p className="st-meta">{t('vocab.chooseNeed')}</p>}

        <div className="stack">
          {cards.slice(1, 3).map((x, k) => <div key={x.id} className="vcard behind" style={{ '--k': k + 1 }} aria-hidden="true" />)}
          <article className="vcard">
            {mode !== 'dictation' && (<>
              <p className="word">{c.front_fr}
                <button className="icon-btn" onClick={() => speak(c.front_fr)} aria-label={t('common.listen')}><Volume2 size={22} aria-hidden="true" /></button>
              </p>
              {c.pron && <p className="pron big-pron">[{c.pron}]</p>}
            </>)}

            {mode === 'flip' && show && (<>
              <p className="big-t">{c.back}</p>
              {c.example_fr && (
                <div className="example">
                  <p className="fr">{c.example_fr}<button className="icon-btn" onClick={() => speak(c.example_fr)} aria-label={t('common.listen')}><Volume2 size={18} aria-hidden="true" /></button></p>
                  {c.example_back && <p className="tr-line">{c.example_back}</p>}
                </div>
              )}
              {c.back_status === 'needs_review' && <p className="st-meta review"><Info size={14} aria-hidden="true" />{t('translation.needsReview')}</p>}
            </>)}

            {mode === 'choose' && (
              <fieldset className="opts" disabled={picked !== null}>
                <legend className="muted">{t('vocab.chooseTitle')}</legend>
                {options.map((o) => (
                  <button key={o.id} className={`opt btn-opt${picked !== null && o.id === c.id ? ' right' : ''}${picked === o.id && o.id !== c.id ? ' wrong' : ''}`} onClick={() => pick(o)}>{o.back}</button>
                ))}
              </fieldset>
            )}

            {mode === 'dictation' && (
              <form onSubmit={(e) => { e.preventDefault(); checkTyped(); }}>
                <p className="muted">{t('vocab.dictationHint')}</p>
                <p className="big-t">{c.back}</p>
                <button type="button" className="btn ghost listen" onClick={() => speak(c.front_fr)}><Volume2 size={22} aria-hidden="true" />{t('lesson.listenPlay')}</button>
                <input ref={inputRef} className="input" lang="fr" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
                  value={typed} disabled={dict !== null} placeholder={t('vocab.typeHere')} aria-label={t('vocab.typeHere')} onChange={(e) => setTyped(e.target.value)} />
                <AccentBar disabled={dict !== null} onInsert={(ch) => insertAtCaret(inputRef.current, typed, setTyped, ch)} />
                {dict === null && <button className="btn" disabled={!typed.trim()}>{t('common.check')}</button>}
                {dict !== null && (
                  <div className={`feedback ${dict === 'ok' ? 'ok' : 'bad'}`}>
                    <p className="fb-title">{dict === 'ok' ? <Check size={20} aria-hidden="true" /> : null}{dict === 'ok' ? t('vocab.dictOk') : dict === 'accent' ? t('vocab.dictAccent', { word: c.front_fr }) : t('vocab.dictWrong', { word: c.front_fr })}</p>
                    {c.pron && <p className="pron">[{c.pron}]</p>}
                  </div>
                )}
              </form>
            )}
          </article>
        </div>

        {mode === 'flip' && (!show
          ? <button className="btn" onClick={reveal}>{t('vocab.showAnswer')}</button>
          : <div className="row-btns">{RATES.map(([k, q]) => <button key={k} className="btn ghost" onClick={() => rate(q)}>{t(`vocab.${k}`)}</button>)}</div>)}
        {mode === 'choose' && picked !== null && <button className="btn" onClick={() => rate(picked === c.id ? 4 : 1)}>{t('common.next')}</button>}
        {mode === 'dictation' && dict !== null && <button className="btn" onClick={() => rate(dictQuality[dict])}>{t('common.next')}</button>}
      </>)}
    </div>
  );
}
