import { render, screen } from '@testing-library/react';
import OpenHouses, { getOpenHouseRemarks } from './OpenHouses';

describe('getOpenHouseRemarks', () => {
  test('reads the remarks out of the all_data JSON string', () => {
    expect(getOpenHouseRemarks('{"OpenHouseRemarks":"Refreshments served"}')).toBe(
      'Refreshments served'
    );
  });

  test('handles double-encoded JSON', () => {
    const doubleEncoded = JSON.stringify(JSON.stringify({ OpenHouseRemarks: 'Hello' }));
    expect(getOpenHouseRemarks(doubleEncoded)).toBe('Hello');
  });

  test('accepts an already-parsed object', () => {
    expect(getOpenHouseRemarks({ OpenHouseRemarks: 'Parsed' })).toBe('Parsed');
  });

  test('returns an empty string for null, invalid JSON or a missing key', () => {
    expect(getOpenHouseRemarks(null)).toBe('');
    expect(getOpenHouseRemarks('not json')).toBe('');
    expect(getOpenHouseRemarks('{"Other":"x"}')).toBe('');
  });
});

describe('OpenHouses', () => {
  test('shows a message when there are no open houses', () => {
    render(<OpenHouses openHouses={[]} />);
    expect(screen.getByText('No open houses scheduled')).toBeInTheDocument();
  });

  test('does not crash when openHouses is missing', () => {
    render(<OpenHouses />);
    expect(screen.getByText('No open houses scheduled')).toBeInTheDocument();
  });

  test('shows the date, formatted times and remarks', () => {
    render(
      <OpenHouses
        openHouses={[
          {
            OpenHouseDate: '2026-03-01',
            OH_StartTime: '13:00:00',
            OH_EndTime: '15:30:00',
            all_data: '{"OpenHouseRemarks":"Refreshments served"}',
          },
        ]}
      />
    );

    expect(screen.getByText(/Mar 1, 2026/)).toBeInTheDocument();
    expect(screen.getByText(/1:00 PM – 3:30 PM/)).toBeInTheDocument();
    expect(screen.getByText('Refreshments served')).toBeInTheDocument();
  });

  test('leaves out the remarks line when all_data has none', () => {
    render(
      <OpenHouses
        openHouses={[
          { OpenHouseDate: '2026-03-01', OH_StartTime: '13:00:00', OH_EndTime: '15:00:00', all_data: null },
        ]}
      />
    );

    expect(screen.getByText(/Mar 1, 2026/)).toBeInTheDocument();
    expect(screen.queryByText('Refreshments served')).not.toBeInTheDocument();
  });
});