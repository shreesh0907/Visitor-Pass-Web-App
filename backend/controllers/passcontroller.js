const crypto = require("crypto");
const Pass = require("../models/passModel");
const Appointment = require("../models/appointmentmodel");
const Check = require("../models/checkmodel");
const QRCode = require("qrcode");

exports.createPass = async (req, res) => {
  const { visitor, appointment, issueDate, expiryDate } = req.body || {};

  if (!visitor || !appointment || !issueDate || !expiryDate) {
    return res.status(400).json({
      success: false,
      error: "Visitor, appointment, issue date and expiry date are required",
    });
  }

  const parsedIssueDate = new Date(issueDate);
  const parsedExpiryDate = new Date(expiryDate);
  if (
    Number.isNaN(parsedIssueDate.getTime()) ||
    Number.isNaN(parsedExpiryDate.getTime()) ||
    parsedExpiryDate <= parsedIssueDate ||
    parsedExpiryDate < new Date()
  ) {
    return res.status(400).json({
      success: false,
      error: "Pass dates are invalid or the expiry date is not after the issue date",
    });
  }

  try {
    const appointmentRecord = await Appointment.findById(appointment);
    if (!appointmentRecord) {
      return res.status(404).json({ success: false, error: "Appointment not found" });
    }
    if (appointmentRecord.visitor.toString() !== visitor) {
      return res.status(400).json({
        success: false,
        error: "The selected visitor does not match the appointment",
      });
    }
    if (appointmentRecord.status !== "approved") {
      return res.status(409).json({
        success: false,
        error: "A pass can only be issued for an approved appointment",
      });
    }

    const passNumber = `PASS-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    const newPass = await Pass.create({
      visitor,
      appointment,
      passNumber,
      issueDate: parsedIssueDate,
      expiryDate: parsedExpiryDate,
      status: "active",
    });

    try {
      newPass.qrcode = await QRCode.toDataURL(newPass._id.toString());
      await newPass.save();
    } catch (error) {
      await Pass.findByIdAndDelete(newPass._id);
      throw error;
    }

    return res.status(201).json({ success: true, data: newPass });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid pass details" });
    }
    console.error("Pass creation failed:", error);
    return res.status(500).json({ success: false, error: "Unable to create pass" });
  }
};

exports.getAllPasses = async (req, res) => {
  try {
    const passes = await Pass.find()
      .populate("visitor")
      .populate("appointment")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: passes });
  } catch (error) {
    console.error("Pass retrieval failed:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve passes" });
  }
};

exports.getPassById = async (req, res) => {
  try {
    const foundPass = await Pass.findById(req.params.id)
      .populate("visitor")
      .populate("appointment");

    if (!foundPass) {
      return res.status(404).json({ success: false, error: "Pass not found" });
    }
    return res.status(200).json({ success: true, data: foundPass });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid pass ID" });
    }
    console.error("Pass retrieval failed:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve pass" });
  }
};

exports.updatePassById = async (req, res) => {
  const { data } = req.body || {};
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return res.status(400).json({ success: false, error: "Provide valid pass fields" });
  }

  const unknownFields = Object.keys(data).filter(
    (field) => !["expiryDate", "status"].includes(field)
  );
  if (unknownFields.length) {
    return res.status(400).json({
      success: false,
      error: "Only expiryDate and revocation status can be updated",
    });
  }

  const updates = {};
  if ("expiryDate" in data) {
    const expiryDate = new Date(data.expiryDate);
    if (Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
      return res.status(400).json({ success: false, error: "Expiry date must be in the future" });
    }
    updates.expiryDate = expiryDate;
  }

  if ("status" in data) {
    if (data.status !== "revoked") {
      return res.status(400).json({ success: false, error: "Passes can only be revoked manually" });
    }
    updates.status = "revoked";
  }

  if (!Object.keys(updates).length) {
    return res.status(400).json({ success: false, error: "No supported pass fields were provided" });
  }

  try {
    const filter = { _id: req.params.id };
    if (updates.status === "revoked" || "expiryDate" in updates) {
      filter.status = "active";
    }

    const updatedPass = await Pass.findOneAndUpdate(filter, updates, {
      new: true,
      runValidators: true,
    }).populate("visitor").populate("appointment");

    if (!updatedPass) {
      return res.status(404).json({
        success: false,
        error: "Pass not found or cannot be changed in its current state",
      });
    }
    return res.status(200).json({ success: true, data: updatedPass });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid pass details" });
    }
    console.error("Pass update failed:", error);
    return res.status(500).json({ success: false, error: "Unable to update pass" });
  }
};

exports.deletePassById = async (req, res) => {
  try {
    const foundPass = await Pass.findById(req.params.id);
    if (!foundPass) {
      return res.status(404).json({ success: false, error: "Pass not found" });
    }

    if (foundPass.status !== "active" || await Check.exists({ pass: foundPass._id })) {
      return res.status(409).json({
        success: false,
        error: "A pass with check-in history or a non-active status cannot be deleted. Revoke active passes instead.",
      });
    }

    const deletedPass = await Pass.findOneAndDelete({
      _id: foundPass._id,
      status: "active",
    });
    if (!deletedPass) {
      return res.status(409).json({ success: false, error: "Pass state changed; please retry" });
    }

    return res.status(200).json({ success: true, data: deletedPass });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid pass ID" });
    }
    console.error("Pass deletion failed:", error);
    return res.status(500).json({ success: false, error: "Unable to delete pass" });
  }
};
