import { useTranslation } from 'react-i18next';
import { Volume2 } from 'lucide-react';
import { speak } from '../../lib/speech.js';

export default function Grammar() {
  const { t } = useTranslation();
  const topics = t('grammar.topics', { returnObjects: true });
  return (
    <div className="narrow wide">
      <h1>{t('grammar.title')}</h1>
      <p>{t('grammar.intro')}</p>
      {Array.isArray(topics) && topics.map((x) => (
        <section key={x.title} className="sheet">
          <h2>{x.title}</h2>
          <p>{x.text}</p>
          <ul className="examples">
            {x.examples.map((e) => (
              <li key={e.fr}>
                <p className="fr">{e.fr}<button className="icon-btn" onClick={() => speak(e.fr)} aria-label={t('common.listen')}><Volume2 size={18} aria-hidden="true" /></button></p>
                <p className="tr-line">{e.tr}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
