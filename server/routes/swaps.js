const express = require('express');
const { pool } = require('../database');
const auth = require('../middleware/auth');

const router = express.Router();

// Get swappable slots from other users
router.get('/swappable-slots', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.*, u.name as owner_name, u.email as owner_email 
      FROM events e 
      JOIN users u ON e.user_id = u.id 
      WHERE e.status = 'SWAPPABLE' AND e.user_id != $1 
      ORDER BY e.start_time
    `, [req.user.userId]);
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Request a swap
router.post('/swap-request', auth, async (req, res) => {
  const { mySlotId, theirSlotId } = req.body;

  try {
    await pool.query('BEGIN');

    // Verify both slots exist and are swappable
    const mySlot = await pool.query(
      'SELECT * FROM events WHERE id = $1 AND user_id = $2 AND status = $3',
      [mySlotId, req.user.userId, 'SWAPPABLE']
    );
    
    const theirSlot = await pool.query(
      'SELECT * FROM events WHERE id = $1 AND status = $2 AND user_id != $3',
      [theirSlotId, 'SWAPPABLE', req.user.userId]
    );

    if (mySlot.rows.length === 0 || theirSlot.rows.length === 0) {
      await pool.query('ROLLBACK');
      return res.status(400).json({ error: 'Invalid slots for swap' });
    }

    // Create swap request
    const swapRequest = await pool.query(`
      INSERT INTO swap_requests (requester_id, receiver_id, requester_slot_id, receiver_slot_id) 
      VALUES ($1, $2, $3, $4) RETURNING *
    `, [req.user.userId, theirSlot.rows[0].user_id, mySlotId, theirSlotId]);

    // Update both slots to SWAP_PENDING
    await pool.query('UPDATE events SET status = $1 WHERE id = $2', ['SWAP_PENDING', mySlotId]);
    await pool.query('UPDATE events SET status = $1 WHERE id = $2', ['SWAP_PENDING', theirSlotId]);

    await pool.query('COMMIT');
    res.status(201).json(swapRequest.rows[0]);
  } catch (error) {
    await pool.query('ROLLBACK');
    res.status(500).json({ error: 'Server error' });
  }
});

// Respond to swap request
router.post('/swap-response/:requestId', auth, async (req, res) => {
  const { requestId } = req.params;
  const { accepted } = req.body;

  try {
    await pool.query('BEGIN');

    // Get swap request
    const swapRequest = await pool.query(
      'SELECT * FROM swap_requests WHERE id = $1 AND receiver_id = $2 AND status = $3',
      [requestId, req.user.userId, 'PENDING']
    );

    if (swapRequest.rows.length === 0) {
      await pool.query('ROLLBACK');
      return res.status(404).json({ error: 'Swap request not found' });
    }

    const request = swapRequest.rows[0];

    if (accepted) {
      // Accept swap: exchange slot ownership
      await pool.query('UPDATE events SET user_id = $1, status = $2 WHERE id = $3', 
        [request.receiver_id, 'BUSY', request.requester_slot_id]);
      await pool.query('UPDATE events SET user_id = $1, status = $2 WHERE id = $3', 
        [request.requester_id, 'BUSY', request.receiver_slot_id]);
      await pool.query('UPDATE swap_requests SET status = $1 WHERE id = $2', 
        ['ACCEPTED', requestId]);
    } else {
      // Reject swap: reset slots to SWAPPABLE
      await pool.query('UPDATE events SET status = $1 WHERE id = $2', 
        ['SWAPPABLE', request.requester_slot_id]);
      await pool.query('UPDATE events SET status = $1 WHERE id = $2', 
        ['SWAPPABLE', request.receiver_slot_id]);
      await pool.query('UPDATE swap_requests SET status = $1 WHERE id = $2', 
        ['REJECTED', requestId]);
    }

    await pool.query('COMMIT');
    res.json({ message: accepted ? 'Swap accepted' : 'Swap rejected' });
  } catch (error) {
    await pool.query('ROLLBACK');
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's swap requests (incoming and outgoing)
router.get('/requests', auth, async (req, res) => {
  try {
    const incoming = await pool.query(`
      SELECT sr.*, 
             re.title as requester_slot_title, re.start_time as requester_start, re.end_time as requester_end,
             rce.title as receiver_slot_title, rce.start_time as receiver_start, rce.end_time as receiver_end,
             u.name as requester_name
      FROM swap_requests sr
      JOIN events re ON sr.requester_slot_id = re.id
      JOIN events rce ON sr.receiver_slot_id = rce.id
      JOIN users u ON sr.requester_id = u.id
      WHERE sr.receiver_id = $1
      ORDER BY sr.created_at DESC
    `, [req.user.userId]);

    const outgoing = await pool.query(`
      SELECT sr.*, 
             re.title as requester_slot_title, re.start_time as requester_start, re.end_time as requester_end,
             rce.title as receiver_slot_title, rce.start_time as receiver_start, rce.end_time as receiver_end,
             u.name as receiver_name
      FROM swap_requests sr
      JOIN events re ON sr.requester_slot_id = re.id
      JOIN events rce ON sr.receiver_slot_id = rce.id
      JOIN users u ON sr.receiver_id = u.id
      WHERE sr.requester_id = $1
      ORDER BY sr.created_at DESC
    `, [req.user.userId]);

    res.json({ incoming: incoming.rows, outgoing: outgoing.rows });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;