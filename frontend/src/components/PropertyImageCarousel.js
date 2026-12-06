import { useState, useMemo } from 'react';
import { getPhotos } from '../utils/photos';
import './PropertyDetail.css';

// For listing cards. Takes the raw L_Photos value.
export default function PropertyImageCarousel({ photos, alt = 'Property photo' }) {
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState([]);

  // Parsed once per value instead of on every render (a click on an arrow re-renders).
  const all = useMemo(() => getPhotos(photos), [photos]);
  // Photo URLs expire, so a dead one is dropped and the carousel moves on to the next.
  const list = all.filter((url) => !broken.includes(url));
  const count = list.length;

  if (count === 0) {
    return <div className="photo-placeholder">No photo available</div>;
  }

  // Dropping a broken photo can shrink the list below the saved index.
  const current = Math.min(index, count - 1);

  function step(e, delta) {
    // The whole card is a link. stopPropagation alone would not be enough, because the
    // browser would still follow the link, so preventDefault is needed too.
    e.preventDefault();
    e.stopPropagation();
    // Adding count before % keeps the result positive when stepping back from photo 1.
    setIndex((current + delta + count) % count);
  }

  return (
    <div className="carousel">
      <img
        src={list[current]}
        alt={alt}
        onError={() => setBroken((b) => [...b, list[current]])}
      />
      {count > 1 && (
        <>
          <button
            type="button"
            className="carousel-arrow carousel-prev"
            aria-label="Previous photo"
            onClick={(e) => step(e, -1)}
          >
            ‹
          </button>
          <button
            type="button"
            className="carousel-arrow carousel-next"
            aria-label="Next photo"
            onClick={(e) => step(e, 1)}
          >
            ›
          </button>
          <span className="carousel-counter">
            {current + 1} / {count}
          </span>
        </>
      )}
    </div>
  );
}