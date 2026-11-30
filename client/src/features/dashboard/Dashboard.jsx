import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, errText } from '../../lib/api.js';
import Metro from '../../components/Metro.jsx';
import MascotSay from '../../components/MascotSay.jsx';
import { pick } from '../../lib/mascot.js';

export default function Dashboard() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const [d, setD] = useState(null);
  const [today, setToday] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    api('/paths/current').then(setD).catch((e) => setErr(errText(t, e)));
    api('/today').then(setToday).catch(() => {});
  }, [t]);
  if (err) return <p role="alert" className="error">{err}</p>;
  if (!d) return <p className="muted">{t('common.loading')}</p>;
  return (
    <div className="dash">
      <section>
        <h1>{t('dashboard.title', { level: d.targetLevel })}</h1>
        <p className="muted">{t('dashboard.remaining', { minutes: d.minutesLeft })}</p>
        <MascotSay mood={state?.stampedLessonId ? 'cheer' : 'happy'} size={96}>{state?.stampedLessonId ? pick(t, 'mascot.done', new Date().getDate()) : today && today.xp >= today.goal ? t('mascot.goalDone') : pick(t, 'mascot.greet', new Date().getDate())}</MascotSay>
        <Metro items={d.items} percent={d.percent} currentId={d.currentLessonId} stampedId={state?.stampedLessonId} />
      </section>
      <aside className="today">
        {today && (<>
          <h2>{t('dashboard.goalTitle')}</h2>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={today.goal} aria-valuenow={Math.min(today.xp, today.goal)}><span style={{ width: `${Math.min(100, (today.xp / today.goal) * 100)}%` }} /></div>
          <p>{t('dashboard.goalXp', { xp: today.xp, goal: today.goal })}</p>
          <p className="st-meta">{t('dashboard.goalHint')}</p>
        </>)}
        <h2>{t('dashboard.today')}</h2>
        {d.today.length ? (
          <ul className="lines">
            {d.today.map((i) => (
              <li key={i.lessonId}><Link to={`/lesson/${i.lessonId}`}>{i.title}</Link><span className="muted">{t('dashboard.minutes', { count: i.minutes })}</span></li>
            ))}
          </ul>
        ) : <p>{t('dashboard.todayEmpty')}</p>}
        {d.cardsDue > 0 && <p><Link to="/vocab">{t('dashboard.cardsDue', { count: d.cardsDue })}</Link></p>}
      </aside>
    </div>
  );
}
