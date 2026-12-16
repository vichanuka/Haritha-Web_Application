import mongoose, { Schema, type Model } from "mongoose";

/** Named sequences (e.g. "order"), incremented atomically. */
interface Counter {
  _id: string;
  seq: number;
}

const counterSchema = new Schema<Counter>({
  _id: { type: String },
  seq: { type: Number, default: 0 },
});

export const CounterModel: Model<Counter> =
  (mongoose.models.counter as Model<Counter> | undefined) ??
  mongoose.model<Counter>("counter", counterSchema);

/** The next number in the sequence: 1, 2, 3... Safe under concurrent calls. */
export const nextSequence = async (name: string): Promise<number> => {
  const counter = await CounterModel.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  return counter!.seq;
};
