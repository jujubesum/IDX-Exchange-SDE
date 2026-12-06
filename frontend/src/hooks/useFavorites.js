import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'favorites';

// Store only what a card renders. A full row has 100+ columns plus a long description
// and would fill up localStorage quickly.
const SNAPSHOT_FIELDS = [
  'L_ListingID',
  'L_Photos',
  'L_SystemPrice',
  'L_Address',
  'L_City',
  'L_State',
  'L_Zip',
  'L_Keyword2',
  'LM_Dec_3',
  'LM_Int2_3',
];

function toSnapshot(property) {
  return Object.fromEntries(SNAPSHOT_FIELDS.map((key) => [key, property[key] ?? null]));
}

// localStorage can be empty, blocked, hand-edited, or hold data from an older version
// of the app. This runs at startup, so a crash here would take down the whole app.
// Any problem falls back to an empty list.
function readStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((p) => p && p.L_ListingID) : [];
  } catch {
    return [];
  }
}

const FavoritesContext = createContext(null);

// One shared provider, so every heart, the nav count and the Favorites page read the
// same list. If each component kept its own useState copy, they would drift out of sync.
export function FavoritesProvider({ children }) {
  // Passing the function (not its result) runs readStored once, on the first render.
  const [favorites, setFavorites] = useState(readStored);

  // Saving after every change in one place beats remembering to save in each handler.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Storage full or disabled (private mode): the app still works for this session.
    }
  }, [favorites]);

  const isFavorite = (id) => favorites.some((p) => p.L_ListingID === id);

  function toggleFavorite(property) {
    // The functional form works from the latest list, so quick repeated clicks never
    // use a stale copy.
    setFavorites((prev) =>
      prev.some((p) => p.L_ListingID === property.L_ListingID)
        ? prev.filter((p) => p.L_ListingID !== property.L_ListingID)
        : [...prev, toSnapshot(property)]
    );
  }

  const value = { favorites, count: favorites.length, isFavorite, toggleFavorite };
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    // Failing loudly while developing beats quietly returning undefined.
    throw new Error('useFavorites must be used inside <FavoritesProvider>');
  }
  return context;
}