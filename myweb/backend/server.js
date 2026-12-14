import 'dotenv/config'
import { env } from "./config/env.js"
import express from "express"
import cors from "cors"
import { connectDB } from "./config/db.js"
import plantRouter from "./routes/plantRoute.js"
import userRouter from "./routes/userRoute.js";
import cartRouter from "./routes/cartRoute.js";
import orderRouter from "./routes/orderRoute.js";

// app config
const app= express()
const port= env.PORT

//middleware
app.use(express.json())
app.use(cors())

//db connection
connectDB();


//api endpoint
app.use("/api/plant",plantRouter)
app.use("/images",express.static('uploads'))
app.use("/api/user",userRouter)
app.use("/api/cart",cartRouter)
app.use("/api/order",orderRouter)


app.get("/",(req,res)=>{
    res.send("API Working")

})

app.listen(port,()=>{
    console.log(`Server Started on http://localhost:${port}`)
})





