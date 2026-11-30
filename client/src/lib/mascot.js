// Берёт реплику из массива в локализации; seed делает выбор стабильным, но разнообразным.
export function pick(t, key, seed = 0) {
  const a = t(key, { returnObjects: true });
  return Array.isArray(a) && a.length ? a[Math.abs(seed) % a.length] : '';
}
