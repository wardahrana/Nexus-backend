const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
require('dotenv').config();

const authRoutes = require('./src/routes/authRoutes');
const profileRoutes = require('./src/routes/profileRoutes');
const meetingRoutes = require('./src/routes/meetingRoutes');
const documentRoutes = require('./src/routes/documentRoutes');
const transactionRoutes = require('./src/routes/transactionRoutes');
const otpRoutes = require('./src/routes/otpRoutes');
const { setupSignaling } = require('./src/socket/signalingServer');
const path = require('path');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);
// ─── Swagger Setup ────────────────────────────────────────────────────────────
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Nexus API',
      version: '1.0.0',
      description: 'Business Nexus — Entrepreneur & Investor Platform API',
    },
    servers: [{ url: 'http://localhost:5000' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'], // sari routes automatically scan hongi
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
// ✅ Helmet — secure HTTP headers
app.use(helmet());

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));

// ✅ Rate Limiters
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                  // max 100 requests per IP
  message: { message: 'Too many requests, please try again after 15 minutes' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,                   // max 10 login/signup attempts per IP
  message: { message: 'Too many attempts, please try again after 15 minutes' },
});

// Apply global limiter to all routes
app.use(globalLimiter);

// ⚠️ Webhook BEFORE express.json()
app.use('/api/transactions/webhook', express.raw({ type: 'application/json' }));

app.use(express.json());

// ✅ Auth routes pe strict limiter
app.use('/api/auth', authLimiter, authRoutes);

app.use('/api/profile', profileRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/otp', otpRoutes);
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

setupSignaling(server);

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => console.error(err));