const mongoose = require("mongoose");
const Appointment = require("../models/appointmentmodel");
const Visitor = require("../models/visitormodel");
const Pass = require("../models/passModel");

const populateAppointment = (query) =>
  query.populate("visitor").populate({
    path: "host",
    select: "name email role",
  });

exports.createAppointment = async (req, res) => {
  const { visitor, visitDate, purpose } = req.body || {};

  if (!visitor || !visitDate || typeof purpose !== "string" || !purpose.trim()) {
    return res.status(400).json({
      success: false,
      error: "Visitor, visit date and purpose are required",
    });
  }

  if (!mongoose.isValidObjectId(visitor)) {
    return res.status(400).json({ success: false, error: "Invalid visitor ID" });
  }

  const parsedVisitDate = new Date(visitDate);
  if (Number.isNaN(parsedVisitDate.getTime())) {
    return res.status(400).json({ success: false, error: "Visit date is invalid" });
  }

  try {
    const visitorExists = await Visitor.exists({ _id: visitor });
    if (!visitorExists) {
      return res.status(404).json({ success: false, error: "Visitor not found" });
    }

    // Host identity and initial status are assigned by the server, never the client.
    const created = await Appointment.create({
      visitor,
      host: req.user._id,
      visitDate: parsedVisitDate,
      purpose: purpose.trim(),
      status: "pending",
    });

    const populated = await populateAppointment(Appointment.findById(created._id));
    return res.status(201).json({ success: true, data: populated });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid appointment details" });
    }
    console.error("Appointment creation failed:", error);
    return res.status(500).json({ success: false, error: "Unable to create appointment" });
  }
};

exports.getAllAppointments = async (req, res) => {
  try {
    const filter = req.user.role === "employee" ? { host: req.user._id } : {};
    const appointments = await populateAppointment(Appointment.find(filter))
      .sort({ visitDate: 1 });

    return res.status(200).json({ success: true, data: appointments });
  } catch (error) {
    console.error("Appointment retrieval failed:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve appointments" });
  }
};

exports.getAppointmentById = async (req, res) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role === "employee") filter.host = req.user._id;

    const appointment = await populateAppointment(Appointment.findOne(filter));

    if (!appointment) {
      return res.status(404).json({ success: false, error: "Appointment not found" });
    }

    return res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid appointment ID" });
    }
    console.error("Appointment retrieval failed:", error);
    return res.status(500).json({ success: false, error: "Unable to retrieve appointment" });
  }
};

exports.updateAppointmentById = async (req, res) => {
  const { data } = req.body || {};
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return res.status(400).json({ success: false, error: "Provide valid appointment fields" });
  }

  const allowedFields = req.user.role === "admin"
    ? ["visitDate", "purpose", "status"]
    : ["visitDate", "purpose"];
  const updates = Object.fromEntries(
    Object.entries(data).filter(([key]) => allowedFields.includes(key))
  );

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      success: false,
      error: req.user.role === "admin"
        ? "Only visitDate, purpose and status can be updated"
        : "Employees may only update visitDate and purpose",
    });
  }

  if ("purpose" in updates) {
    if (typeof updates.purpose !== "string" || !updates.purpose.trim()) {
      return res.status(400).json({ success: false, error: "Purpose cannot be empty" });
    }
    updates.purpose = updates.purpose.trim();
  }

  if ("visitDate" in updates) {
    updates.visitDate = new Date(updates.visitDate);
    if (Number.isNaN(updates.visitDate.getTime())) {
      return res.status(400).json({ success: false, error: "Visit date is invalid" });
    }
  }

  try {
    const filter = { _id: req.params.id };
    if (req.user.role === "employee") filter.host = req.user._id;

    if ("status" in updates) {
      const existingPass = await Pass.exists({ appointment: req.params.id });
      if (existingPass) {
        return res.status(409).json({
          success: false,
          error: "Appointment status cannot change after a pass has been issued.",
        });
      }
    }

    const updated = await populateAppointment(
      Appointment.findOneAndUpdate(filter, updates, {
        new: true,
        runValidators: true,
      })
    );

    if (!updated) {
      return res.status(404).json({ success: false, error: "Appointment not found" });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({ success: false, error: "Invalid appointment details" });
    }
    console.error("Appointment update failed:", error);
    return res.status(500).json({ success: false, error: "Unable to update appointment" });
  }
};

exports.deleteAppointmentById = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, error: "Invalid appointment ID" });
  }

  try {
    const existingPass = await Pass.exists({ appointment: id });
    if (existingPass) {
      return res.status(409).json({
        success: false,
        error: "This appointment has a visitor pass and cannot be deleted.",
      });
    }

    const deleted = await Appointment.findOneAndDelete({ _id: id });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Appointment not found" });
    }
    return res.status(200).json({
      success: true,
      message: "Appointment deleted successfully",
      data: deleted,
    });
  } catch (error) {
    console.error("Appointment deletion failed:", error);
    return res.status(500).json({ success: false, error: "Unable to delete appointment" });
  }
};
