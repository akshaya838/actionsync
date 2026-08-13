require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { initSocket } = require('./services/socketService');

connectDB();
const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '2mb' })); // transcripts can be long
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/meetings', require('./routes/meetingRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/action-items', require('./routes/actionItemRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.get('/api/health', (req, res) => res.json({ status: 'ActionSync API is running' }));

app.use(errorHandler);

// Socket.IO shares the same HTTP server as Express (one port, one process) — the
// REST API handles everything that isn't time-sensitive (CRUD, auth, PDF export),
// while the socket layer handles the parts that must update instantly across
// every connected participant: joins/leaves, transcript segments, speaking state,
// and AI insight updates (spec section 11).
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: process.env.CLIENT_URL, credentials: true } });
initSocket(io);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => console.log(`ActionSync server (HTTP + Socket.IO) listening on port ${PORT}`));
