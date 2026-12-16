// Gives an existing account admin access to the admin panel.
//   npm run make-admin -- someone@example.com
// Register the account in the storefront first.
import "dotenv/config";
import mongoose from "mongoose";
import { UserModel as userModel } from "../src/modules/users/user.model.js";

const email = (process.argv[2] || "").trim().toLowerCase();
if (!email) {
  console.error("Usage: npm run make-admin -- <email>");
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is not set. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGO_URI);
  const user = await userModel.findOneAndUpdate({ email }, { role: "admin" }, { returnDocument: "after" });
  if (!user) {
    console.error(`No account found for ${email}. Register it in the storefront first.`);
    process.exitCode = 1;
  } else {
    console.log(`${user.email} is now an admin. They can log in to the admin panel.`);
  }
} catch (error) {
  console.error("Failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
