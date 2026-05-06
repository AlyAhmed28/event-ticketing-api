require ('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const connectDB = require('./config/db');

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

})

const PORT = process.env.PORT || 5000;

app.listen(PORT,()=> console.log(`Server is running in ${process.env.NODE_ENV} mode on port ${PORT}`));