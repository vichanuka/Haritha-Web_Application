import mongoose from "mongoose"

const orderSchema = new mongoose.Schema({
    userId:{type:String,required:true},
    items:{type:Array,required:true},
    amount:{type:Number,required:true},
    address:{type:Object,required:true},
    status:{type:String,default:"Order Processing"},
    date:{type:Date,default:Date.now},   // function: evaluated per order, not once at startup
    payment:{type:Boolean,default:false},
    exchangeRate:{type:Number},   // LKR per 1 USD at the time of the order
    chargedUsd:{type:Number}      // amount charged through Stripe, in USD
})

const orderModel = mongoose.models.order || mongoose.model("order",orderSchema);

export default orderModel;