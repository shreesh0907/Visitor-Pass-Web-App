const mongoose = require("mongoose");
const Pass = require("../models/passModel");
const Check = require("../models/checkmodel");

exports.checkIn = async (req, res) => {
  const { passId } = req.body || {};
  if (!mongoose.isValidObjectId(passId)) {
    return res.status(400).json({ success: false, error: "A valid pass ID is required" });
  }

  try {
    const pass = await Pass.findById(passId);
    if (!pass) {
      return res.status(404).json({ success: false, error: "Pass not found" });
    }

    const now = new Date();
    if (pass.expiryDate < now) {
      if (pass.status === "active") {
        pass.status = "expired";
        await pass.save();
      }
      return res.status(410).json({ success: false, error: "This pass has expired" });
    }
    if (pass.issueDate > now) {
      return res.status(409).json({ success: false, error: "This pass is not valid yet" });
    }
    if (pass.status !== "active") {
      return res.status(409).json({
        success: false,
        error: `This pass cannot be checked in while its status is ${pass.status}`,
      });
    }

    const updatedPass = await Pass.findOneAndUpdate(
      { _id: passId, status: "active" },
      { $set: { status: "inside" } },
      { new: true }
    );
    if (!updatedPass) {
      return res.status(409).json({ success: false, error: "Pass state changed; please retry" });
    }

    try {
      const log = await Check.create({
        pass: passId,
        visitor: updatedPass.visitor,
        type: "check-in",
        scannedBy: req.user._id,
      });
      return res.status(200).json({ success: true, data: log });
    } catch (error) {
      if (error.code !== 11000) {
        await Pass.findOneAndUpdate(
          { _id: passId, status: "inside" },
          { $set: { status: "active" } }
        );
      }
      if (error.code === 11000) {
        return res.status(409).json({ success: false, error: "This pass has already been checked in" });
      }
      throw error;
    }
  } catch (error) {
    if (error.name === "CastError" || error.name === "ValidationError") {
      return res.status(400).json({ success: false, error: "Invalid check-in details" });
    }
    console.error("Pass check-in failed:", error);
    return res.status(500).json({ success: false, error: "Unable to check in this pass" });
  }
};

exports.checkOut = async (req, res) => {
  const { passId } = req.body || {};
  if (!mongoose.isValidObjectId(passId)) {
    return res.status(400).json({ success: false, error: "A valid pass ID is required" });
  }

  try {
    const checkInLog = await Check.findOne({ pass: passId, type: "check-in" });
    if (!checkInLog) {
      return res.status(409).json({
        success: false,
        error: "A check-in record is required before checkout",
      });
    }

    const updatedPass = await Pass.findOneAndUpdate(
      { _id: passId, status: "inside" },
      { $set: { status: "completed" } },
      { new: true }
    );

    if (!updatedPass) {
      const foundPass = await Pass.findById(passId);
      if (!foundPass) {
        return res.status(404).json({ success: false, error: "Pass not found" });
      }
      return res.status(409).json({
        success: false,
        error: "Only a visitor with an active check-in can be checked out",
      });
    }

    try {
      const log = await Check.create({
        pass: passId,
        visitor: updatedPass.visitor,
        type: "check-out",
        scannedBy: req.user._id,
      });
      return res.status(200).json({ success: true, data: log });
    } catch (error) {
      if (error.code !== 11000) {
        await Pass.findOneAndUpdate(
          { _id: passId, status: "completed" },
          { $set: { status: "inside" } }
        );
      }
      if (error.code === 11000) {
        return res.status(409).json({ success: false, error: "This pass has already been checked out" });
      }
      throw error;
    }
  } catch (error) {
    if (error.name === "CastError" || error.name === "ValidationError") {
      return res.status(400).json({ success: false, error: "Invalid check-out details" });
    }
    console.error("Pass check-out failed:", error);
    return res.status(500).json({ success: false, error: "Unable to check out this pass" });
  }
};

exports.getLogs = async (req, res) => {
  try {
    const logs = await Check.find()
      .populate("pass")
      .populate("visitor")
      .populate("scannedBy")
      .sort({ time: -1 });
    return res.status(200).json({ success: true, data: logs });
  } catch (error) {
    console.error("Check log retrieval failed:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve check logs" });
  }
};
