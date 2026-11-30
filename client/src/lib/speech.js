// Озвучка браузером (speechSynthesis, fr-FR). Это не полноценная аудиобаза: голос зависит от устройства.
export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  const clean = text.replace(/^[—-]\s*/, '').replace(/___/g, '');
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'fr-FR';
  const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith('fr'));
  if (v) u.voice = v;
  u.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}
