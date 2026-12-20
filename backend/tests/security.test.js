const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");

const User = require("../models/usermodel");
const Visitor = require("../models/visitormodel");
const Appointment = require("../models/appointmentmodel");
const Pass = require("../models/passModel");
const visitorController = require("../controllers/visitorController");
const appointmentController = require("../controllers/appointmentcontroller");

const makeResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(payload) {
    this.body = payload;
    return this;
  },
});

test("password hashes are excluded from normal user queries", () => {
  assert.equal(User.schema.path("password").options.select, false);
});

test("login explicitly selects the hidden password hash", async () => {
  const password = "Stronger!Password123";
  const passwordHash = await bcrypt.hash(password, 4);
  let selectedFields;
  const fakeModel = {
    findOne(filter) {
      assert.deepEqual(filter, { email: "person@example.com" });
      return {
        select(fields) {
          selectedFields = fields;
          return Promise.resolve({
            email: "person@example.com",
            password: passwordHash,
          });
        },
      };
    },
  };

  const user = await User.login.call(fakeModel, "PERSON@example.com", password);
  assert.equal(selectedFields, "+password");
  assert.equal(user.email, "person@example.com");
});

test("appointment creation rejects a visitor ID that does not exist", async () => {
  const originalExists = Visitor.exists;
  const originalCreate = Appointment.create;
  const visitorId = new mongoose.Types.ObjectId().toString();
  Visitor.exists = async () => null;
  Appointment.create = async () => {
    throw new Error("Appointment should not be created for a missing visitor");
  };

  try {
    const response = makeResponse();
    await appointmentController.createAppointment(
      {
        body: {
          visitor: visitorId,
          visitDate: new Date(Date.now() + 60_000).toISOString(),
          purpose: "Meeting",
        },
        user: { _id: new mongoose.Types.ObjectId() },
      },
      response
    );
    assert.equal(response.statusCode, 404);
    assert.equal(response.body.error, "Visitor not found");
  } finally {
    Visitor.exists = originalExists;
    Appointment.create = originalCreate;
  }
});

test("visitor deletion is blocked when appointment history exists", async () => {
  const originals = {
    findById: Visitor.findById,
    findByIdAndDelete: Visitor.findByIdAndDelete,
    appointmentExists: Appointment.exists,
    passExists: Pass.exists,
  };
  const visitorId = new mongoose.Types.ObjectId().toString();
  let deleted = false;

  Visitor.findById = () => ({ select: async () => ({ _id: visitorId }) });
  Visitor.findByIdAndDelete = async () => {
    deleted = true;
    return { _id: visitorId };
  };
  Appointment.exists = async () => ({ _id: new mongoose.Types.ObjectId() });
  Pass.exists = async () => null;

  try {
    const response = makeResponse();
    await visitorController.deleteVisitorById({ params: { id: visitorId } }, response);
    assert.equal(response.statusCode, 409);
    assert.equal(deleted, false);
  } finally {
    Visitor.findById = originals.findById;
    Visitor.findByIdAndDelete = originals.findByIdAndDelete;
    Appointment.exists = originals.appointmentExists;
    Pass.exists = originals.passExists;
  }
});

test("appointment deletion is blocked after a pass has been issued", async () => {
  const originalPassExists = Pass.exists;
  const originalDelete = Appointment.findOneAndDelete;
  const appointmentId = new mongoose.Types.ObjectId().toString();
  let deleted = false;

  Pass.exists = async () => ({ _id: new mongoose.Types.ObjectId() });
  Appointment.findOneAndDelete = async () => {
    deleted = true;
    return { _id: appointmentId };
  };

  try {
    const response = makeResponse();
    await appointmentController.deleteAppointmentById(
      { params: { id: appointmentId } },
      response
    );
    assert.equal(response.statusCode, 409);
    assert.equal(deleted, false);
  } finally {
    Pass.exists = originalPassExists;
    Appointment.findOneAndDelete = originalDelete;
  }
});
