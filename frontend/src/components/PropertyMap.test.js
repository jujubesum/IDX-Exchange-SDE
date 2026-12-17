import { render, screen } from '@testing-library/react';
import PropertyMap from './PropertyMap';

const ORIGINAL_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

beforeEach(() => {
  process.env.REACT_APP_GOOGLE_MAPS_API_KEY = 'TESTKEY';
});

afterEach(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
  else process.env.REACT_APP_GOOGLE_MAPS_API_KEY = ORIGINAL_KEY;
});

test('renders an iframe centered on the property coordinates', () => {
  render(
    <PropertyMap latitude="34.099106000000000" longitude="-118.418132000000000" address="1461 Laurel Way" />
  );

  expect(screen.getByTitle('Map of 1461 Laurel Way')).toHaveAttribute(
    'src',
    expect.stringContaining('q=34.099106,-118.418132')
  );
});

test('Get Directions opens Google Maps in a new tab', () => {
  render(<PropertyMap latitude="34.099106" longitude="-118.418132" address="1461 Laurel Way" />);

  const link = screen.getByRole('link', { name: 'Get Directions' });
  expect(link).toHaveAttribute('href', expect.stringContaining('destination=34.099106,-118.418132'));
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
});

test.each([
  ['empty latitude', '', '-118.4'],
  ['null longitude', '34.1', null],
  ['non-numeric latitude', 'abc', '-118.4'],
  ['both missing', undefined, undefined],
])('renders nothing for %s', (name, latitude, longitude) => {
  const { container } = render(<PropertyMap latitude={latitude} longitude={longitude} />);
  expect(container).toBeEmptyDOMElement();
});

test('shows a message instead of the map when the API key is missing', () => {
  delete process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

  render(<PropertyMap latitude="34.1" longitude="-118.4" address="1461 Laurel Way" />);

  expect(screen.getByText(/Map unavailable/)).toBeInTheDocument();
  expect(screen.queryByTitle('Map of 1461 Laurel Way')).not.toBeInTheDocument();
});