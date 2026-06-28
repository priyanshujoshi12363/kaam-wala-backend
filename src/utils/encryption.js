import crypto from "crypto";

const ALGO = "aes-256-gcm";
const IV_LENGTH = 12;

const getKey = () => {
  const hex = process.env.ENCRYPTION_KEY || "";
  if (hex.length !== 64) {
    throw new Error(
      "ENCRYPTION_KEY must be 64 hex chars (32 bytes). Generate one with:\n" +
        '  node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
    );
  }
  return Buffer.from(hex, "hex");
};

export const encrypt = (plain) => {
  if (plain === undefined || plain === null || plain === "") return plain;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGO, getKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(String(plain), "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
};

export const decrypt = (bundle) => {
  if (!bundle || typeof bundle !== "string" || !bundle.includes(":")) return bundle;
  const [ivHex, tagHex, dataHex] = bundle.split(":");
  const decipher = crypto.createDecipheriv(ALGO, getKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
};

export const hashFingerprint = (value) =>
  crypto.createHmac("sha256", getKey()).update(String(value)).digest("hex");
