import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, Info } from 'lucide-react';
import { fmtDate } from '../lib/format.js';

// Маршрут как линия метро: станция = урок. Пройденная станция получает штамп.
export default function Metro({ items, percent, currentId, stampedId }) {
  const { t, i18n } = useTranslation();
  return (
    <ol className="metro">
      {items.map((it, i) => {
        const done = it.status === 'done';
        const cur = it.lessonId === currentId;
        const stamped = it.lessonId === stampedId;
        return (
          <li key={it.lessonId} className={`station${done ? ' done' : ''}${cur ? ' current' : ''}`}>
            {i < items.length - 1 && <span className={`seg${done ? ' filled' : ''}${stamped ? ' draw' : ''}`} aria-hidden="true" />}
            {cur && <span className="pct">{t('dashboard.percent', { value: percent })}</span>}
            <span className={`mark${stamped ? ' stamp-in' : ''}`} aria-hidden="true">
              {done ? <Check size={20} /> : <b>{i + 1}</b>}
            </span>
            <div className="st-body">
              <p className="st-title">{i + 1}. {cur ? it.title : <Link to={`/lesson/${it.lessonId}`}>{it.title}</Link>}</p>
              <p className="st-meta">
                {[it.moduleTitle, t('dashboard.minutes', { count: it.minutes }), t(`dashboard.tier.${it.tier}`)].filter(Boolean).join(', ')}
              </p>
              {done && it.completedAt && <p className="st-meta">{t('dashboard.passedOn', { date: fmtDate(it.completedAt, i18n.language) })}</p>}
              {it.status === 'retry' && <p className="st-meta">{t('dashboard.retry')}</p>}
              {it.translationStatus === 'needs_review' && (
                <p className="st-meta review"><Info size={14} aria-hidden="true" />{t('translation.needsReview')}</p>
              )}
              {cur && <Link className="btn" to={`/lesson/${it.lessonId}`}>{t('common.start')}</Link>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
