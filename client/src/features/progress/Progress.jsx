import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Lock } from 'lucide-react';
import { api, errText } from '../../lib/api.js';
import MascotSay from '../../components/MascotSay.jsx';
import { fmtWeekday } from '../../lib/format.js';

export default function Progress() {
  const { t, i18n } = useTranslation();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/progress').then(setD).catch((e) => setErr(errText(t, e))); }, [t]);
  if (err) return <p role="alert" className="error">{err}</p>;
  if (!d) return <p className="muted">{t('common.loading')}</p>;
  const rows = [
    t('progress.lessons', { count: d.lessonsDone }),
    t('progress.avg', { value: d.avgScore }),
    t('progress.minutes', { count: d.minutes }),
    t('progress.cards', { learned: d.cards.learned, total: d.cards.total }),
  ];

  return (
    <div className="narrow wide">
      <h1>{t('progress.title')}</h1>
      <MascotSay mood={d.percent >= 100 ? 'cheer' : d.percent > 0 ? 'happy' : 'think'} size={88}>{t(d.percent >= 100 ? 'mascot.progress.done' : d.percent > 0 ? 'mascot.progress.go' : 'mascot.progress.start')}</MascotSay>
      {d.percent != null && <p className="big-t">{t('progress.toGoal', { level: d.targetLevel, value: d.percent })}</p>}
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={d.percent ?? 0}><span style={{ width: `${d.percent ?? 0}%` }} /></div>

      <ol className="ladder">
        {d.levels.map((l) => {
          const full = l.total > 0 && l.done === l.total;
          return (
            <li key={l.level} className={full ? 'full' : ''}>
              <span className="mark small-mark" aria-hidden="true">{full ? <Check size={18} /> : l.level}</span>
              <span className="lvl">{l.level}</span>
              <span className="muted">{t('progress.levelDone', { done: l.done, total: l.total })}</span>
            </li>
          );
        })}
      </ol>

      <h2>{t('progress.statsTitle')}</h2>
      <ul className="lines">{rows.map((r) => <li key={r}>{r}</li>)}</ul>

      <h2>{t('progress.badgesTitle')}</h2>
      <ul className="badges">
        {d.badges.map((b) => (
          <li key={b.id} className={b.earned ? 'earned' : ''}>
            <span className="mark small-mark" aria-hidden="true">{b.earned ? <Check size={18} /> : <Lock size={16} />}</span>
            <span><b>{t(`badges.${b.id}.title`)}</b><br /><span className="muted">{t(`badges.${b.id}.desc`)}</span></span>
          </li>
        ))}
      </ul>

      <h2>{t('progress.activity')}</h2>
      <ol className="days">
        {d.days.map((x) => (
          <li key={x.date} className={x.n > 0 ? 'on' : ''}>
            <span className="muted">{fmtWeekday(x.date, i18n.language)}</span>
            <b>{Number(x.date.slice(8))}</b>
            {x.n > 0 && <Check size={16} aria-label={String(x.n)} />}
          </li>
        ))}
      </ol>
      <p className="st-meta">{t('progress.activityHint')}</p>

      <h2>{t('progress.weak')}</h2>
      {d.weak.length === 0 ? <p>{t('progress.weakEmpty')}</p> : (
        <ul className="lines">
          {d.weak.map((w) => <li key={w.id}><Link to={`/lesson/${w.id}`}>{w.title}</Link><span className="muted">{w.score}%</span></li>)}
        </ul>
      )}
    </div>
  );
}
