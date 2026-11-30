import { useTranslation } from 'react-i18next';

// Французские буквы одним нажатием: удобно, когда на клавиатуре нет акцентов.
const KEYS = ['é', 'è', 'ê', 'ë', 'à', 'â', 'ç', 'î', 'ï', 'ô', 'œ', 'ù', 'û', 'ü', 'ÿ', '’'];
export default function AccentBar({ onInsert, disabled }) {
  const { t } = useTranslation();
  return (
    <div className="accents" role="group" aria-label={t('vocab.accents')}>
      {KEYS.map((k) => (
        <button type="button" key={k} className="accent-key" disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => onInsert(k)}>{k}</button>
      ))}
    </div>
  );
}
