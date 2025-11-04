# SlotSwapper

A peer-to-peer time-slot scheduling application where users can swap calendar slots with each other.

## Project Overview

SlotSwapper enables users to exchange busy time slots through a marketplace-style interface. Users can mark their calendar events as "swappable" and request to exchange them with other users' available slots. The application implements atomic transaction-based swapping to ensure data consistency.

### Key Design Choices

- **PostgreSQL**: Chosen for ACID compliance and relational data integrity crucial for swap transactions
- **JWT Authentication**: Stateless authentication for scalability
- **React + TypeScript**: Type safety and component reusability
- **Atomic Transactions**: Prevents race conditions during simultaneous swap operations
- **Status-based State Machine**: Events transition through BUSY → SWAPPABLE → SWAP_PENDING states

## Setup Instructions

### Prerequisites
- Node.js 18+
- PostgreSQL 12+
- Docker (optional)

### Option 1: Docker Setup (Recommended)

1. **Clone the repository:**
```bash
git clone <repository-url>
cd slotswapper
```

2. **Start all services:**
```bash
docker-compose up
```

3. **Access the application:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

### Option 2: Manual Setup

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd slotswapper
npm run install-all
```

2. **Set up PostgreSQL database:**
```bash
# Install PostgreSQL and create database
createdb slotswapper
```

3. **Configure environment:**
```bash
cp server/.env.example server/.env
# Edit server/.env with your database credentials:
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=slotswapper
# DB_USER=postgres
# DB_PASSWORD=your_password
# JWT_SECRET=your_jwt_secret
```

4. **Start development servers:**
```bash
npm run dev
```

5. **Verify setup:**
```bash
# Test database connection and swap logic
cd server
node test-swap.js
```

## API Endpoints

| Method | Endpoint | Description | Auth Required | Request Body |
|--------|----------|-------------|---------------|---------------|
| POST | `/api/auth/signup` | User registration | No | `{name, email, password}` |
| POST | `/api/auth/login` | User login | No | `{email, password}` |
| GET | `/api/events` | Get user's events | Yes | - |
| POST | `/api/events` | Create new event | Yes | `{title, startTime, endTime}` |
| PUT | `/api/events/:id` | Update event | Yes | `{title?, startTime?, endTime?, status?}` |
| GET | `/api/swappable-slots` | Get available swappable slots | Yes | - |
| POST | `/api/swap-request` | Request a slot swap | Yes | `{mySlotId, theirSlotId}` |
| POST | `/api/swap-response/:requestId` | Accept/reject swap request | Yes | `{accepted: boolean}` |
| GET | `/api/requests` | Get user's swap requests | Yes | - |

### Authentication
All protected endpoints require a Bearer token in the Authorization header:
```
Authorization: Bearer <jwt_token>
```

### Example API Usage

**1. Sign up:**
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"password123"}'
```

**2. Create an event:**
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"title":"Team Meeting","startTime":"2024-01-15T10:00:00Z","endTime":"2024-01-15T11:00:00Z"}'
```

**3. Request a swap:**
```bash
curl -X POST http://localhost:5000/api/swap-request \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"mySlotId":1,"theirSlotId":2}'
```

## Database Schema

```sql
-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Events table
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  start_time TIMESTAMP NOT NULL,
  end_time TIMESTAMP NOT NULL,
  status VARCHAR(20) DEFAULT 'BUSY' CHECK (status IN ('BUSY', 'SWAPPABLE', 'SWAP_PENDING')),
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Swap requests table
CREATE TABLE swap_requests (
  id SERIAL PRIMARY KEY,
  requester_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  receiver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  requester_slot_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  receiver_slot_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Core Swap Logic

The swap system implements atomic transactions to ensure data consistency:

### 1. Request Phase
```javascript
// Both slots marked as SWAP_PENDING to prevent double-booking
BEGIN TRANSACTION;
UPDATE events SET status = 'SWAP_PENDING' WHERE id IN (mySlotId, theirSlotId);
INSERT INTO swap_requests (requester_id, receiver_id, requester_slot_id, receiver_slot_id);
COMMIT;
```

### 2. Response Phase
```javascript
// Accept: Exchange ownership
BEGIN TRANSACTION;
UPDATE events SET user_id = receiver_id, status = 'BUSY' WHERE id = requester_slot_id;
UPDATE events SET user_id = requester_id, status = 'BUSY' WHERE id = receiver_slot_id;
UPDATE swap_requests SET status = 'ACCEPTED';
COMMIT;

// Reject: Reset to swappable
BEGIN TRANSACTION;
UPDATE events SET status = 'SWAPPABLE' WHERE id IN (requester_slot_id, receiver_slot_id);
UPDATE swap_requests SET status = 'REJECTED';
COMMIT;
```

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Client  │───▶│  Express Server │───▶│   PostgreSQL    │
│   (Port 3000)   │    │   (Port 5000)   │    │   (Port 5432)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

- **Frontend**: React with TypeScript, React Router, Axios
- **Backend**: Node.js/Express with JWT middleware
- **Database**: PostgreSQL with connection pooling
- **Authentication**: JWT tokens with 7-day expiration

## Testing

```bash
# Test core swap logic
cd server
node test-swap.js

# Manual testing workflow:
# 1. Sign up two users
# 2. Create events for each user
# 3. Mark events as swappable
# 4. Request swap from user A to user B
# 5. Accept/reject swap from user B
# 6. Verify ownership exchange
```

## Assumptions Made

1. **Time Zones**: All times stored in UTC, client handles local display
2. **Concurrent Swaps**: A slot can only be in one active swap request at a time
3. **Event Validation**: No overlap checking - users manage their own schedules
4. **Authentication**: JWT tokens stored in localStorage (production would use httpOnly cookies)
5. **Real-time Updates**: Manual refresh required (WebSocket implementation would be next step)

## Challenges Faced

1. **Race Conditions**: Solved with PostgreSQL transactions and SWAP_PENDING status
2. **Data Consistency**: Implemented atomic swap operations to prevent partial updates
3. **State Management**: Used React Context for authentication state across components
4. **Database Design**: Balanced normalization with query performance for swap operations

## Security Features

- Password hashing with bcrypt (salt rounds: 10)
- JWT token authentication with expiration
- SQL injection prevention with parameterized queries
- CORS configuration for cross-origin requests
- Input validation with express-validator

## Deployment

The application is containerized and ready for deployment:

- **Frontend**: Deploy to Vercel/Netlify
- **Backend**: Deploy to Render/Heroku/Railway
- **Database**: Use managed PostgreSQL (AWS RDS, Google Cloud SQL)

### Environment Variables for Production
```bash
# Server
PORT=5000
JWT_SECRET=<strong-secret-key>
DB_HOST=<production-db-host>
DB_NAME=<production-db-name>
DB_USER=<production-db-user>
DB_PASSWORD=<production-db-password>
NODE_ENV=production

# Client
REACT_APP_API_URL=<production-api-url>
```

## Future Enhancements

- Real-time notifications with WebSocket
- Calendar integration (Google Calendar, Outlook)
- Email notifications for swap requests
- Mobile app with React Native
- Advanced filtering and search
- Recurring event swaps

---

**SlotSwapper** - Making calendar coordination effortless through peer-to-peer slot swapping! 🔄