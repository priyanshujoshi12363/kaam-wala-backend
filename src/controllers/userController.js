import { asyncHandler } from "../middleware/error.js";

export const getProfile = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  if (req.body.name) req.user.name = req.body.name;
  if (req.body.email !== undefined) req.user.email = req.body.email;
  await req.user.save();
  res.json({ message: "Profile updated", user: req.user });
});

export const addAddress = asyncHandler(async (req, res) => {
  const { line, location } = req.body;
  if (!line || !location?.coordinates) {
    return res.status(400).json({ message: "line and location.coordinates are required" });
  }
  req.user.addresses.push(req.body);
  await req.user.save();
  res.status(201).json({ message: "Address added", addresses: req.user.addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const addr = req.user.addresses.id(req.params.addressId);
  if (!addr) return res.status(404).json({ message: "Address not found" });
  addr.deleteOne();
  await req.user.save();
  res.json({ message: "Address removed", addresses: req.user.addresses });
});
