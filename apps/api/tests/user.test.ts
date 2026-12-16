import { describe, it, expect } from "vitest";
import { savedAddressSchema } from "@haritha/shared/schemas";
import { UserModel } from "../src/modules/users/user.model.js";
import { address, createUser } from "./helpers.js";

describe("user address book", () => {
  it("starts empty and stores validated addresses", async () => {
    const user = await createUser();
    expect(user.addresses).toEqual([]);

    const home = savedAddressSchema.parse({ ...address, label: "Home", isDefault: true });
    await UserModel.updateOne({ _id: user._id }, { $push: { addresses: home } });
    const saved = (await UserModel.findById(user._id))!;
    expect(saved.addresses).toHaveLength(1);
    expect(saved.addresses[0]).toMatchObject({ label: "Home", city: "Colombo", isDefault: true });
  });

  it("rejects an incomplete address", () => {
    expect(savedAddressSchema.safeParse({ label: "Home" }).success).toBe(false);
  });
});
