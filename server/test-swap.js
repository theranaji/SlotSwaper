// Simple test script to verify swap logic
const { pool } = require('./database');

async function testSwapLogic() {
  try {
    console.log('Testing swap logic...');
    
    // Test database connection
    const result = await pool.query('SELECT NOW()');
    console.log('Database connected:', result.rows[0]);
    
    // Test user creation
    const user1 = await pool.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *',
      ['Test User 1', 'user1@test.com', 'hashedpassword1']
    );
    
    const user2 = await pool.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *',
      ['Test User 2', 'user2@test.com', 'hashedpassword2']
    );
    
    console.log('Created test users');
    
    // Test event creation
    const event1 = await pool.query(
      'INSERT INTO events (title, start_time, end_time, status, user_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      ['Meeting A', '2024-01-15 10:00:00', '2024-01-15 11:00:00', 'SWAPPABLE', user1.rows[0].id]
    );
    
    const event2 = await pool.query(
      'INSERT INTO events (title, start_time, end_time, status, user_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      ['Meeting B', '2024-01-16 14:00:00', '2024-01-16 15:00:00', 'SWAPPABLE', user2.rows[0].id]
    );
    
    console.log('Created test events');
    
    // Test swap request creation
    const swapRequest = await pool.query(
      'INSERT INTO swap_requests (requester_id, receiver_id, requester_slot_id, receiver_slot_id) VALUES ($1, $2, $3, $4) RETURNING *',
      [user1.rows[0].id, user2.rows[0].id, event1.rows[0].id, event2.rows[0].id]
    );
    
    console.log('Created swap request');
    
    // Test swap acceptance (exchange ownership)
    await pool.query('BEGIN');
    
    await pool.query('UPDATE events SET user_id = $1, status = $2 WHERE id = $3', 
      [user2.rows[0].id, 'BUSY', event1.rows[0].id]);
    await pool.query('UPDATE events SET user_id = $1, status = $2 WHERE id = $3', 
      [user1.rows[0].id, 'BUSY', event2.rows[0].id]);
    await pool.query('UPDATE swap_requests SET status = $1 WHERE id = $2', 
      ['ACCEPTED', swapRequest.rows[0].id]);
    
    await pool.query('COMMIT');
    
    console.log('Swap completed successfully!');
    
    // Verify the swap
    const finalEvents = await pool.query('SELECT * FROM events ORDER BY id');
    console.log('Final events:', finalEvents.rows);
    
    // Cleanup
    await pool.query('DELETE FROM swap_requests WHERE id = $1', [swapRequest.rows[0].id]);
    await pool.query('DELETE FROM events WHERE id IN ($1, $2)', [event1.rows[0].id, event2.rows[0].id]);
    await pool.query('DELETE FROM users WHERE id IN ($1, $2)', [user1.rows[0].id, user2.rows[0].id]);
    
    console.log('Test completed and cleaned up!');
    
  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await pool.end();
  }
}

// Run test if this file is executed directly
if (require.main === module) {
  testSwapLogic();
}

module.exports = { testSwapLogic };