import type { SavedAddressInput } from "@haritha/shared/schemas";
import { HttpError } from "../../core/errors.js";
import { UserModel } from "./user.model.js";

export const MAX_ADDRESSES = 10;

const loadUser = async (userId: string) => {
  const user = await UserModel.findById(userId).select("addresses");
  if (!user) throw new HttpError(401, "Please log in");
  return user;
};

type UserWithAddresses = Awaited<ReturnType<typeof loadUser>>;

/** Exactly one default while any address exists: `id` if given, else keep the current one or use the first. */
const settleDefault = (user: UserWithAddresses, id?: string): void => {
  const list = user.addresses;
  if (list.length === 0) return;
  const target = id ?? list.find((a) => a.isDefault)?._id.toString() ?? list[0]!._id.toString();
  for (const a of list) a.isDefault = a._id.toString() === target;
};

const findAddress = (user: UserWithAddresses, id: string) => {
  const address = user.addresses.find((a) => a._id.toString() === id);
  if (!address) throw new HttpError(404, "Address not found");
  return address;
};

/** The account's addresses, default first. */
export const listAddresses = async (userId: string) => {
  const user = await UserModel.findById(userId).select("addresses").lean();
  if (!user) throw new HttpError(401, "Please log in");
  return [...user.addresses].sort((x, y) => Number(y.isDefault) - Number(x.isDefault));
};

export const addAddress = async (userId: string, input: SavedAddressInput) => {
  const user = await loadUser(userId);
  if (user.addresses.length >= MAX_ADDRESSES) {
    throw new HttpError(400, `You can save up to ${MAX_ADDRESSES} addresses`);
  }
  user.addresses.push({ ...input, isDefault: false } as (typeof user.addresses)[number]);
  const added = user.addresses[user.addresses.length - 1]!;
  settleDefault(user, input.isDefault ? added._id.toString() : undefined);
  await user.save();
  return listAddresses(userId);
};

export const updateAddress = async (userId: string, id: string, input: SavedAddressInput) => {
  const user = await loadUser(userId);
  const address = findAddress(user, id);
  const { isDefault, ...fields } = input;
  Object.assign(address, fields);
  settleDefault(user, isDefault ? id : undefined);
  await user.save();
  return listAddresses(userId);
};

export const removeAddress = async (userId: string, id: string) => {
  const user = await loadUser(userId);
  findAddress(user, id);
  user.addresses = user.addresses.filter((a) => a._id.toString() !== id);
  settleDefault(user);
  await user.save();
  return listAddresses(userId);
};

export const setDefaultAddress = async (userId: string, id: string) => {
  const user = await loadUser(userId);
  findAddress(user, id);
  settleDefault(user, id);
  await user.save();
  return listAddresses(userId);
};
