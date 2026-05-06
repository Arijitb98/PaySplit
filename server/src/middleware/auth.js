const jwtUtils = require("../utils/jwt");
const User = require("../models/User");

async function authMiddleware(req, res, next) {
  const isProd = process.env.NODE_ENV === "production";
  const auth = req.headers.authorization;
  if (!auth)
    return res.status(401).json({ error: "Authorization header missing" });
  const [scheme, token] = auth.split(" ");
  if (scheme !== "Bearer" || !token)
    return res.status(401).json({ error: "Invalid auth format" });
  try {
    const payload = jwtUtils.verify(token);
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ error: "User not found" });
    req.user = user;
    next();
  } catch (err) {
    const payload = { error: "Invalid token" };
    if (!isProd) payload.details = err.message;
    return res.status(401).json(payload);
  }
}

module.exports = authMiddleware;
