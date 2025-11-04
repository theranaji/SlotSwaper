const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../database');
const auth = require('../middleware/auth');

const router = express.Router();

// Get user's events
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM events WHERE user_id = $1 ORDER BY start_time',
      [req.user.userId]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new event
router.post('/', [
  auth,
  body('title').notEmpty().withMessage('Title is required'),
  body('startTime').isISO8601().withMessage('Valid start time is required'),
  body('endTime').isISO8601().withMessage('Valid end time is required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { title, startTime, endTime } = req.body;

  try {
    const result = await pool.query(
      'INSERT INTO events (title, start_time, end_time, user_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [title, startTime, endTime, req.user.userId]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update event
router.put('/:id', auth, async (req, res) => {
  const { id } = req.params;
  const { title, startTime, endTime, status } = req.body;

  try {
    const event = await pool.query('SELECT * FROM events WHERE id = $1 AND user_id = $2', [id, req.user.userId]);
    if (event.rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const result = await pool.query(
      'UPDATE events SET title = COALESCE($1, title), start_time = COALESCE($2, start_time), end_time = COALESCE($3, end_time), status = COALESCE($4, status) WHERE id = $5 AND user_id = $6 RETURNING *',
      [title, startTime, endTime, status, id, req.user.userId]
    );
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;