const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');


const userSchema = new mongoose.Schema({

    name:{
        type: String,
        require: [true,'Name is required'],
        minLength: [2,'Name must be at least 2 characters'],
        maxLength: [50,'Name cannot exceed 50 characters'],
        trim: true,
    },

    email: {
        type: String,
        require:[true,'Email is required'],
        unique: true,
        lowerCase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },

    password: {
        type: String,
        require: [true,'Password is required'],
        minLength: [8,'Password must be at least 8 characters'],
        select: false,
    },

    role: {
        type: String,
        enum: ['user','organizer'],
        default: 'user',
    },

},{timestamps: true});



userSchema.pre('save',async function () {

    if(!this.isModified('password')) return;

    this.password = await bcrypt.hash(this.password, 12);
    
});


userSchema.methods.comparePassword = async function (plainPassword) {

    return bcrypt.compare(plainPassword,this.password);
    
};

const User = mongoose.model('User',userSchema);


module.exports = User;