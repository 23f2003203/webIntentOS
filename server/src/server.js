const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { seedAll } = require('./seed');
const { setIO } = require('./services/socketService');
const app = require('./app');

async function startServer() {
  await connectDB();
  await seedAll();

  const allowedOrigins = env.clientUrl
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Unauthorized socket connection'));
      const decoded = jwt.verify(token, env.jwtSecret);
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }
  });

  setIO(io);

  server.listen(env.port, () => {
    console.log(`[Server] WebIntentOS backend listening on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
