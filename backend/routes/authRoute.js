const express = require("express");
const router = express.Router();

const {
  registerUser,
  loginUser,
  bootstrapAdmin,
  registerStaff,
} = require("../controllers/authController");
const requireAuth = require("../middleware/requireAuth");
const requireRole = require("../middleware/requireRole");

// Public registration can only create employee accounts.
router.post("/register", registerUser);
router.post("/login", loginUser);

// Use once to create the first admin, then remove ADMIN_BOOTSTRAP_TOKEN.
router.post("/bootstrap-admin", bootstrapAdmin);

// Admins can provision security and employee accounts.
router.post("/staff", requireAuth, requireRole("admin"), registerStaff);

module.exports = router;
