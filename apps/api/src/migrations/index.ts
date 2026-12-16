// Data migrations: bring documents saved by older versions up to the current
// model. Every step only fills in what is missing, so running them again is
// safe. Run with: npm run migrate (dry run) / npm run migrate -- --apply
import type { mongo } from "mongoose";
import { DELIVERY_FEE_LKR, PLANT_CATEGORIES } from "@haritha/shared/constants";
import { uniqueSlug } from "../core/slug.js";
import { CategoryModel } from "../modules/catalog/category.model.js";
import { PlantModel } from "../modules/catalog/plant.model.js";
import { formatOrderNumber, OrderModel } from "../modules/orders/order.model.js";
import { SETTINGS_ID } from "../modules/settings/settings.model.js";
import { UserModel } from "../modules/users/user.model.js";

type Db = mongo.Db;

export interface MigrationContext {
  db: Db;
  /** false = dry run: only count what would change */
  apply: boolean;
}

export interface Migration {
  id: string;
  description: string;
  /** Returns one line per kind of change, e.g. "12 plants need a slug" */
  run: (ctx: MigrationContext) => Promise<string[]>;
}

const missing = (field: string) => ({ [field]: { $exists: false } });
/** createdAt/updatedAt from the ObjectId, which holds the creation time */
const timestampsFromId = [
  { $set: { createdAt: { $toDate: "$_id" }, updatedAt: { $toDate: "$_id" } } },
];

const categories: Migration = {
  id: "001-categories",
  description: "Create the categories collection",
  run: async ({ db, apply }) => {
    const collection = db.collection("categories");
    const usedByPlants = (await db.collection("plants").distinct("category")).filter(
      (c): c is string =>
        typeof c === "string" && c !== "" && !(PLANT_CATEGORIES as readonly string[]).includes(c),
    );
    const names = [...PLANT_CATEGORIES, ...usedByPlants];
    const existing = new Set(await collection.distinct("name"));
    const toAdd = names.filter((n) => !existing.has(n));

    if (apply) {
      const taken = new Set<string>(await collection.distinct("slug"));
      const now = new Date();
      for (const name of toAdd) {
        const slug = await uniqueSlug(name, (s) => collection.findOne({ slug: s }), taken);
        taken.add(slug);
        await collection.insertOne({
          name,
          slug,
          sortOrder: names.indexOf(name),
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    return [`${toAdd.length} categories to add${toAdd.length ? `: ${toAdd.join(", ")}` : ""}`];
  },
};

const plantFields: Migration = {
  id: "002-plant-fields",
  description: "Plants: slug, images, stock, isActive, timestamps",
  run: async ({ db, apply }) => {
    const plants = db.collection("plants");
    const noSlug = await plants
      .find({ slug: { $not: { $type: "string" } } })
      .sort({ _id: 1 })
      .project<{ _id: mongo.ObjectId; name?: string }>({ name: 1 })
      .toArray();
    const counts = {
      images: await plants.countDocuments(missing("images")),
      stock: await plants.countDocuments(missing("stock")),
      isActive: await plants.countDocuments(missing("isActive")),
      createdAt: await plants.countDocuments(missing("createdAt")),
    };

    if (apply) {
      const taken = new Set<string>(await plants.distinct("slug"));
      for (const plant of noSlug) {
        const slug = await uniqueSlug(
          plant.name ?? "plant",
          (s) => plants.findOne({ slug: s }),
          taken,
        );
        taken.add(slug);
        await plants.updateOne({ _id: plant._id }, { $set: { slug } });
      }
      await plants.updateMany(missing("images"), [
        { $set: { images: { $cond: [{ $ifNull: ["$image", false] }, ["$image"], []] } } },
      ]);
      await plants.updateMany(missing("stock"), { $set: { stock: null } });
      await plants.updateMany(missing("isActive"), { $set: { isActive: true } });
      await plants.updateMany(missing("createdAt"), timestampsFromId);
    }
    return [
      `${noSlug.length} plants need a slug`,
      `${counts.images} need images, ${counts.stock} stock, ${counts.isActive} isActive, ${counts.createdAt} timestamps`,
    ];
  },
};

const orderFields: Migration = {
  id: "003-order-fields",
  description: "Orders: orderNumber, subtotal, deliveryFee, statusHistory, timestamps",
  run: async ({ db, apply }) => {
    const orders = db.collection("orders");
    const counters = db.collection<{ _id: string; seq: number }>("counters");
    const noNumber = await orders
      .find({ orderNumber: { $not: { $type: "string" } } })
      .sort({ date: 1, _id: 1 })
      .project<{ _id: mongo.ObjectId }>({ _id: 1 })
      .toArray();
    const counts = {
      totals: await orders.countDocuments(missing("subtotal")),
      history: await orders.countDocuments(missing("statusHistory")),
      createdAt: await orders.countDocuments(missing("createdAt")),
    };

    if (apply) {
      // Oldest first. The same counter as new orders, so numbers never clash.
      for (const order of noNumber) {
        const counter = await counters.findOneAndUpdate(
          { _id: "order" },
          { $inc: { seq: 1 } },
          { upsert: true, returnDocument: "after" },
        );
        await orders.updateOne(
          { _id: order._id, orderNumber: { $not: { $type: "string" } } },
          { $set: { orderNumber: formatOrderNumber(counter!.seq) } },
        );
      }
      // subtotal = sum of the item lines; deliveryFee = whatever the total charged on top
      await orders.updateMany(missing("subtotal"), [
        {
          $set: {
            subtotal: {
              $sum: {
                $map: {
                  input: { $ifNull: ["$items", []] },
                  in: {
                    $multiply: [
                      { $toDouble: { $ifNull: ["$$this.price", 0] } },
                      { $toDouble: { $ifNull: ["$$this.quantity", 0] } },
                    ],
                  },
                },
              },
            },
          },
        },
        { $set: { deliveryFee: { $max: [0, { $subtract: ["$amount", "$subtotal"] }] } } },
      ]);
      await orders.updateMany(missing("statusHistory"), [
        {
          $set: {
            statusHistory: [
              {
                status: { $ifNull: ["$status", "Order Processing"] },
                at: { $ifNull: ["$date", { $toDate: "$_id" }] },
              },
            ],
          },
        },
      ]);
      await orders.updateMany(missing("createdAt"), [
        {
          $set: {
            createdAt: { $ifNull: ["$date", { $toDate: "$_id" }] },
            updatedAt: { $ifNull: ["$date", { $toDate: "$_id" }] },
          },
        },
      ]);
    }
    return [
      `${noNumber.length} orders need an order number`,
      `${counts.totals} need subtotal/deliveryFee, ${counts.history} statusHistory, ${counts.createdAt} timestamps`,
    ];
  },
};

const userFields: Migration = {
  id: "004-user-fields",
  description: "Users: addresses, timestamps",
  run: async ({ db, apply }) => {
    const users = db.collection("users");
    const counts = {
      addresses: await users.countDocuments(missing("addresses")),
      createdAt: await users.countDocuments(missing("createdAt")),
    };
    if (apply) {
      await users.updateMany(missing("addresses"), { $set: { addresses: [] } });
      await users.updateMany(missing("createdAt"), timestampsFromId);
    }
    return [`${counts.addresses} users need addresses, ${counts.createdAt} timestamps`];
  },
};

const settings: Migration = {
  id: "005-settings",
  description: "Create the store settings document",
  run: async ({ db, apply }) => {
    const collection = db.collection<{ _id: string }>("settings");
    const exists = (await collection.countDocuments({ _id: SETTINGS_ID })) > 0;
    if (apply && !exists) {
      await collection.updateOne(
        { _id: SETTINGS_ID },
        { $setOnInsert: { deliveryFeeLkr: DELIVERY_FEE_LKR, updatedAt: new Date() } },
        { upsert: true },
      );
    }
    return [
      exists
        ? "settings already exist"
        : `settings to create (delivery fee Rs ${DELIVERY_FEE_LKR})`,
    ];
  },
};

const indexes: Migration = {
  id: "006-indexes",
  description: "Create the indexes the models declare (unique slugs and order numbers)",
  run: async ({ apply }) => {
    const models = [CategoryModel, PlantModel, OrderModel, UserModel];
    if (apply) await Promise.all(models.map((m) => m.createIndexes()));
    return [`indexes for ${models.map((m) => m.collection.collectionName).join(", ")}`];
  },
};

export const migrations: Migration[] = [
  categories,
  plantFields,
  orderFields,
  userFields,
  settings,
  indexes,
];

/** Runs every migration in order and records when each last ran. */
export const runMigrations = async (
  db: Db,
  apply: boolean,
  log: (line: string) => void = () => {},
): Promise<void> => {
  const history = db.collection<{ _id: string; lastRunAt: Date }>("migrations");
  for (const migration of migrations) {
    const before = await history.findOne({ _id: migration.id });
    log(
      `${migration.id}  ${migration.description}${before ? `  (last run ${before.lastRunAt.toISOString()})` : ""}`,
    );
    for (const line of await migration.run({ db, apply })) log(`    ${line}`);
    if (apply)
      await history.updateOne(
        { _id: migration.id },
        { $set: { lastRunAt: new Date() } },
        { upsert: true },
      );
  }
};
