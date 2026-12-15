import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name:{type:String,required:true},
    email:{type:String,required:true,unique:true},
    password:{type:String,required:true},
    // "customer" for shoppers, "admin" for the admin panel. Promote with: npm run make-admin -- <email>
    role:{type:String,enum:["customer","admin"],default:"customer"},
    cartData:{type:Object,default:{}}
},{minimize:false,timestamps:true})

const userModel = mongoose.models.user || mongoose.model("user",userSchema);
export default userModel;
