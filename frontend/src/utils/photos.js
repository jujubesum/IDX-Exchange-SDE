// L_Photos comes from MLS data, so it can't be trusted: some rows are null, empty or
// malformed JSON, and some start with a PDF document instead of a photo. These helpers
// always return a usable array so a bad row can never crash a card or the gallery.

function isPhotoUrl(url) {
  // An <img> can't render a PDF, so a listing whose first entry is a DOCUMENT-Pdf link
  // would show a broken image. The media server's photo URLs contain "/PHOTO-" and have
  // no file extension, so check for that first. The extension test covers other sources.
  return (
    typeof url === 'string' &&
    (/\/PHOTO-/i.test(url) || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url))
  );
}

export function getPhotos(photos) {
  try {
    // The API sends L_Photos as a JSON string, but an already-parsed array is accepted
    // too, which keeps tests and callers simple.
    const parsed = typeof photos === 'string' ? JSON.parse(photos) : photos;
    return Array.isArray(parsed) ? parsed.filter(isPhotoUrl) : [];
  } catch {
    // Malformed JSON exists in the data. Treat it as "no photos" so the UI shows its
    // placeholder instead of throwing.
    return [];
  }
}
