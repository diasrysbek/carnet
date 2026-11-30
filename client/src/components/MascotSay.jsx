import Capybara from './Capybara.jsx';

// Капи выпрыгивает и говорит. Вся речь приходит из локализации (mascot.*).
export default function MascotSay({ mood = 'happy', size = 84, children, className = '' }) {
  return (
    <div className={`say ${className}`} role="status">
      <Capybara mood={mood} size={size} className="capy-pop capy-bob" />
      <div className="bubble">{children}</div>
    </div>
  );
}
