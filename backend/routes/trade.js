const express = require('express');
const router = express.Router();
const pool = require('../db');


router.post('/', async (req, res) => {
  try {
    const data = req.body;

    // 1. Get fields sent from Postman
    const columns = Object.keys(data);       // ["indices"]
    const values = Object.values(data);      // ["gc"]

    // 2. Create placeholders: $1, $2, $3...
    const placeholders = columns.map((_, i) => `$${i + 1}`);

    // 3. Build query
    const query = `
      INSERT INTO trades (${columns.join(", ")})
      VALUES (${placeholders.join(", ")})
      RETURNING *;
    `;

    const result = await pool.query(query, values);

    res.status(201).json({
      message: 'Trade saved',
      trade: result.rows[0]
    });

  } catch (error) {
    console.error('POST /trades error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/trades', async (req, res) => {
  try {
    const dbRes = await pool.query('SELECT * FROM trades ORDER BY id ASC;');
    res.json(dbRes.rows);
  } catch (error) {
    console.error('GET /trades error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/trades/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const dbRes = await pool.query('SELECT * FROM trades WHERE id = $1;', [id]);

    if (dbRes.rows.length === 0) {
      return res.status(404).json({ message: 'Trade not found' });
    }

    res.json(dbRes.rows[0]);
  } catch (error) {
    console.error('GET /trades/:id error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/trades/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const dbRes = await pool.query('DELETE FROM trades WHERE id = $1 RETURNING *;', [id]);

    if (dbRes.rows.length === 0) {
      return res.status(404).json({ message: 'Trade not found' });
    }

    res.json({ message: 'Trade deleted', trade: dbRes.rows[0] });
  } catch (error) {
    console.error('DELETE /trades/:id error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/trades/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const data = req.body;

    const columns = Object.keys(data);
    const values = Object.values(data);

    if (columns.length === 0) {
      return res.status(400).json({ message: 'No fields provided' });
    }

    const setClause = columns
      .map((column, index) => `${column} = $${index + 1}`)
      .join(', ');

    const query = `
      UPDATE trades
      SET ${setClause}
      WHERE id = $${columns.length + 1}
      RETURNING *;
    `;

    const result = await pool.query(query, [...values, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Trade not found' });
    }

    res.json({
      message: 'Trade updated',
      trade: result.rows[0]
    });

  } catch (error) {
    console.error('PUT /trades/:id error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;