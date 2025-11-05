# SlotSwapper - Assignment Version

A minimal peer-to-peer time-slot scheduling application for assignment demonstration.

## Features

✅ **All Core Requirements:**
- JWT Authentication (signup/login)
- Event CRUD operations
- Swap request/response system
- Protected routes
- React frontend

## Quick Setup

### Prerequisites
- Node.js 14+

### Installation

1. **Clone and install:**
```bash
git clone https://github.com/theranaji/SlotSwaper.git
cd SlotSwaper
npm install
cd client && npm install && cd ..
```

2. **Start servers:**
```bash
# Terminal 1: Start backend
node simple-server.js

# Terminal 2: Start frontend
cd client && npm start
```

3. **Access application:**
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | User registration |
| POST | `/api/auth/login` | User login |
| GET | `/api/events` | Get user events |
| POST | `/api/events` | Create event |
| PUT | `/api/events/:id` | Update event |
| GET | `/api/swappable-slots` | Get available slots |
| POST | `/api/swap-request` | Request swap |
| POST | `/api/swap-response/:id` | Accept/reject swap |
| GET | `/api/requests` | Get swap requests |

## Usage Flow

1. **Sign up/Login** on the homepage
2. **Create events** in Dashboard
3. **Mark events as swappable** 
4. **Browse marketplace** for available slots
5. **Request swaps** by selecting your slot to offer
6. **Manage requests** - accept/reject incoming swaps

## Technical Implementation

- **Backend**: Single Express.js file with in-memory storage
- **Frontend**: React with simplified state management
- **Auth**: JWT tokens with localStorage
- **Swap Logic**: Atomic operations with status management

## Core Swap Logic

```javascript
// Request: Mark both slots as SWAP_PENDING
mySlot.status = 'SWAP_PENDING';
theirSlot.status = 'SWAP_PENDING';

// Accept: Exchange ownership
requesterSlot.user_id = receiverId;
receiverSlot.user_id = requesterId;
// Set both to BUSY

// Reject: Reset to SWAPPABLE
requesterSlot.status = 'SWAPPABLE';
receiverSlot.status = 'SWAPPABLE';
```

## Design Choices

- **In-memory storage**: Simplified for assignment (no database setup)
- **Single server file**: Easy to understand and run
- **Minimal dependencies**: Only essential packages
- **Direct API calls**: No complex service layers

## Testing

1. Sign up two users (use different browsers/incognito)
2. Create events for each user
3. Mark events as swappable
4. Request swap from user A to user B
5. Accept/reject from user B
6. Verify calendar updates

---

**Simple, functional, and demonstrates all required features!** 🎯