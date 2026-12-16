import orderModel from "../models/orderModel.js";
import { UserModel as userModel } from "../modules/users/user.model.js";
import { PlantModel as plantModel } from "../modules/catalog/plant.model.js";
import Stripe from "stripe"
import { env } from "../core/env.js"
import { DELIVERY_FEE_LKR, STRIPE_MIN_USD_CENTS, lkrToUsdCents } from "../utils/currency.js";

const stripe = new Stripe(env.STRIPE_SECRET_KEY)


//placing user order from frontend
const placeOrder = async(req,res)=>{
    

    const frontend_url = env.FRONTEND_URL;

    try {
        // 1. The body was checked by placeOrderSchema: only plant ids and
        //    quantities are kept. Prices sent by the browser are dropped.
        const requested = req.body.items;

        // 2. Look up the real LKR prices in the database.
        const plants = await plantModel.find({ _id: { $in: requested.map((i) => i._id) } });
        const plantsById = new Map(plants.map((p) => [p._id.toString(), p]));
        const orderItems = [];
        for (const item of requested) {
            const plant = plantsById.get(String(item._id));
            if (!plant) {
                return res.status(400).json({success:false,message:"Some items in your cart are no longer available"});
            }
            orderItems.push({
                _id: plant._id,
                name: plant.name,
                image: plant.image,
                price: plant.price,          // LKR
                quantity: item.quantity
            });
        }

        // 3. Calculate the total in LKR on the server.
        const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
        const amount = subtotal + DELIVERY_FEE_LKR;

        // 4. Convert each line to USD cents for Stripe.
        const line_items = orderItems.map((item)=>({
            price_data:{
                currency:"usd",
                product_data:{
                    name:item.name,
                    description:`Rs ${item.price} each`
                },
                unit_amount:lkrToUsdCents(item.price)
            },
            quantity:item.quantity
        }))

        line_items.push({
            price_data:{
                currency:"usd",
                product_data:{
                    name:"Delivery Charges",
                    description:`Rs ${DELIVERY_FEE_LKR}`
                },
                unit_amount:lkrToUsdCents(DELIVERY_FEE_LKR)
            },
            quantity:1
        })

        const chargedUsdCents = line_items.reduce(
            (sum, l) => sum + l.price_data.unit_amount * l.quantity, 0);
        if (chargedUsdCents < STRIPE_MIN_USD_CENTS) {
            return res.status(400).json({success:false,message:"Order total is below the minimum payment amount"});
        }

        const newOrder = new orderModel({
            userId:req.user.id,
            items:orderItems,
            amount,                                  // LKR, calculated above
            address:req.body.address,
            exchangeRate: env.LKR_PER_USD,           // LKR per 1 USD used for this order
            chargedUsd: chargedUsdCents / 100        // what Stripe charges
        })
        await newOrder.save();
        await userModel.findByIdAndUpdate(req.user.id,{cartData:{}})


        const session = await stripe.checkout.sessions.create({
            line_items:line_items,
            mode:'payment',
            success_url:`${frontend_url}/verify?success=true&orderId=${newOrder._id}`,
            cancel_url:`${frontend_url}/verify?success=false&orderId=${newOrder._id}`,

        })
        res.json({success:true,success_url:session.url})


    } catch (error) {
         console.error(error)
         res.status(500).json({success:false,message:"Could not start the payment. Please try again."})
    }
}

const verifyOrder = async (req,res) => {
    const { orderId,success} = req.body ;
    try {
        if (success=="true") {
            await orderModel.findByIdAndUpdate(orderId,{payment:true});
            res.json({success:true,message:"Paid"})
        }
        else{
            await orderModel.findByIdAndDelete(orderId);
            res.json({success:false,message:"Not Paid"})
        }
    } catch (error) {
        console.log(error);
        res.json({success:false,message:"Error"})
    }
}

//user orders for frontend
const userOrders = async (req,res) => {
    const orders = await orderModel.find({userId:req.user.id}).sort({date:-1});
    res.json({success:true,data:orders})
}
// listing orders for admin panel
const listOrders = async(req,res) =>{
    const orders = await orderModel.find({}).sort({date:-1});
    res.json({success:true,data:orders})
}

// api for update order status
const updateStatus = async (req,res)=>{
    const order = await orderModel.findByIdAndUpdate(req.body.orderId,{status:req.body.status});
    if (!order) {
        return res.status(404).json({success:false,message:"Order not found"})
    }
    res.json({success:true,message:"Status Updated"})
}
export {placeOrder,verifyOrder,userOrders,listOrders,updateStatus}