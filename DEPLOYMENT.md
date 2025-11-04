# Deployment Guide

## Quick Deploy Options

### Frontend (Vercel)
1. Connect GitHub repo to Vercel
2. Set build command: `cd client && npm run build`
3. Set output directory: `client/build`
4. Add environment variable: `REACT_APP_API_URL=<your-backend-url>`

### Backend (Render)
1. Connect GitHub repo to Render
2. Set build command: `cd server && npm install`
3. Set start command: `cd server && npm start`
4. Add environment variables:
   ```
   NODE_ENV=production
   JWT_SECRET=<strong-secret>
   DB_HOST=<postgres-host>
   DB_NAME=<postgres-db>
   DB_USER=<postgres-user>
   DB_PASSWORD=<postgres-password>
   ```

### Database (Railway/Render PostgreSQL)
1. Create PostgreSQL instance
2. Note connection details
3. Database tables will be created automatically on first server start

## Environment Variables

### Server (.env)
```bash
PORT=5000
JWT_SECRET=your_strong_jwt_secret_here
DB_HOST=your_postgres_host
DB_PORT=5432
DB_NAME=slotswapper
DB_USER=your_postgres_user
DB_PASSWORD=your_postgres_password
NODE_ENV=production
```

### Client
```bash
REACT_APP_API_URL=https://your-backend-url.com/api
```

## Health Check
- Backend: `GET /api/health`
- Frontend: Should load login page

## Post-Deployment Testing
1. Sign up new user
2. Create events
3. Mark event as swappable
4. Test swap workflow with second user