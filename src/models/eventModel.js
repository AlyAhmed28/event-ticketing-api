const mongoose = require("mongoose")

const eventSchema = new mongoose.Schema({

    title : {
        type : String,
        required : [true,'Event title is required'],
        trim : true,
        minLength : [3,'Title must be at least 3 characters'],
        maxLength : [100,'Title cannot exceed 100 characters'],
    },

    description : {
        type : String,
        required : [true,'Event description is required'],
        trim : true,
        minLength : [10,'Description must be at least 10 characters'],
        maxLength : [2000,'Description cannot exceed 2000 characters'],
    },
    category : {
        type : String,
        required : [true,'Event category is required'],
        enum :{
            values:['music','sports','tech','arts','food','business','other'],
            message : "Category must be one of music,sports,tech,arts,food,buisness"
        },
    },

    venue : {
        type: String,
        required : [true,'Venue is required'],
        trim : true,
    },

    date : {
        type : Date,
        required : [true,'Event Date is required'],
        validate : {
            validator : function (value){
                return value > Date.now();
            },
        },
    },

    price : {
        type : Number,
        required : [true,'Price is required'],
        min : [0,'Price cannot be negative'],
    },

    totalTickets : {
        type : Number,
        required : [true,'Total Tickets is required'],
        min : [1,'must be at least 1 total tickets'],
    },

    availableTickets : {
        type : Number,
        min: [0,'Available Tickets cannot be negative'],
    },

    banner : {
        type : String,
        default : null,
    },

    organizer : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User',
        required : [true,'Event must belong to an organizer'],
    },

},{timestamps : true});



eventSchema.pre('save',function(){
    if(this.isNew && this.availableTickets === undefined)
    {
        this.availableTickets = this.totalTickets
    }
});

eventSchema.index({category: 1 , date : 1});

const Event = mongoose.model('Event',eventSchema);

module.exports = Event;