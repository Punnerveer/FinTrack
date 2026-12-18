import { User } from "./models.js";
import { verifyToken, error } from "./utils.js";

export async function auth(req, res, next) {
  try {
    const token = req.cookies?.fintrack_session;
    if (!token) return error(res, 401, "Authentication required");
    const payload = verifyToken(token);
    const user = await User.findById(payload.sub);
    if (!user) return error(res, 401, "Authentication required");
    req.user = user;
    next();
  } catch {
    return error(res, 401, "Authentication required");
  }
}

export function requireOrigin(req, res, next) {
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (!origin) return error(res, 403, "Request origin is not allowed");
  const allowed = [process.env.CLIENT_URL, "http://localhost:5173", "http://localhost:5174"].filter(Boolean);
  if (!allowed.includes(origin)) return error(res, 403, "Request origin is not allowed");
  next();
}
