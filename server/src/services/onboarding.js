export const A0_ANSWERS = ['none', 'few'];
export const TEST_ANSWERS = ['simple', 'test'];
// «Ничего не знаю» и «Несколько слов» сразу дают A0 без теста.
export function branchFor(answer) {
  if (A0_ANSWERS.includes(answer)) return { branch: 'a0', level: 'A0', assessment: 'a0_direct' };
  if (TEST_ANSWERS.includes(answer)) return { branch: 'test' };
  throw new RangeError('onboarding.bad_answer');
}
