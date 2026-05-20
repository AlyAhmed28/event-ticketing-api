require ('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('@exortek/express-mongo-sanitize');
const connectDB = require('./config/db');

const bookingRoutes = require('./routes/bookingRoutes');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const errorHandler = require('./middlewares/errorHandler');
const AppError = require('./utils/AppError');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');

// Connect Data base
connectDB();

const app = express();

// 1. Security headers
app.use(helmet());

//Middlewares
// 4. Body parsers
app.use(express.json({ limit: '10kb' }));      
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

const allowedOrigins = process.env.CLIENT_URL
  ? [process.env.CLIENT_URL]
  : '*';

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// 5. NoSQL injection protection
app.use(mongoSanitize());

if(process.env.NODE_ENV === 'development')
{
    app.use(morgan('dev'));
}

// 6. Global rate limit — applies to all routes
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,                  // 200 requests per IP per window
  message: 'Too many requests from this IP, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', generalLimiter);

// 7. Stricter rate limit on login (protect against brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,                    // 5 login attempts per 15 minutes
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // don't count successful logins
});
app.use('/api/auth/login', loginLimiter)

app.get('/api/health',(req,res)=>{

    res.status(200).json({
        status: "ok",
        message:"Server is running 🚀 ",
        timeStamp: new Date().toISOString(),
    });
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

//API Routes
app.use('/api/auth',authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// 404 Handler
app.use((req,res,next)=>{
    next(new AppError(`Route ${req.originalUrl} not found`,404));
});

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT,()=> console.log(`Server is running in ${process.env.NODE_ENV} mode on port ${PORT}`));

// Handle unhandled promise rejections (e.g., DB connection fails)
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! Shutting down...', err.message);
  server.close(() => process.exit(1));
});