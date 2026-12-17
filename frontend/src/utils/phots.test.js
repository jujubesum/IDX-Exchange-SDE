import { getPhotos } from './photos';

test('skips non-image entries such as PDF documents', () => {
  const photos = JSON.stringify([
    'https://example.com/DOCUMENT-Pdf/1/file',
    'https://example.com/PHOTO-Jpeg/1/abc',
    'https://example.com/pic.png?size=large',
  ]);

  expect(getPhotos(photos)).toEqual([
    'https://example.com/PHOTO-Jpeg/1/abc',
    'https://example.com/pic.png?size=large',
  ]);
});

test('returns an empty array for null, empty, malformed or non-array input', () => {
  expect(getPhotos(null)).toEqual([]);
  expect(getPhotos('')).toEqual([]);
  expect(getPhotos('not json')).toEqual([]);
  expect(getPhotos('{"a":1}')).toEqual([]);
});

test('accepts an already-parsed array and ignores non-string entries', () => {
  expect(getPhotos(['https://example.com/PHOTO-Jpeg/1', 42, null])).toEqual([
    'https://example.com/PHOTO-Jpeg/1',
  ]);
});