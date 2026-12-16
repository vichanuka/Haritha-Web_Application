// Loads the starter plant catalogue into the database.
//
//   npm run seed           add plants, only if the plants collection is empty
//   npm run seed -- --reset  delete ALL plants first, then add the starter set
//
// Only the plants collection is touched. Users, carts and orders are left alone.
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { uniqueSlug } from "../src/core/slug.js";
import { PlantModel, type Plant } from "../src/modules/catalog/plant.model.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const imagesDir = path.join(here, "images");
const uploadsDir = path.join(here, "..", "uploads");
const reset = process.argv.includes("--reset");

const mongoUri = process.env.MONGO_URI;
if (!mongoUri) {
  console.error("MONGO_URI is not set. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const plants: Pick<Plant, "name" | "description" | "price" | "image" | "category">[] = JSON.parse(
  fs.readFileSync(path.join(here, "plants.json"), "utf8"),
);

const main = async () => {
  await mongoose.connect(mongoUri);
  console.log(`Connected to database "${mongoose.connection.db?.databaseName}"`);

  const existing = await PlantModel.countDocuments();
  if (existing > 0 && !reset) {
    console.log(`The plants collection already has ${existing} plants. Nothing was changed.`);
    console.log("To replace them with the starter set, run: npm run seed -- --reset");
    return;
  }
  if (reset && existing > 0) {
    await PlantModel.deleteMany({});
    console.log(`Deleted ${existing} existing plants.`);
  }

  // Copy images into uploads/ with a "seed-" prefix so they never clash
  // with files uploaded through the admin panel.
  fs.mkdirSync(uploadsDir, { recursive: true });
  const slugs = new Set<string>(); // two seed plants share a name
  const docs = [];
  for (const plant of plants) {
    const fileName = `seed-${plant.image}`;
    fs.copyFileSync(path.join(imagesDir, plant.image), path.join(uploadsDir, fileName));
    const slug = await uniqueSlug(plant.name, (s) => PlantModel.exists({ slug: s }), slugs);
    slugs.add(slug);
    docs.push({ ...plant, slug, image: fileName, images: [fileName] });
  }

  await PlantModel.insertMany(docs);
  console.log(`Added ${docs.length} plants and copied their images to uploads/.`);
};

main()
  .catch((error: unknown) => {
    console.error("Seeding failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
