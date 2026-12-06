const express = require('express');
const pool = require('../db.js');

const router = express.Router();

// Every route with an :id param passes through here first, so the id is validated
// once instead of in each handler. The length check comes first so a huge value gets
// the "oversized" message and never reaches the regex or the database. Listing ids
// are digits only, so anything else is rejected before it can get near SQL.
router.param('id', (req, res, next, id) => {
    if (id.length > 255){
        return res.status(400).json({error: "The ID you entered is oversized."});
    }
    if (!/^\d+$/.test(id)){
        return res.status(400).json({error: "The ID you entered is malformed."})
    }
    next();
});




router.get('/', async (req, res) => {
    const conditions = [];
    const values = [];

    // Query-string values arrive as strings (or undefined). Convert them once here and
    // use null for "filter not provided", so the checks below compare real numbers.
    // The frontend API client strips empty params on purpose: Number('') is 0, so a
    // blank beds field would otherwise turn into the real filter "beds = 0".
    const limit = req.query.limit != null ? Number(req.query.limit) : 20;
    const offset = req.query.offset != null ? Number(req.query.offset) : 0;
    const city = req.query.city != null ? String(req.query.city).trim() : null;
    const zipcode = req.query.zipcode != null ? String(req.query.zipcode).trim() : null;
    const minPrice = req.query.minPrice != null ? Number(req.query.minPrice) : null;
    const maxPrice = req.query.maxPrice != null ? Number(req.query.maxPrice) : null;
    const beds = req.query.beds != null ? Number(req.query.beds) : null;
    const baths = req.query.baths != null ? Number(req.query.baths) : null;

    // limit is capped at 100 so one request can't pull the whole table.
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        return res.status(400).json({ error: 'limit must be an integer between 1 and 100.' });
    }
    if (!Number.isInteger(offset) || offset < 0) {
        return res.status(400).json({ error: 'offset must be a nonnegative integer.' });
    }

    // Number('abc') is NaN, so isFinite catches non-numeric input as well as Infinity.
    if (minPrice !== null && (!Number.isFinite(minPrice) || minPrice < 0)) {
        return res.status(400).json({ error: 'minPrice must be a nonnegative number.' });
    }
    if (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0)) {
        return res.status(400).json({ error: 'maxPrice must be a nonnegative number.' });
    }
    // A reversed range would quietly return zero rows, so tell the user instead.
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
        return res.status(400).json({ error: 'minPrice cannot exceed maxPrice.' });
    }

    // Beds are whole numbers; baths can be fractional (LM_Dec_3 is a decimal column).
    if (beds !== null && (!Number.isInteger(beds) || beds < 0)) {
        return res.status(400).json({ error: 'beds must be a nonnegative integer.' });
    }
    if (baths !== null && (!Number.isFinite(baths) || baths < 0)) {
        return res.status(400).json({ error: 'baths must be a nonnegative number.' });
    }

    try {
        // An unknown city is a 400 instead of an empty list so a typo gets feedback.
        // The cost is one extra indexed lookup per search. Comparison is
        // case-insensitive because the column's collation (utf8mb4_0900_ai_ci) is.
        if (city !== null && city !== '') {
            const [existsResult] = await pool.query(
                'SELECT EXISTS(SELECT 1 FROM rets_property WHERE L_City = ?) AS cityExists',
                [city]
            );
            if (!existsResult[0].cityExists) {
                return res.status(400).json({ error: 'not a valid city.' });
            }
        }

        // Check the format first so a malformed ZIP is rejected without a database trip.
        // L_Zip is text, so "02134" keeps its leading zero.
        if (zipcode !== null && zipcode !== '') {
            if (!/^\d{5}$/.test(zipcode)) {
                return res.status(400).json({ error: 'not a valid zipcode. should be 5 digits.' });
            }
            const [existsResult] = await pool.query(
                'SELECT EXISTS(SELECT 1 FROM rets_property WHERE L_Zip = ?) AS zipExists',
                [zipcode]
            );
            if (!existsResult[0].zipExists) {
                return res.status(400).json({ error: 'zipcode does not exist in our listings.' });
            }
        }

        // Each condition and its value are pushed together, so the ? placeholders always
        // line up with `values`. User input is never concatenated into the SQL string,
        // which is what prevents SQL injection. Only the fixed column names are written
        // into the query text.
        if (city) {
            conditions.push('L_City = ?');
            values.push(city);
        }
        if (zipcode) {
            conditions.push('L_Zip = ?');
            values.push(zipcode);
        }
        if (minPrice !== null) {
            conditions.push('L_SystemPrice >= ?');
            values.push(minPrice);
        }
        if (maxPrice !== null) {
            conditions.push('L_SystemPrice <= ?');
            values.push(maxPrice);
        }
        if (baths !== null) {
            conditions.push('LM_Dec_3 = ?');
            values.push(baths);
        }
        if (beds !== null) {
            conditions.push('L_Keyword2 = ?');
            values.push(beds);
        }

        // Empty when no filters are set, so one SQL template serves filtered and
        // unfiltered requests.
        const whereQuery = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ' ';

        // ORDER BY id gives a stable order. Without it MySQL may return rows in a
        // different order for each page, which shows duplicates and gaps between pages.
        // limit and offset are appended after the filter values to match the trailing
        // ? placeholders.
        const [response] = await pool.query(
            `SELECT * FROM rets_property ${whereQuery} ORDER BY id ASC LIMIT ? OFFSET ?`,
            [...values, limit, offset]
        );

        // The total counts every match, not just this page, so it uses the same WHERE
        // but no LIMIT/OFFSET. Passing `values` alone keeps the placeholders in sync.
        const [countRows] = await pool.query(
            `SELECT COUNT(*) AS total FROM rets_property ${whereQuery}`,
            values
        );

        res.json({
            total: countRows[0].total,
            message: 'Validation passed.',
            limit,
            offset,
            response,
        });
    } catch (dbError) {
        // The real error goes to the server log. The client only gets a generic
        // message so database details are never exposed.
        console.error("Execution Error:", dbError.message);
        res.status(500).json({ error: "Internal server database error." });
    }
});


// Registered before '/:id' so the more specific route is matched first.
router.get('/:id/openhouses', async(req, res) => {
    try{
        // Check the property first: an unknown id is a 404, while a known property with
        // no open houses is a normal 200 with an empty array.
        const [rows] = await pool.query(
                'SELECT * FROM rets_property WHERE L_ListingID = ?',
                [req.params.id]
        );
        if(rows.length <= 0){
            return res.status(404).json({error: `${req.params.id} is not a known ID.`});
        }
        // all_data is returned as stored (a JSON string). The frontend parses it to
        // read OpenHouseRemarks.
        const [openHouses] = await pool.query(
            'SELECT * FROM rets_openhouse WHERE L_ListingID = ? ORDER BY OpenHouseDate, OH_StartTime ASC;',
            [req.params.id]
        )
        res.json(openHouses);

    }catch (e){
        console.error("Execution Error:", e.message);
        return res.status(500).json({ error: "Internal server database error." });
    }
});

router.get('/:id', async(req, res) => {
    try{
        const [rows] = await pool.query(
                'SELECT * FROM rets_property WHERE L_ListingID = ?;',
                [req.params.id]
        );
        if(rows.length <= 0){
            return res.status(404).json({error: `${req.params.id} is not a known ID.`});
        }
        res.json(rows[0]);

    }catch (e){
        console.error("Execution Error:", e.message);
        return res.status(500).json({ error: "Internal server database error." });
    }
});

module.exports = router;