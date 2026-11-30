import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import { api, errText } from '../../lib/api.js';
import { SUPPORTED } from '../../i18n/index.js';
import { LANG_NAMES } from '../auth/AuthPage.jsx';
import { useAuth } from '../../app/auth.jsx';
import MascotSay from '../../components/MascotSay.jsx';

const GOALS = ['travel', 'work', 'study', 'move', 'family', 'media', 'fluent', 'interest', 'other'];
const KNOW = ['none', 'few', 'simple', 'test'];
const STEPS = ['language', 'knowledge', 'goal', 'route'];
const MOOD = { language: 'happy', knowledge: 'think', test: 'think', result: 'cheer', goal: 'happy' };
const stepIndex = { language: 0, knowledge: 1, test: 1, result: 1, goal: 2 };

function Radios({ name, options, value, onChange }) {
  return (
    <fieldset className="opts">
      {options.map((o) => (
        <label key={o.value} className={`opt${value === o.value ? ' on' : ''}`}>
          <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />{o.label}
        </label>
      ))}
    </fieldset>
  );
}

export default function Onboarding() {
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const { refresh } = useAuth();
  const [step, setStep] = useState('language');
  const [know, setKnow] = useState('none');
  const [goal, setGoal] = useState('travel');
  const [other, setOther] = useState('');
  const [test, setTest] = useState(null);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setErr(''); setBusy(true);
    try { await fn(); } catch (e) { setErr(errText(t, e)); } finally { setBusy(false); }
  };
  const changeLang = (l) => run(async () => { await api('/me', { method: 'PATCH', body: { language: l } }); i18n.changeLanguage(l); });

  const submitKnowledge = () => run(async () => {
    const { branch } = await api('/onboarding/knowledge', { method: 'POST', body: { answer: know } });
    if (branch === 'a0') return setStep('goal'); // ветка A0: теста нет
    setTest(await api('/placement/start', { method: 'POST' }));
    setStep('test');
  });
  const answer = (value) => run(async () => {
    const r = await api('/placement/answer', { method: 'POST', body: { token: test.token, answer: value } });
    if (r.done) { setResult(r); setStep('result'); } else setTest(r);
  });
  const saveLevel = (level, branch) => run(async () => {
    await api('/onboarding/level', { method: 'POST', body: { level, branch } });
    setStep('goal');
  });
  const build = () => run(async () => {
    await api('/goals', { method: 'POST', body: { type: goal, customText: other } });
    await api('/paths/generate', { method: 'POST' });
    await refresh();
    nav('/dashboard', { replace: true });
  });

  const cur = stepIndex[step];
  return (
    <div className="narrow">
      <ol className="steps" aria-label="steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i < cur ? 'past' : i === cur ? 'now' : ''} aria-current={i === cur ? 'step' : undefined}>
            <span className="dot">{i < cur ? <Check size={14} aria-hidden="true" /> : i + 1}</span>{t(`onboarding.steps.${s}`)}
          </li>
        ))}
      </ol>

      <MascotSay key={step} mood={MOOD[step]}>{t(`mascot.onboard.${step}`)}</MascotSay>

      {step === 'language' && (<>
        <h1>{t('onboarding.languageTitle')}</h1>
        <Radios name="lang" value={i18n.language} onChange={changeLang} options={SUPPORTED.map((l) => ({ value: l, label: LANG_NAMES[l] }))} />
        <button className="btn" onClick={() => setStep('knowledge')}>{t('common.next')}</button>
      </>)}

      {step === 'knowledge' && (<>
        <h1>{t('onboarding.knowledgeTitle')}</h1>
        <Radios name="know" value={know} onChange={setKnow} options={KNOW.map((k) => ({ value: k, label: t(`onboarding.knowledge.${k}`) }))} />
        <button className="btn" disabled={busy} onClick={submitKnowledge}>{t('common.next')}</button>
      </>)}

      {step === 'test' && test && (<>
        <p className="muted">{t('onboarding.testProgress', { n: test.n, total: test.total })}</p>
        <div className="sheet">
          <p className="fr big">{test.question.prompt_fr.split('___').map((p, i, a) => <span key={i}>{p}{i < a.length - 1 && <span className="blank" />}</span>)}</p>
          <div className="opts">
            {test.question.options.map((o) => <button key={o} className="opt btn-opt" disabled={busy} onClick={() => answer(o)}>{o}</button>)}
          </div>
        </div>
      </>)}

      {step === 'result' && result && (<>
        <h1>{t('onboarding.testResult', { level: result.level })}</h1>
        {result.suggestA0 ? (<>
          <p>{t('onboarding.suggestA0')}</p>
          <div className="row-btns">
            <button className="btn" disabled={busy} onClick={() => saveLevel('A0', 'a0_suggested')}>{t('onboarding.startA0')}</button>
            <button className="btn ghost" disabled={busy} onClick={() => saveLevel(result.level, 'test')}>{t('onboarding.keepLevel', { level: result.level })}</button>
          </div>
        </>) : <button className="btn" disabled={busy} onClick={() => saveLevel(result.level, 'test')}>{t('common.next')}</button>}
      </>)}

      {step === 'goal' && (<>
        <h1>{t('onboarding.goalTitle')}</h1>
        <Radios name="goal" value={goal} onChange={setGoal} options={GOALS.map((g) => ({ value: g, label: t(`onboarding.goal.${g}`) }))} />
        {goal === 'other' && <textarea className="input" rows={3} maxLength={300} placeholder={t('onboarding.goalOtherPlaceholder')} value={other} onChange={(e) => setOther(e.target.value)} />}
        <button className="btn" disabled={busy} onClick={build}>{busy ? t('onboarding.building') : t('onboarding.build')}</button>
      </>)}
      {err && <p role="alert" className="error">{err}</p>}
    </div>
  );
}
