# Personal Exchange / PEX

Fullstack midterm project: real-time trading platform.

## Features

- Register and login with JWT
- Every user starts with $10,000 wallet balance
- User can create only one stock ticker
- Only stock owner can update stock price
- Native `ws` WebSocket, no Socket.io
- JWT is passed through `Sec-WebSocket-Protocol`
- No polling / no setInterval price API refresh
- Frontend calculates total valuation in real time
- Buy and sell shares
- MongoDB + Mongoose models

## Run Backend

```bash
cd backend
npm install
cp .env .env
# put your MongoDB Atlas URI and JWT_SECRET in .env
npm run dev
```

## Run Frontend

```bash
cd frontend
npm install
cp .env .env
npm run dev
```

## Deployment

Backend: Render or Railway.
Frontend: Vercel.

Set these environment variables:

Backend:
- `PORT`
- `MONGO_URI`
- `JWT_SECRET`
- `CLIENT_URL`

Frontend:
- `VITE_API_URL`
- `VITE_WS_URL`

## Defense text

This project is called Personal Exchange. It is a real-time trading platform. Every user can create one stock ticker and set its price. Other users can buy and sell shares. When the stock owner changes the price, all connected users receive the new price immediately through native WebSockets. The frontend recalculates total valuation using wallet balance and current market prices. The project uses React, Node.js, Express, MongoDB, Mongoose, JWT authentication, and the raw ws library.
