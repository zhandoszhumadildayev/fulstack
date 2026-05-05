const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

function setupWebSocket(server) {
  const wss = new WebSocket.Server({ server, handleProtocols });

  function handleProtocols(protocols) {
    // Browser sends JWT in Sec-WebSocket-Protocol.
    // We accept the first protocol so the connection can be established.
    return protocols.values().next().value;
  }

  wss.on('connection', async (ws, req) => {
    try {
      const token = req.headers['sec-websocket-protocol'];
      if (!token) {
        ws.close(1008, 'Missing token');
        return;
      }

      const decoded = jwt.verify(token.split(',')[0].trim(), process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        ws.close(1008, 'Invalid user');
        return;
      }

      ws.userId = user._id.toString();
      ws.send(JSON.stringify({ type: 'CONNECTED', payload: { userId: ws.userId } }));
    } catch (error) {
      ws.close(1008, 'Unauthorized');
    }
  });

  function broadcastTickerUpdate(payload) {
    const frame = JSON.stringify({ type: 'TICKER_UPDATE', payload });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) client.send(frame);
    });
  }

  return { wss, broadcastTickerUpdate };
}

module.exports = setupWebSocket;
