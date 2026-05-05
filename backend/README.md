# PEX Backend

Backend for Personal Exchange project.

## Start

```bash
cd backend
npm install
cp .env .env
npm run dev
```

## Main API

- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/auth/me`
- GET `/api/stocks`
- POST `/api/stocks`
- PATCH `/api/stocks/:id/price`
- POST `/api/trades/buy`
- POST `/api/trades/sell`

## WebSocket

Use native `ws`. Token is passed as browser WebSocket protocol:

```js
new WebSocket('ws://localhost:5000', token)
```

Ticker update format:

```json
{ "type": "TICKER_UPDATE", "payload": { "ticker": "XYZ", "price": 155.2 } }
```
