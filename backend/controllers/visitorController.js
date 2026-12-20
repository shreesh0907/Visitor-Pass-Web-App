const mongoose = require("mongoose");
const Visitor = require("../models/visitormodel");
const Appointment = require("../models/appointmentmodel");
const Pass = require("../models/passModel");

const editableFields = ["name", "email", "phone", "photo", "company", "purpose"];

const pickVisitorFields = (data) =>
  Object.fromEntries(
    Object.entries(data).filter(([key]) => editableFields.includes(key))
  );

exports.createVisitor = async (req, res) => {
  const data = req.body || {};
  const visitorData = pickVisitorFields(data);

  if (editableFields.some((field) =>
    typeof visitorData[field] !== "string" || !visitorData[field].trim()
  )) {
    return res.status(400).json({
      success: false,
      error: "Name, email, phone, photo URL, company and purpose are required",
    });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(visitorData.email.trim())) {
    return res.status(400).json({ success: false, error: "Email is not valid" });
  }

  try {
    const created = await Visitor.create(
      Object.fromEntries(
        Object.entries(visitorData).map(([key, value]) => [key, value.trim()])
      )
    );
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    if (error.name === "ValidationError" || error.code === 11000) {
      return res.status(400).json({ success: false, error: "Invalid visitor details" });
    }
    console.error("Visitor creation failed:", error);
    return res.status(500).json({ success: false, error: "Unable to create visitor" });
  }
};

exports.getAllVisitors = async (req, res) => {
  try {
    const projection = req.user.role === "employee"
      ? "_id name email company"
      : undefined;
    const visitors = await Visitor.find({}, projection).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: visitors });
  } catch (error) {
    console.error("Visitor retrieval failed:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve visitors" });
  }
};

exports.getVisitorById = async (req, res) => {
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) {
      return res.status(404).json({ success: false, error: "Visitor not found" });
    }
    return res.status(200).json({ success: true, data: visitor });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid visitor ID" });
    }
    console.error("Visitor retrieval failed:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve visitor" });
  }
};

exports.updateVisitorById = async (req, res) => {
  const { data } = req.body || {};
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return res.status(400).json({ success: false, error: "Provide valid visitor fields" });
  }

  const updates = pickVisitorFields(data);
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      success: false,
      error: "No supported visitor fields were provided",
    });
  }

  for (const [key, value] of Object.entries(updates)) {
    if (typeof value !== "string" || !value.trim()) {
      return res.status(400).json({
        success: false,
        error: `${key} cannot be empty`,
      });
    }
    updates[key] = value.trim();
  }

  if (updates.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
    return res.status(400).json({ success: false, error: "Email is not valid" });
  }

  try {
    const updated = await Visitor.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ success: false, error: "Visitor not found" });
    }
    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid visitor details" });
    }
    console.error("Visitor update failed:", error);
    return res.status(500).json({ success: false, error: "Unable to update visitor" });
  }
};

exports.deleteVisitorById = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, error: "Invalid visitor ID" });
  }

  try {
    const visitor = await Visitor.findById(id).select("_id");
    if (!visitor) {
      return res.status(404).json({ success: false, error: "Visitor not found" });
    }

    const [hasAppointments, hasPasses] = await Promise.all([
      Appointment.exists({ visitor: id }),
      Pass.exists({ visitor: id }),
    ]);

    if (hasAppointments || hasPasses) {
      return res.status(409).json({
        success: false,
        error: "This visitor has appointment or pass history and cannot be deleted.",
      });
    }

    const deleted = await Visitor.findOneAndDelete({ _id: id });
    if (!deleted) {
      return res.status(409).json({ success: false, error: "Visitor changed; please retry" });
    }

    return res.status(200).json({
      success: true,
      message: "Visitor deleted successfully",
    });
  } catch (error) {
    console.error("Visitor deletion failed:", error);
    return res.status(500).json({ success: false, error: "Unable to delete visitor" });
  }
};
