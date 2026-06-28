import { asyncHandler } from "../middleware/error.js";
import { notify } from "../services/push.js";

export const registerPushToken = asyncHandler(async (req, res) => {
  const { token, sendWelcome } = req.body;
  if (!token) return res.status(400).json({ message: "token is required" });

  const account = req.user || req.worker;
  if (!account) return res.status(401).json({ message: "Not authorized" });

  if (account.expoPushToken !== token) {
    account.expoPushToken = token;
    await account.save();
  }

  if (sendWelcome) {
    notify.welcome(token, account.name);
  }

  res.json({ message: "Push token registered" });
});

export const removePushToken = asyncHandler(async (req, res) => {
  const account = req.user || req.worker;
  if (account?.expoPushToken) {
    account.expoPushToken = null;
    await account.save();
  }
  res.json({ message: "Push token removed" });
});
