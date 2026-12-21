interface CountWords {
  one: string;
  two: string;
  /** 3 to 10: «دقائق» */
  few: string;
  /** 11 and above: «دقيقة» */
  many: string;
}

/** Arabic number agreement: 1 «دقيقة واحدة», 2 «دقيقتان», 3–10 «3 دقائق», 11+ «11 دقيقة». */
export function arabicCount(count: number, words: CountWords): string {
  if (count === 1) return words.one;
  if (count === 2) return words.two;
  const lastTwoDigits = count % 100;
  return lastTwoDigits >= 3 && lastTwoDigits <= 10 ? `${count} ${words.few}` : `${count} ${words.many}`;
}

export const minutesText = (count: number) =>
  arabicCount(count, { one: 'دقيقة واحدة', two: 'دقيقتان', few: 'دقائق', many: 'دقيقة' });

export const secondsText = (count: number) =>
  arabicCount(count, { one: 'ثانية واحدة', two: 'ثانيتان', few: 'ثوانٍ', many: 'ثانية' });

export const attemptsText = (count: number) =>
  arabicCount(count, { one: 'محاولة واحدة', two: 'محاولتان', few: 'محاولات', many: 'محاولة' });
