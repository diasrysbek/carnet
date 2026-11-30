import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Send, Volume2 } from 'lucide-react';
import { api, errText } from '../../lib/api.js';
import { speak } from '../../lib/speech.js';
import MascotSay from '../../components/MascotSay.jsx';

const SCENARIOS = ['cafe', 'introduce', 'directions', 'shopping', 'restaurant', 'hotel', 'doctor', 'phone', 'interview', 'free'];

export default function Practice() {
  const { t } = useTranslation();
  const [scenario, setScenario] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [shown, setShown] = useState({});
  const [hints, setHints] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, busy]);

  async function turn(history, sc) {
    setBusy(true); setErr('');
    try {
      const r = await api('/chat', { method: 'POST', body: { scenario: sc, messages: history.map((m) => ({ role: m.role, content: m.role === 'user' ? m.text : m.reply_fr })) } });
      setMsgs((h) => {
        const copy = [...h];
        const last = copy.length - 1;
        if (r.correction && last >= 0 && copy[last].role === 'user') copy[last] = { ...copy[last], correction: r.correction };
        copy.push({ role: 'assistant', reply_fr: r.reply_fr, reply_tr: r.reply_tr });
        return copy;
      });
      setHints(r.hints || []);
      speak(r.reply_fr);
    } catch (e) { setErr(errText(t, e)); } finally { setBusy(false); }
  }
  const choose = (id) => { setScenario(id); setMsgs([]); setShown({}); setHints([]); turn([], id); };
  const reset = () => { setScenario(null); setMsgs([]); setHints([]); setErr(''); };
  function send(text) {
    const v = text.trim();
    if (!v || busy) return;
    const history = [...msgs, { role: 'user', text: v }];
    setMsgs(history); setInput(''); setHints([]);
    turn(history, scenario);
  }

  if (!scenario) {
    return (
      <div className="narrow">
        <h1>{t('practice.title')}</h1>
        <MascotSay mood="wow" size={96}>{t('mascot.practice')}</MascotSay>
        <p>{t('practice.intro')}</p>
        <ul className="lines scenarios">
          {SCENARIOS.map((s, i) => (
            <li key={s}><button className="link-btn" onClick={() => choose(s)}>{i + 1}. {t(`practice.scenario.${s}`)}</button></li>
          ))}
        </ul>
        <p className="muted">{t('practice.disclaimer')}</p>
      </div>
    );
  }

  return (
    <div className="narrow chat">
      <div className="chat-head">
        <h1>{t(`practice.scenario.${scenario}`)}</h1>
        <button className="btn ghost small" onClick={reset}>{t('practice.otherTopic')}</button>
      </div>
      <div className="chat-log" aria-live="polite">
        {msgs.map((m, i) => m.role === 'assistant' ? (
          <div key={i} className="msg bot">
            <p className="fr">{m.reply_fr}<button className="icon-btn" onClick={() => speak(m.reply_fr)} aria-label={t('common.listen')}><Volume2 size={20} aria-hidden="true" /></button></p>
            {m.reply_tr && (shown[i]
              ? <p className="tr-line">{m.reply_tr} <button className="link-btn small" onClick={() => setShown({ ...shown, [i]: false })}>{t('practice.hideTranslation')}</button></p>
              : <button className="link-btn small" onClick={() => setShown({ ...shown, [i]: true })}>{t('practice.showTranslation')}</button>)}
          </div>
        ) : (
          <div key={i} className="msg me">
            <p className="fr">{m.text}</p>
            {m.correction && (
              <div className="correction">
                <p><b>{t('practice.better', { text: m.correction.better })}</b></p>
                {m.correction.why && <p>{m.correction.why}</p>}
              </div>
            )}
          </div>
        ))}
        {busy && <MascotSay mood="think" size={64}>{t('practice.thinking')}</MascotSay>}
        <div ref={end} />
      </div>
      {err && <p role="alert" className="error">{err}</p>}
      {hints.length > 0 && !busy && (
        <div className="hints">
          <p className="muted">{t('practice.hints')}</p>
          <div className="chips">{hints.map((h) => <button key={h} className="chip" onClick={() => setInput(h)}>{h}</button>)}</div>
        </div>
      )}
      <form className="chat-form" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input className="input" value={input} maxLength={300} lang="fr" autoComplete="off" placeholder={t('practice.placeholder')} onChange={(e) => setInput(e.target.value)} aria-label={t('practice.placeholder')} />
        <button className="btn" disabled={busy || !input.trim()}><Send size={18} aria-hidden="true" />{t('practice.send')}</button>
      </form>
      <p className="st-meta">{t('practice.disclaimer')}</p>
    </div>
  );
}
