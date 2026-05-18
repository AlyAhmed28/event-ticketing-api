require ('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');

const bookingRoutes = require('./routes/bookingRoutes');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const errorHandler = require('./middlewares/errorHandler');
const AppError = require('./utils/AppError');

// Connect Data base
connectDB();

const app = express();

//Middlewares
app.use(express.json());
app.use(cors());

if(process.env.NODE_ENV === 'development')
{
    app.use(morgan('dev'));
}

app.get('/api/health',(req,res)=>{

    res.status(200).json({
        status: "ok",
        message:"Server is running 🚀 ",
        timeStamp: new Date().toISOString(),
    });
});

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