import { ORDER_STATUSES } from "@haritha/shared/constants";
import { PlantModel } from "../catalog/plant.model.js";
import { OrderModel } from "../orders/order.model.js";
import { UserModel } from "../users/user.model.js";

/** At or below this many units a tracked plant counts as low on stock */
export const LOW_STOCK = 5;
const DAY = 24 * 60 * 60 * 1000;

/** Figures for the admin dashboard. Revenue counts paid orders only. */
export const getStats = async (now = new Date()) => {
  const since30 = new Date(now.getTime() - 30 * DAY);
  const paid = { payment: true };

  const [revenue, revenue30, byStatus, unpaid, plants, lowStock, customers, recentOrders] =
    await Promise.all([
      OrderModel.aggregate<{ total: number; count: number }>([
        { $match: paid },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      OrderModel.aggregate<{ total: number; count: number }>([
        { $match: { ...paid, date: { $gte: since30 } } },
        { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      OrderModel.aggregate<{ _id: string; count: number }>([
        { $match: paid },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      OrderModel.countDocuments({ payment: false }),
      PlantModel.aggregate<{ total: number; hidden: number; outOfStock: number }>([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            hidden: { $sum: { $cond: [{ $eq: ["$isActive", false] }, 1, 0] } },
            outOfStock: { $sum: { $cond: [{ $eq: ["$stock", 0] }, 1, 0] } },
          },
        },
      ]),
      PlantModel.find({ stock: { $ne: null, $lte: LOW_STOCK }, isActive: { $ne: false } })
        .sort({ stock: 1, name: 1 })
        .limit(8)
        .select("name stock image")
        .lean(),
      UserModel.countDocuments({ role: "customer" }),
      OrderModel.find()
        .sort({ date: -1 })
        .limit(6)
        .select("orderNumber amount status payment date address.firstName address.lastName")
        .lean(),
    ]);

  const statusCounts = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
  return {
    revenue: { total: revenue[0]?.total ?? 0, last30Days: revenue30[0]?.total ?? 0 },
    orders: {
      paid: revenue[0]?.count ?? 0,
      last30Days: revenue30[0]?.count ?? 0,
      unpaid,
      byStatus: Object.fromEntries(ORDER_STATUSES.map((s) => [s, statusCounts[s] ?? 0])),
    },
    plants: {
      total: plants[0]?.total ?? 0,
      hidden: plants[0]?.hidden ?? 0,
      outOfStock: plants[0]?.outOfStock ?? 0,
      lowStock,
    },
    customers,
    recentOrders,
  };
};
