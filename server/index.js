require('dotenv').config();
const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const seedWorld = require('./utils/seedWorld');
const createAuthRoutes = require('./routes/authRoutes');
const createGameRoutes = require('./routes/gameRoutes');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(cors());
app.use(express.json());

let onlineUsers = 0;
io.on('connection', (socket) => {
  onlineUsers += 1;
  io.emit('presence:count', onlineUsers);

  socket.on('disconnect', () => {
    onlineUsers = Math.max(0, onlineUsers - 1);
    io.emit('presence:count', onlineUsers);
  });
});

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    dbConnected: mongoose.connection.readyState === 1,
    onlineUsers,
    uptime: Math.floor(process.uptime())
  });
});

app.use('/api/auth', createAuthRoutes(io));
app.use('/api/game', createGameRoutes(io));

const clientDist = path.join(__dirname, '../client/dist');
app.use(express.static(clientDist));
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'));
});

const PORT = process.env.PORT || 3000;

async function startServer() {
  if (process.env.MONGO_URI) {
    try {
      await mongoose.connect(process.env.MONGO_URI);
      console.log('[DB] Connected to MongoDB Atlas');
      await seedWorld();
    } catch (err) {
      console.error('[DB] Connection failed (running fallback mode):', err.message);
    }
  } else {
    console.warn('[DB] MONGO_URI not found - running in fallback memory mode');
  }

  server.listen(PORT, () => {
    console.log(`[Server] Cozy Poly running on port ${PORT}`);
  });
}

startServer();