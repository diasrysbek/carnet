import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Info, Volume2, X } from 'lucide-react';
import { api, errText } from '../../lib/api.js';
import { speak } from '../../lib/speech.js';
import MascotSay from '../../components/MascotSay.jsx';
import { pick } from '../../lib/mascot.js';
import { useAuth } from '../../app/auth.jsx';

function Fr({ text, big }) {
  const { t } = useTranslation();
  return (
    <p className={`fr${big ? ' big' : ''}`}>
      {text.split('___').map((p, i, a) => <span key={i}>{p}{i < a.length - 1 && <span className="blank" />}</span>)}
      <button className="icon-btn" onClick={() => speak(text)} aria-label={t('common.listen')}><Volume2 size={20} aria-hidden="true" /></button>
    </p>
  );
}

function Build({ ex, setAns, locked }) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState([]);
  const update = (p) => { setPicked(p); setAns(p.length ? p.map((i) => ex.tokens[i]).join(' ') : null); };
  return (
    <div>
      <div className="build-line" aria-live="polite">
        {picked.length ? picked.map((i, k) => <button key={k} className="chip on" disabled={locked} onClick={() => update(picked.filter((_, j) => j !== k))}>{ex.tokens[i]}</button>) : <span className="muted">{t('lesson.buildEmpty')}</span>}
      </div>
      <div className="chips">
        {ex.tokens.map((tok, i) => <button key={i} className="chip" disabled={locked || picked.includes(i)} onClick={() => update([...picked, i])}>{tok}</button>)}
      </div>
      <button className="btn ghost small" disabled={locked || !picked.length} onClick={() => update([])}>{t('common.reset')}</button>
    </div>
  );
}

export default function Lesson() {
  const { id } = useParams();
  const { t } = useTranslation();
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [lesson, setLesson] = useState(null);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState(null);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { api(`/lessons/${id}`).then(setLesson).catch((e) => setErr(errText(t, e))); }, [id, t]);
  if (err && !lesson) return <p role="alert" className="error">{err}</p>;
  if (!lesson) return <p className="muted">{t('common.loading')}</p>;

  const ex = lesson.exercises[i];
  const last = i >= lesson.exercises.length - 1;
  const run = async (fn) => { setErr(''); setBusy(true); try { await fn(); } catch (e) { setErr(errText(t, e)); } finally { setBusy(false); } };

  const check = () => run(async () => setRes(await api(`/lessons/${id}/check`, { method: 'POST', body: { exerciseId: ex.id, answer: ans } })));
  const finish = () => run(async () => {
    const r = await api(`/lessons/${id}/complete`, { method: 'POST' });
    await refresh(); // обновляет уровень и процент в меню
    nav(r.inPath ? '/dashboard' : '/vocab', { state: { stampedLessonId: r.inPath ? lesson.id : undefined } });
  });
  const next = () => { if (last) return finish(); setI(i + 1); setAns(null); setRes(null); };

  const isChoice = ex?.type === 'choice' || ex?.type === 'listen';
  const opts = isChoice ? (ex.options || []).map((label, v) => ({ v, label })) : ex?.type === 'fill' ? ex.choices.map((c) => ({ v: c, label: c })) : [];
  const locked = !!res;
  const hasPron = lesson.pron?.some(Boolean);

  return (
    <article>
      <h1>{lesson.title}</h1>
      <p className="muted">{t('lesson.meta', { level: lesson.level, count: lesson.minutes })}</p>
      {lesson.translationStatus === 'needs_review' && <p className="st-meta review"><Info size={14} aria-hidden="true" />{t('translation.needsReview')}</p>}
      {lesson.fallback && <p className="muted">{t('lesson.fallbackLang')}</p>}
      {lesson.intro && <p className="intro">{lesson.intro}</p>}

      <section className="text-block">
        {lesson.text.map((line, k) => (
          <div className="line" key={k}>
            <Fr text={line} />
            {lesson.pron?.[k] && <p className="pron">[{lesson.pron[k]}]</p>}
            {lesson.lines?.[k] && <p className="tr-line">{lesson.lines[k]}</p>}
          </div>
        ))}
        {hasPron && <p className="st-meta">{t('lesson.pronNote')}</p>}
      </section>

      {!ex && (<>
        <p className="muted">{t('lesson.notReady')}</p>
        <button className="btn" disabled={busy} onClick={finish}>{t('common.finish')}</button>
      </>)}

      {ex && (
        <section className="sheet" aria-live="polite">
          <h2 className="sheet-title">{i + 1}. {t(`lesson.type.${ex.type}`)}</h2>
          {ex.type === 'listen' && (
            <div>
              <button className="btn ghost listen" onClick={() => speak(ex.prompt_fr)}><Volume2 size={22} aria-hidden="true" />{t('lesson.listenPlay')}</button>
              {res && <Fr text={ex.prompt_fr} />}
            </div>
          )}
          {ex.type !== 'listen' && ex.prompt_fr && <Fr text={ex.prompt_fr} big />}
          {ex.prompt && <p className="big-t">{ex.prompt}</p>}
          {ex.type === 'build' ? <Build key={ex.id} ex={ex} setAns={setAns} locked={locked} /> : (
            <fieldset className="opts" disabled={locked}>
              {opts.map((o) => (
                <label key={String(o.v)} className={`opt${ans === o.v ? ' on' : ''}`}>
                  <input type="radio" name="opt" checked={ans === o.v} onChange={() => setAns(o.v)} />{o.label}
                </label>
              ))}
            </fieldset>
          )}
          {!res && <button className="btn" disabled={busy || ans === null || ans === ''} onClick={check}>{t('common.check')}</button>}
          {res && (
            <div className={`feedback ${res.correct ? 'ok' : 'bad'}`}>
              <MascotSay mood={res.correct ? (i % 2 ? 'cheer' : 'happy') : 'oops'} size={76}>{pick(t, res.correct ? 'mascot.praise' : 'mascot.encourage', i)}</MascotSay>
              <p className="fb-title">{res.correct ? <Check size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}{res.correct ? t('lesson.correct') : t('lesson.wrong')}</p>
              {!res.correct && <p>{t('lesson.rightAnswer', { answer: res.correctAnswer })}</p>}
              {res.explanation && <p>{res.explanation}</p>}
              <button className="btn" disabled={busy} onClick={next}>{last ? t('common.finish') : t('common.next')}</button>
            </div>
          )}
        </section>
      )}
      {err && <p role="alert" className="error">{err}</p>}
    </article>
  );
}
