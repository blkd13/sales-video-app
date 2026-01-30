import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { tokenRouter } from './routes/token.js';
import { sessionRouter } from './routes/session.js';
import { errorHandler } from './middleware/errorHandler.js';
import { closeRedis } from './services/redis.js';

const app = express();

// Middleware
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
  })
);
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/token', tokenRouter);
app.use('/api/session', sessionRouter);

// Error handling
app.use(errorHandler);

// Start server
const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`API Server running on port ${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
  console.log(`CORS origins: ${config.corsOrigins.join(', ')}`);
});

// Graceful shutdown
async function shutdown() {
  console.log('\nShutting down gracefully...');
  server.close(async () => {
    await closeRedis();
    console.log('Server closed');
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
