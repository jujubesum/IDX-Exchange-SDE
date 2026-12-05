const express = require('express');
const request = require('supertest');

// Replace the real MySQL pool so no database is needed
jest.mock('../db.js', () => ({ query: jest.fn() }));

const pool = require('../db.js');
const router = require('./properties');

const app = express();
app.use(express.json());
app.use('/api/properties', router);

const ROW = { L_ListingID: '1118422731', L_Address: '1461 Laurel Way' };

// The list route runs: [city exists?], [zip exists?], SELECT rows, SELECT COUNT
function mockListQueries(rows, total) {
  pool.query.mockResolvedValueOnce([rows]).mockResolvedValueOnce([[{ total }]]);
}

beforeEach(() => {
  pool.query.mockReset();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('GET /api/properties', () => {
  test('returns 20 properties by default with a total', async () => {
    mockListQueries([ROW], 87);

    const res = await request(app).get('/api/properties');

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(87);
    expect(res.body.limit).toBe(20);
    expect(res.body.offset).toBe(0);
    expect(res.body.response).toHaveLength(1);
    expect(pool.query.mock.calls[0][1]).toEqual([20, 0]);
  });

  test('applies limit and offset', async () => {
    mockListQueries([ROW], 87);

    const res = await request(app).get('/api/properties?limit=10&offset=20');

    expect(res.status).toBe(200);
    expect(res.body.limit).toBe(10);
    expect(res.body.offset).toBe(20);
    expect(pool.query.mock.calls[0][1]).toEqual([10, 20]);
  });

  test('city filter uses a parameterized condition', async () => {
    pool.query.mockResolvedValueOnce([[{ cityExists: 1 }]]);
    mockListQueries([ROW], 1);

    const res = await request(app).get('/api/properties?city=Irvine');

    expect(res.status).toBe(200);
    const [sql, values] = pool.query.mock.calls[1];
    expect(sql).toContain('L_City = ?');
    expect(sql).not.toContain('Irvine');
    expect(values).toEqual(['Irvine', 20, 0]);
  });

  test('zipcode filter', async () => {
    pool.query.mockResolvedValueOnce([[{ zipExists: 1 }]]);
    mockListQueries([ROW], 1);

    const res = await request(app).get('/api/properties?zipcode=90210');

    expect(res.status).toBe(200);
    const [sql, values] = pool.query.mock.calls[1];
    expect(sql).toContain('L_Zip = ?');
    expect(values).toEqual(['90210', 20, 0]);
  });

  test('minPrice and maxPrice filters', async () => {
    mockListQueries([ROW], 1);

    const res = await request(app).get('/api/properties?minPrice=300000&maxPrice=900000');

    expect(res.status).toBe(200);
    const [sql, values] = pool.query.mock.calls[0];
    expect(sql).toContain('L_SystemPrice >= ?');
    expect(sql).toContain('L_SystemPrice <= ?');
    expect(values).toEqual([300000, 900000, 20, 0]);
  });

  test('beds and baths filters', async () => {
    mockListQueries([ROW], 1);

    const res = await request(app).get('/api/properties?beds=3&baths=2');

    expect(res.status).toBe(200);
    const [sql, values] = pool.query.mock.calls[0];
    expect(sql).toContain('L_Keyword2 = ?');
    expect(sql).toContain('LM_Dec_3 = ?');
    expect(values).toEqual([2, 3, 20, 0]); // baths is pushed before beds
  });

  test('minPrice + beds together: values line up and the count query has no limit/offset', async () => {
    mockListQueries([ROW], 5);

    const res = await request(app).get('/api/properties?minPrice=300000&beds=3');

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(5);

    const [selectSql, selectValues] = pool.query.mock.calls[0];
    expect(selectSql).toContain('L_SystemPrice >= ? AND L_Keyword2 = ?');
    expect(selectValues).toEqual([300000, 3, 20, 0]);

    const [countSql, countValues] = pool.query.mock.calls[1];
    expect(countSql).toContain('COUNT(*)');
    expect(countValues).toEqual([300000, 3]);
  });

  test('ignores an empty city', async () => {
    mockListQueries([ROW], 1);

    const res = await request(app).get('/api/properties?city=');

    expect(res.status).toBe(200);
    expect(pool.query).toHaveBeenCalledTimes(2); // no "city exists" lookup
    expect(pool.query.mock.calls[0][1]).toEqual([20, 0]);
  });

  test.each([
    ['limit=0'],
    ['limit=200'],
    ['limit=abc'],
    ['offset=-1'],
    ['minPrice=abc'],
    ['maxPrice=-5'],
    ['minPrice=900&maxPrice=100'],
    ['beds=1.5'],
    ['baths=-1'],
    ['zipcode=123'],
  ])('returns 400 for ?%s without touching the database', async (query) => {
    const res = await request(app).get(`/api/properties?${query}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('returns 400 for a city that is not in the data', async () => {
    pool.query.mockResolvedValueOnce([[{ cityExists: 0 }]]);

    const res = await request(app).get('/api/properties?city=Nowhere');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('not a valid city.');
  });

  test('returns 400 for a zipcode that is not in the data', async () => {
    pool.query.mockResolvedValueOnce([[{ zipExists: 0 }]]);

    const res = await request(app).get('/api/properties?zipcode=00000');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('zipcode does not exist in our listings.');
  });

  test('returns 500 when the database fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('db down'));

    const res = await request(app).get('/api/properties');

    expect(res.status).toBe(500);
    expect(res.body.error).toBe('Internal server database error.');
  });
});

describe('GET /api/properties/:id', () => {
  test('returns the property', async () => {
    pool.query.mockResolvedValueOnce([[ROW]]);

    const res = await request(app).get('/api/properties/1118422731');

    expect(res.status).toBe(200);
    expect(res.body.L_ListingID).toBe('1118422731');
    expect(pool.query.mock.calls[0][1]).toEqual(['1118422731']);
  });

  test('returns 404 for an unknown id', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(app).get('/api/properties/999');

    expect(res.status).toBe(404);
    expect(res.body.error).toContain('999');
  });

  test('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/properties/abc');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('The ID you entered is malformed.');
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('returns 400 for an oversized id', async () => {
    const res = await request(app).get(`/api/properties/${'1'.repeat(300)}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('The ID you entered is oversized.');
  });

  test('returns 500 when the database fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('db down'));

    const res = await request(app).get('/api/properties/123');

    expect(res.status).toBe(500);
  });
});

describe('GET /api/properties/:id/openhouses', () => {
  const OPEN_HOUSES = [
    { OpenHouseDate: '2026-03-01', OH_StartTime: '13:00:00', all_data: '{"OpenHouseRemarks":"Refreshments"}' },
    { OpenHouseDate: '2026-03-02', OH_StartTime: '11:00:00', all_data: null },
  ];

  test('returns the open houses, ordered by date and start time', async () => {
    pool.query.mockResolvedValueOnce([[ROW]]).mockResolvedValueOnce([OPEN_HOUSES]);

    const res = await request(app).get('/api/properties/1118422731/openhouses');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(pool.query.mock.calls[1][0]).toContain('ORDER BY OpenHouseDate, OH_StartTime');
  });

  test('returns an empty array (not an error) when there are none', async () => {
    pool.query.mockResolvedValueOnce([[ROW]]).mockResolvedValueOnce([[]]);

    const res = await request(app).get('/api/properties/1118422731/openhouses');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('returns 404 when the property does not exist', async () => {
    pool.query.mockResolvedValueOnce([[]]);

    const res = await request(app).get('/api/properties/999/openhouses');

    expect(res.status).toBe(404);
    expect(pool.query).toHaveBeenCalledTimes(1); // never queries open houses
  });

  test('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/properties/abc/openhouses');

    expect(res.status).toBe(400);
    expect(pool.query).not.toHaveBeenCalled();
  });

  test('returns 500 when the database fails', async () => {
    pool.query.mockRejectedValueOnce(new Error('db down'));

    const res = await request(app).get('/api/properties/123/openhouses');

    expect(res.status).toBe(500);
  });
});