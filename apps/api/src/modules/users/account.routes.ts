import { Router, type Request } from "express";
import { z } from "zod";
import { objectId, savedAddressSchema } from "@haritha/shared/schemas";
import { HttpError } from "../../core/errors.js";
import { validate } from "../../core/middleware/validate.js";
import { requireAuth } from "../auth/auth.middleware.js";
import * as addresses from "./address.service.js";

// The signed-in customer's own account data (address book).
export const accountRouter = Router();
accountRouter.use(requireAuth);

const userId = (req: Request): string => req.user!.id;
const addressId = (req: Request): string => {
  const parsed = objectId.safeParse(req.params.id);
  if (!parsed.success) throw new HttpError(400, "Invalid id");
  return parsed.data;
};

accountRouter.get("/addresses", async (req, res) => {
  res.json({ success: true, data: await addresses.listAddresses(userId(req)) });
});

accountRouter.post("/addresses", validate(savedAddressSchema), async (req, res) => {
  res.status(201).json({ success: true, data: await addresses.addAddress(userId(req), req.body) });
});

accountRouter.put("/addresses/:id", validate(savedAddressSchema), async (req, res) => {
  const data = await addresses.updateAddress(userId(req), addressId(req), req.body);
  res.json({ success: true, data });
});

accountRouter.delete("/addresses/:id", async (req, res) => {
  res.json({ success: true, data: await addresses.removeAddress(userId(req), addressId(req)) });
});

accountRouter.post("/addresses/:id/default", validate(z.object({})), async (req, res) => {
  res.json({ success: true, data: await addresses.setDefaultAddress(userId(req), addressId(req)) });
});
