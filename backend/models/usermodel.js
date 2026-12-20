const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const validator = require("validator");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    // Never include password hashes in normal queries or populated API responses.
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["admin", "security", "employee"],
      required: true,
    },
  },
  { timestamps: true }
);

userSchema.statics.register = async function (name, email, password, role = "employee") {
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    throw new Error("Name, email and password are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!validator.isEmail(normalizedEmail)) {
    throw new Error("Email is not valid");
  }
  if (!validator.isStrongPassword(password)) {
    throw new Error("Please enter a stronger password");
  }
  if (!["admin", "security", "employee"].includes(role)) {
    throw new Error("Invalid user role");
  }

  const hash = await bcrypt.hash(password, 10);
  try {
    return await this.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hash,
      role,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new Error("A user with this email already exists");
    }
    throw error;
  }
};

userSchema.statics.login = async function (email, password) {
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    throw new Error("Email and password are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!validator.isEmail(normalizedEmail)) {
    throw new Error("Invalid email or password");
  }

  // Password is select:false globally, so authentication must explicitly request it.
  const user = await this.findOne({ email: normalizedEmail }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new Error("Invalid email or password");
  }

  return user;
};

module.exports = mongoose.model("user", userSchema);
