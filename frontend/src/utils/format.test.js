import { formatPrice, humanize, formatTime, formatDate } from './format';

describe('formatPrice', () => {
  test('formats a number or numeric string as dollars', () => {
    expect(formatPrice(3950000)).toBe('$3,950,000');
    expect(formatPrice('647000')).toBe('$647,000');
  });

  test('returns a fallback for missing or invalid prices', () => {
    expect(formatPrice(null)).toBe('Price unavailable');
    expect(formatPrice('')).toBe('Price unavailable');
    expect(formatPrice('abc')).toBe('Price unavailable');
  });
});

describe('humanize', () => {
  test('adds spaces between words', () => {
    expect(humanize('SingleFamilyResidence')).toBe('Single Family Residence');
    expect(humanize('CityLights,Coastline')).toBe('City Lights, Coastline');
  });

  test('returns an empty string for null or empty values', () => {
    expect(humanize(null)).toBe('');
    expect(humanize('')).toBe('');
  });
});

describe('formatTime', () => {
  test('converts 24-hour times to 12-hour times', () => {
    expect(formatTime('13:00:00')).toBe('1:00 PM');
    expect(formatTime('00:30:00')).toBe('12:30 AM');
    expect(formatTime('12:00:00')).toBe('12:00 PM');
  });

  test('handles missing and unrecognized values', () => {
    expect(formatTime(null)).toBe('');
    expect(formatTime('noon')).toBe('noon');
  });
});

describe('formatDate', () => {
  test('uses the date part only, so the day never shifts with the timezone', () => {
    expect(formatDate('2026-03-01T08:00:00.000Z')).toContain('Mar 1, 2026');
  });

  test('handles missing and unrecognized values', () => {
    expect(formatDate(null)).toBe('');
    expect(formatDate('garbage')).toBe('garbage');
  });
});