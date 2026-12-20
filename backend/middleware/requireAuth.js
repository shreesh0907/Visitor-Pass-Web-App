const jwt = require("jsonwebtoken");
const User = require("../models/usermodel");

const requireAuth = async (req, res, next) => {
  const authorization = req.headers.authorization || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({ error: "A valid Bearer token is required" });
  }

  if (!process.env.SECRET) {
    return res.status(500).json({ error: "Authentication is not configured" });
  }

  try {
    const decoded = jwt.verify(match[1], process.env.SECRET);
    const user = await User.findById(decoded._id).select("_id role email");

    if (!user) {
      return res.status(401).json({ error: "Account no longer exists" });
    }

    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired authentication token" });
  }
};

module.exports = requireAuth;
