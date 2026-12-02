const express = require('express');
const pool = require('./db');
const properties = require('./routes/properties');
const requestLogger = require('./middleware/requestLogger');

const app = express();

app.use(requestLogger);
app.use(express.json());

app.use('/api/properties', properties);

app.get('/api/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');
        res.status(200).json({ status: 'ok', database: 'connected' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: '500 Database error' });
    }
});

const PORT = 5000;
app.listen(PORT, () => {
    process.stdout.write(`Server is running on http://localhost:${PORT}\n`);
});