import type { RequestHandler } from "express";
import { idParam } from "../../core/params.js";
import * as plants from "./plant.service.js";

export const listPlant: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await plants.listPlants() });
};

/** Admin only: every plant, hidden ones included. */
export const listAllPlants: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: await plants.listAllPlants() });
};

/** Admin only. */
export const updatePlant: RequestHandler = async (req, res) => {
  const data = await plants.updatePlant(idParam(req), req.body);
  res.json({ success: true, message: "Plant updated", data });
};

/** Admin only; the body and image are validated by middleware. */
export const addPlant: RequestHandler = async (req, res) => {
  if (!req.file) {
    res.status(400).json({ success: false, message: "Please choose an image" });
    return;
  }
  const data = await plants.createPlant(req.body, req.file);
  res.status(201).json({ success: true, message: "Plant Added", data });
};

/** Admin only. */
export const removePlant: RequestHandler = async (req, res) => {
  if (!(await plants.deletePlant(req.body.id))) {
    res.status(404).json({ success: false, message: "Plant not found" });
    return;
  }
  res.json({ success: true, message: "Plant Removed" });
};
