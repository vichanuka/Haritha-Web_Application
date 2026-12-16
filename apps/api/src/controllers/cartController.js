import { UserModel as userModel } from "../modules/users/user.model.js";
import { PlantModel as plantModel } from "../modules/catalog/plant.model.js";

// Cart quantities are changed with single atomic database updates ($inc),
// so two quick clicks can never overwrite each other.
// itemId is validated as an ObjectId, so it is safe to use in the field path.

// add items to user cart
const addToCart = async (req,res)=>{
    const { itemId } = req.body;
    const plantExists = await plantModel.exists({ _id: itemId });
    if (!plantExists) {
        return res.status(404).json({ success: false, message: "This plant is no longer available" });
    }
    const result = await userModel.updateOne(
        { _id: req.user.id },
        { $inc: { [`cartData.${itemId}`]: 1 } },
    );
    if (result.matchedCount === 0) {
        return res.status(401).json({ success: false, message: "Please log in" });
    }
    res.json({ success: true, message: "Added To Cart" });
}

//remove items from user cart
const removeFromCart = async (req,res)=>{
    const { itemId } = req.body;
    const path = `cartData.${itemId}`;
    // Decrease only if the quantity is above 0, then drop the entry when it reaches 0.
    await userModel.updateOne({ _id: req.user.id, [path]: { $gt: 0 } }, { $inc: { [path]: -1 } });
    await userModel.updateOne({ _id: req.user.id, [path]: { $lte: 0 } }, { $unset: { [path]: "" } });
    res.json({ success: true, message: "Removed From Cart" });
}

//fetch cart data
const getCart = async (req, res)=>{
    const user = await userModel.findById(req.user.id).select("cartData").lean();
    if (!user) {
        return res.status(401).json({ success: false, message: "Please log in" });
    }
    res.json({ success: true, cartData: user.cartData || {} });
}

export {addToCart,removeFromCart,getCart};
