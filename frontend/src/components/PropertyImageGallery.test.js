import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PropertyImageGallery from './PropertyImageGallery';

const URLS = [
  'https://example.com/PHOTO-Jpeg/1',
  'https://example.com/PHOTO-Jpeg/2',
  'https://example.com/PHOTO-Jpeg/3',
];
const PHOTOS = JSON.stringify(URLS);

function renderGallery(photos = PHOTOS) {
  return render(<PropertyImageGallery photos={photos} alt="Test home" />);
}

async function openLightbox() {
  await userEvent.click(screen.getByRole('button', { name: 'Open photo full screen' }));
  return screen.getByRole('dialog');
}

test('shows a placeholder when there are no photos', () => {
  renderGallery(null);
  expect(screen.getByText('No photo available')).toBeInTheDocument();
});

test('clicking a thumbnail updates the main image', async () => {
  renderGallery();
  expect(screen.getByAltText('Test home 1 of 3')).toHaveAttribute('src', URLS[0]);

  await userEvent.click(screen.getByRole('button', { name: 'Show photo 2' }));

  expect(screen.getByAltText('Test home 2 of 3')).toHaveAttribute('src', URLS[1]);
});

test('a single photo has no thumbnail strip', () => {
  renderGallery(JSON.stringify([URLS[0]]));

  expect(screen.getByAltText('Test home 1 of 1')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Show photo 1' })).not.toBeInTheDocument();
});

test('clicking the main image opens the lightbox', async () => {
  renderGallery();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

  const dialog = await openLightbox();

  expect(within(dialog).getByText('1 / 3')).toBeInTheDocument();
});

test('lightbox arrows navigate and wrap around', async () => {
  renderGallery();
  const dialog = await openLightbox();

  await userEvent.click(within(dialog).getByRole('button', { name: 'Next photo' }));
  expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();

  await userEvent.click(within(dialog).getByRole('button', { name: 'Previous photo' }));
  await userEvent.click(within(dialog).getByRole('button', { name: 'Previous photo' }));
  expect(within(dialog).getByText('3 / 3')).toBeInTheDocument();
});

test('arrow keys navigate the lightbox', async () => {
  renderGallery();
  const dialog = await openLightbox();

  await userEvent.keyboard('{ArrowRight}');
  expect(within(dialog).getByText('2 / 3')).toBeInTheDocument();

  await userEvent.keyboard('{ArrowLeft}');
  expect(within(dialog).getByText('1 / 3')).toBeInTheDocument();
});

test('Escape closes the lightbox (the dialog is focusable and focused)', async () => {
  renderGallery();
  await openLightbox();

  await userEvent.keyboard('{Escape}');

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('clicking outside the photo closes the lightbox, clicking the photo does not', async () => {
  renderGallery();
  const dialog = await openLightbox();

  await userEvent.click(within(dialog).getByRole('img'));
  expect(screen.getByRole('dialog')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('dialog'));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('the close button closes the lightbox', async () => {
  renderGallery();
  const dialog = await openLightbox();

  await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});