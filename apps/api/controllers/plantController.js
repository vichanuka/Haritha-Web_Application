import fs from "fs";
import path from "path";
import plantModel from "../models/plantModel.js";

// add plant item (admin only; body and image already validated)
const addPlant = async (req,res) =>{
    if (!req.file) {
        return res.status(400).json({ success: false, message: "Please choose an image" });
    }
    const { name, description, price, category } = req.body;
    try {
        await plantModel.create({ name, description, price, category, image: req.file.filename });
    } catch (error) {
        fs.unlink(req.file.path, () => {});
        throw error;
    }
    res.status(201).json({ success: true, message: "Plant Added" });
}

//all plant list
const listPlant = async (req,res) =>{
    const plants = await plantModel.find({});
    res.json({ success: true, data: plants });
}

//remove plant item (admin only)
const removePlant = async (req,res) =>{
    const plant = await plantModel.findByIdAndDelete(req.body.id);
    if (!plant) {
        return res.status(404).json({ success: false, message: "Plant not found" });
    }
    // basename() keeps the delete inside uploads/, whatever is stored in the database
    fs.unlink(path.join("uploads", path.basename(plant.image)), () => {});
    res.json({ success: true, message: "Plant Removed" });
}

export {addPlant,listPlant,removePlant}
