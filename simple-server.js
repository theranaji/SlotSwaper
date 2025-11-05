const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory storage (for assignment purposes)
let users = [];
let events = [];
let swapRequests = [];
let nextId = 1;

const JWT_SECRET = 'assignment_secret';

// Auth middleware
const auth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(400).json({ error: 'Invalid token' });
  }
};

// Auth routes
app.post('/api/auth/signup', async (req, res) => {
  const { name, email, password } = req.body;
  
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'User exists' });
  }
  
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = { id: nextId++, name, email, password: hashedPassword };
  users.push(user);
  
  const token = jwt.sign({ userId: user.id }, JWT_SECRET);
  res.json({ token, user: { id: user.id, name, email } });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  const user = users.find(u => u.email === email);
  
  if (!user || !await bcrypt.compare(password, user.password)) {
    return res.status(400).json({ error: 'Invalid credentials' });
  }
  
  const token = jwt.sign({ userId: user.id }, JWT_SECRET);
  res.json({ token, user: { id: user.id, name: user.name, email } });
});

// Events routes
app.get('/api/events', auth, (req, res) => {
  const userEvents = events.filter(e => e.user_id === req.user.userId);
  res.json(userEvents);
});

app.post('/api/events', auth, (req, res) => {
  const { title, startTime, endTime } = req.body;
  const event = {
    id: nextId++,
    title,
    start_time: startTime,
    end_time: endTime,
    status: 'BUSY',
    user_id: req.user.userId
  };
  events.push(event);
  res.json(event);
});

app.put('/api/events/:id', auth, (req, res) => {
  const event = events.find(e => e.id == req.params.id && e.user_id === req.user.userId);
  if (!event) return res.status(404).json({ error: 'Event not found' });
  
  Object.assign(event, req.body);
  res.json(event);
});

// Swap routes
app.get('/api/swappable-slots', auth, (req, res) => {
  const swappableSlots = events.filter(e => 
    e.status === 'SWAPPABLE' && e.user_id !== req.user.userId
  ).map(e => ({
    ...e,
    owner_name: users.find(u => u.id === e.user_id)?.name
  }));
  res.json(swappableSlots);
});

app.post('/api/swap-request', auth, (req, res) => {
  const { mySlotId, theirSlotId } = req.body;
  
  const mySlot = events.find(e => e.id == mySlotId && e.user_id === req.user.userId && e.status === 'SWAPPABLE');
  const theirSlot = events.find(e => e.id == theirSlotId && e.status === 'SWAPPABLE');
  
  if (!mySlot || !theirSlot) {
    return res.status(400).json({ error: 'Invalid slots' });
  }
  
  // Mark slots as pending
  mySlot.status = 'SWAP_PENDING';
  theirSlot.status = 'SWAP_PENDING';
  
  const swapRequest = {
    id: nextId++,
    requester_id: req.user.userId,
    receiver_id: theirSlot.user_id,
    requester_slot_id: mySlotId,
    receiver_slot_id: theirSlotId,
    status: 'PENDING'
  };
  swapRequests.push(swapRequest);
  res.json(swapRequest);
});

app.post('/api/swap-response/:requestId', auth, (req, res) => {
  const { accepted } = req.body;
  const swapRequest = swapRequests.find(sr => 
    sr.id == req.params.requestId && sr.receiver_id === req.user.userId && sr.status === 'PENDING'
  );
  
  if (!swapRequest) return res.status(404).json({ error: 'Request not found' });
  
  const requesterSlot = events.find(e => e.id === swapRequest.requester_slot_id);
  const receiverSlot = events.find(e => e.id === swapRequest.receiver_slot_id);
  
  if (accepted) {
    // Swap ownership
    const tempUserId = requesterSlot.user_id;
    requesterSlot.user_id = receiverSlot.user_id;
    receiverSlot.user_id = tempUserId;
    
    requesterSlot.status = 'BUSY';
    receiverSlot.status = 'BUSY';
    swapRequest.status = 'ACCEPTED';
  } else {
    requesterSlot.status = 'SWAPPABLE';
    receiverSlot.status = 'SWAPPABLE';
    swapRequest.status = 'REJECTED';
  }
  
  res.json({ message: accepted ? 'Swap accepted' : 'Swap rejected' });
});

app.get('/api/requests', auth, (req, res) => {
  const incoming = swapRequests.filter(sr => sr.receiver_id === req.user.userId);
  const outgoing = swapRequests.filter(sr => sr.requester_id === req.user.userId);
  res.json({ incoming, outgoing });
});

app.listen(5000, () => console.log('Server running on port 5000'));