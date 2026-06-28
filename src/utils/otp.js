import crypto from "crypto";

export const generateOtp = (length = 4) => {
  let otp = "";
  for (let i = 0; i < length; i++) otp += crypto.randomInt(0, 10);
  return otp;
};
