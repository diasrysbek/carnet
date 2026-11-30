// Темы для генератора уроков: npm run content:generate (все) или npm run content:generate A2
const t = (code, level, module, position, topic, tags) => ({ code: `g-${code}`, level, module, position, topic, tags: [...tags, 'speaking'] });
export const topics = [
  t('a1-clothes-colors', 'A1', 'M6', 10, 'colors and clothes', ['shopping']),
  t('a1-daily-routine', 'A1', 'M6', 11, 'daily routine', ['time']),
  t('a1-weather', 'A1', 'M6', 12, 'talking about the weather', ['travel']),
  t('a1-hobbies', 'A1', 'M6', 13, 'hobbies and free time', ['family']),
  t('a1-transport', 'A1', 'M6', 14, 'buying a ticket for the metro or train', ['travel', 'city']),
  t('a1-market', 'A1', 'M6', 15, 'buying fruit and vegetables at a market', ['food', 'shopping']),
  t('a1-phone-number', 'A1', 'M6', 16, 'giving a phone number and email', ['numbers', 'introductions']),
  t('a2-hotel', 'A2', 'M7', 10, 'checking in at a hotel', ['travel']),
  t('a2-doctor', 'A2', 'M7', 11, 'at the doctor, describing symptoms', ['admin']),
  t('a2-job-interview', 'A2', 'M7', 12, 'a simple job interview', ['work']),
  t('a2-weekend-plans', 'A2', 'M7', 13, 'making plans for the weekend with futur proche', ['stories']),
  t('a2-renting-flat', 'A2', 'M7', 14, 'renting a flat', ['move', 'admin']),
  t('a2-phone-call', 'A2', 'M7', 15, 'a phone call to book an appointment', ['work', 'admin']),
  t('a2-complaint', 'A2', 'M7', 16, 'making a polite complaint in a shop', ['shopping']),
  t('b1-news', 'B1', 'M8', 10, 'discussing a news story', ['opinions']),
  t('b1-work-meeting', 'B1', 'M8', 11, 'taking part in a work meeting', ['work']),
  t('b1-hypotheses', 'B1', 'M8', 12, 'talking about hypothetical situations with si + conditionnel', ['opinions']),
  t('b1-experiences', 'B1', 'M8', 13, 'describing past experiences and feelings', ['stories']),
  t('b1-service', 'B1', 'M8', 14, 'solving a problem with customer service', ['admin']),
  t('b1-dreams', 'B1', 'M8', 15, 'talking about future dreams and projects', ['opinions']),
];
