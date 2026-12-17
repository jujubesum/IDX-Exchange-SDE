import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PropertyImageCarousel from './PropertyImageCarousel';

const URLS = [
  'https://example.com/PHOTO-Jpeg/1',
  'https://example.com/PHOTO-Jpeg/2',
  'https://example.com/PHOTO-Jpeg/3',
];
const PHOTOS = JSON.stringify(URLS);

test.each([[null], [''], ['[]'], ['not json']])(
  'shows a placeholder when L_Photos is %p',
  (photos) => {
    render(<PropertyImageCarousel photos={photos} alt="Test home" />);
    expect(screen.getByText('No photo available')).toBeInTheDocument();
  }
);

test('shows the first photo and an X / Y counter', () => {
  render(<PropertyImageCarousel photos={PHOTOS} alt="Test home" />);

  expect(screen.getByAltText('Test home')).toHaveAttribute('src', URLS[0]);
  expect(screen.getByText('1 / 3')).toBeInTheDocument();
});

test('arrows cycle through the photos and wrap around', async () => {
  render(<PropertyImageCarousel photos={PHOTOS} alt="Test home" />);

  await userEvent.click(screen.getByRole('button', { name: 'Next photo' }));
  expect(screen.getByText('2 / 3')).toBeInTheDocument();
  expect(screen.getByAltText('Test home')).toHaveAttribute('src', URLS[1]);

  await userEvent.click(screen.getByRole('button', { name: 'Previous photo' }));
  await userEvent.click(screen.getByRole('button', { name: 'Previous photo' }));
  expect(screen.getByText('3 / 3')).toBeInTheDocument();
});

test('clicking an arrow does not trigger the parent click (the card link)', async () => {
  const onParentClick = jest.fn();
  render(
    <div onClick={onParentClick}>
      <PropertyImageCarousel photos={PHOTOS} alt="Test home" />
    </div>
  );

  await userEvent.click(screen.getByRole('button', { name: 'Next photo' }));

  expect(onParentClick).not.toHaveBeenCalled();
  expect(screen.getByText('2 / 3')).toBeInTheDocument();
});

test('a single photo has no arrows or counter', () => {
  render(<PropertyImageCarousel photos={JSON.stringify([URLS[0]])} alt="Test home" />);

  expect(screen.getByAltText('Test home')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Next photo' })).not.toBeInTheDocument();
  expect(screen.queryByText(/ \/ /)).not.toBeInTheDocument();
});

test('a photo that fails to load is skipped', () => {
  render(<PropertyImageCarousel photos={PHOTOS} alt="Test home" />);

  fireEvent.error(screen.getByAltText('Test home'));

  expect(screen.getByText('1 / 2')).toBeInTheDocument();
  expect(screen.getByAltText('Test home')).toHaveAttribute('src', URLS[1]);
});