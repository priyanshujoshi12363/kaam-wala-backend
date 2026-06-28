import { verifyToken } from "../utils/token.js";
import User from "../models/User.js";
import Worker from "../models/Worker.js";

export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: "Not authorized — no token" });
    }

    const decoded = verifyToken(token);
    req.auth = decoded;

    if (decoded.role === "customer") {
      req.user = await User.findById(decoded.id);
      if (!req.user) return res.status(401).json({ message: "Customer not found" });
    } else if (decoded.role === "worker") {
      req.worker = await Worker.findById(decoded.id);
      if (!req.worker) return res.status(401).json({ message: "Worker not found" });
    }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Not authorized — invalid token" });
  }
};

export const restrictTo = (role) => (req, res, next) => {
  if (req.auth?.role !== role) {
    return res.status(403).json({ message: `Forbidden — ${role} access only` });
  }
  next();
};

export const customerOnly = restrictTo("customer");
export const workerOnly = restrictTo("worker");
