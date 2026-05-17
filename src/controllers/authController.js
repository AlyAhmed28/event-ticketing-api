const jwt = require('jsonwebtoken');
const User = require('../models/userModel')
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');



// Create JWT token from a userID
const signToken = (userID) => {

    return jwt.sign({id:userID},process.env.JWT_SECRET,{expiresIn: process.env.JWT_EXPIRES,});

};

// Format a user Response
const sendAuthResponse = (user,statusCode,res) => {

    const token = signToken(user._id);

    user.password = undefined;

    res.status(statusCode).json({
        status : "Success",
        token,
        data : {user},
    });

};

exports.register = asyncHandler(async (req,res,next) => {

    const {name,email,password,role} = req.body;

    const newUser = await User.create({
        name,
        email,
        password,
        role : role === 'organizer' ? 'organizer' : 'user',
    });

    sendAuthResponse(newUser,201,res);
});

exports.login = asyncHandler(async (req,res,next) => {

    const {email,password} = req.body;

    if(!email || !password)
    {
        return next(new AppError('Please Provide Email and Password',400));
    }

    const user = await User.findOne({email}).select('+password')

    if(!user || !(await user.comparePassword(password) ))
    {
        return next(new AppError('Invalid Email or Password',401))
    }

    sendAuthResponse(user,200,res);
});

exports.getMe = asyncHandler(async (req,res,next) =>{

    res.status(200).json({

        status: 'success',
        data : {user:req.user}
    });
});