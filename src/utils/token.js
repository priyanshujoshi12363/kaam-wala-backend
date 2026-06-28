import jwt from "jsonwebtoken";

export const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "30d",
  });

export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);
