const crypto = require("crypto");
const User = require("../models/usermodel");
const jwt = require("jsonwebtoken");

const createToken = (id) => {
  if (!process.env.SECRET) {
    throw new Error("Authentication secret is not configured");
  }
  return jwt.sign({ _id: id }, process.env.SECRET, { expiresIn: "3d" });
};

const sendAuthResponse = (res, user, message, statusCode = 200) => {
  return res.status(statusCode).json({
    message,
    _id: user._id,
    email: user.email,
    role: user.role,
    token: createToken(user._id),
  });
};

// Public self-registration always creates an employee account.
// The client is never allowed to choose its own privilege level.
exports.registerUser = async (req, res) => {
  const { name, email, password } = req.body || {};
  try {
    const user = await User.register(name, email, password, "employee");
    return sendAuthResponse(res, user, "You are successfully registered", 201);
  } catch (error) {
    const status = /already exists/i.test(error.message) ? 409 : 400;
    return res.status(status).json({ error: error.message });
  }
};

// First-admin bootstrap is protected by a one-time operator-supplied secret.
// Remove ADMIN_BOOTSTRAP_TOKEN from the server environment after use.
exports.bootstrapAdmin = async (req, res) => {
  const expectedToken = process.env.ADMIN_BOOTSTRAP_TOKEN || "";
  const providedToken = req.get("x-admin-bootstrap-token") || "";

  if (!expectedToken) {
    return res.status(503).json({ error: "Admin bootstrap is not configured" });
  }

  const expected = Buffer.from(expectedToken);
  const provided = Buffer.from(providedToken);
  if (expected.length !== provided.length || !crypto.timingSafeEqual(expected, provided)) {
    return res.status(401).json({ error: "Invalid bootstrap credentials" });
  }

  try {
    if (await User.exists({ role: "admin" })) {
      return res.status(409).json({ error: "An admin account already exists" });
    }

    const { name, email, password } = req.body || {};
    const admin = await User.register(name, email, password, "admin");
    return sendAuthResponse(res, admin, "Initial admin account created", 201);
  } catch (error) {
    const status = /already exists/i.test(error.message) ? 409 : 400;
    return res.status(status).json({ error: error.message });
  }
};

// Only an authenticated admin can create security or employee accounts.
exports.registerStaff = async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!["security", "employee"].includes(role)) {
    return res.status(400).json({ error: "Staff role must be security or employee" });
  }

  try {
    const user = await User.register(name, email, password, role);
    return res.status(201).json({
      message: "Staff account created successfully",
      data: { _id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    const status = /already exists/i.test(error.message) ? 409 : 400;
    return res.status(status).json({ error: error.message });
  }
};

exports.loginUser = async (req, res) => {
  const { email, password } = req.body || {};
  try {
    const user = await User.login(email, password);
    return sendAuthResponse(res, user, "You are successfully logged in");
  } catch (error) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
};
