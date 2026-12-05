import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import PropertyCard from './PropertyCard';
import { FavoritesProvider } from '../hooks/useFavorites';

const PROPERTY = {
  L_ListingID: '1118422731',
  L_Photos: '["https://example.com/PHOTO-Jpeg/1.jpg"]',
  L_SystemPrice: 3950000,
  L_Address: '1461 Laurel Way',
  L_City: 'Beverly Hills',
  L_State: 'CA',
  L_Zip: '90210',
  L_Keyword2: 4,
  LM_Dec_3: '5.0',
  LM_Int2_3: 3677,
};

function renderCard(property = PROPERTY) {
  return render(
    <FavoritesProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<PropertyCard property={property} />} />
          <Route path="/property/:id" element={<p>Detail page</p>} />
        </Routes>
      </MemoryRouter>
    </FavoritesProvider>
  );
}

beforeEach(() => {
  localStorage.clear();
});

test('renders the property data', () => {
  renderCard();

  expect(screen.getByText('$3,950,000')).toBeInTheDocument();
  expect(screen.getByText('1461 Laurel Way')).toBeInTheDocument();
  expect(screen.getByText('Beverly Hills, CA 90210')).toBeInTheDocument();
  expect(screen.getByText('Beds: 4')).toBeInTheDocument();
  expect(screen.getByText('Baths: 5')).toBeInTheDocument(); // "5.0" is shown as 5
  expect(screen.getByText('Square feet: 3677')).toBeInTheDocument();
});

test('shows fallbacks instead of "null" for missing data', () => {
  renderCard({
    ...PROPERTY,
    L_SystemPrice: null,
    L_Keyword2: null,
    LM_Dec_3: null,
    LM_Int2_3: null,
    L_Photos: null,
  });

  expect(screen.getByText('Price unavailable')).toBeInTheDocument();
  expect(screen.getByText('Beds: N/A')).toBeInTheDocument();
  expect(screen.getByText('Baths: N/A')).toBeInTheDocument();
  expect(screen.getByText('Square feet: N/A')).toBeInTheDocument();
  expect(screen.getByText('No photo available')).toBeInTheDocument();
});

test('clicking the card navigates to the detail page', async () => {
  renderCard();

  expect(screen.getByRole('link')).toHaveAttribute('href', '/property/1118422731');
  await userEvent.click(screen.getByRole('link'));

  expect(screen.getByText('Detail page')).toBeInTheDocument();
});

test('clicking the heart favorites the property without navigating', async () => {
  renderCard();

  await userEvent.click(screen.getByRole('button', { name: 'Add to favorites' }));

  expect(screen.getByRole('button', { name: 'Remove from favorites' })).toBeInTheDocument();
  expect(screen.queryByText('Detail page')).not.toBeInTheDocument();
});