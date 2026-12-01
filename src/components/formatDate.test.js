import { dateVariants, fitDate, formatDate, textWidth, DATE_BOX } from './formatDate';

test('offers long, short and numeric versions of an ISO date', () => {
  expect(dateVariants('2026-09-30')).toEqual(['September 30, 2026', 'Sep 30, 2026', '9/30/2026']);
  expect(dateVariants(' 3/15/2026 ')).toEqual(['3/15/2026']);
});

test('keeps the full month when it fits the SMAC date box', () => {
  expect(formatDate('2026-03-14')).toBe('March 14, 2026');
  expect(formatDate('2026-05-01')).toBe('May 1, 2026');
});

test('abbreviates long months so they fit', () => {
  expect(formatDate('2026-09-30')).toBe('Sep 30, 2026');
  expect(formatDate('2026-11-30')).toBe('Nov 30, 2026');
});

test('falls back to numbers in a narrow box', () => {
  expect(fitDate('2026-09-30', { maxWidth: 100, fontSize: 18 })).toEqual({ text: '9/30/2026', fontSize: 18 });
});

test('shrinks text that cannot fit any other way', () => {
  const { text, fontSize } = fitDate('Spring Grading Day, March 2026');
  expect(text).toBe('Spring Grading Day, March 2026');
  expect(fontSize).toBeLessThan(DATE_BOX.fontSize);
  expect(textWidth(text, fontSize)).toBeLessThanOrEqual(DATE_BOX.maxWidth);
});

test('every day of the year fits the box at full size', () => {
  for (let m = 1; m <= 12; m += 1) {
    for (let d = 1; d <= 31; d += 1) {
      const iso = `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const { text, fontSize } = fitDate(iso);
      expect(fontSize).toBe(DATE_BOX.fontSize);
      expect(textWidth(text, fontSize)).toBeLessThanOrEqual(DATE_BOX.maxWidth);
    }
  }
});
