// Import the model and QR package
const pass = require('../models/passModel');
const QRCode = require('qrcode');

// CREATE A PASS
exports.createPass = async (req, res) => {
    const { visitor, appointment, issueDate, expiryDate } = req.body;

    try {
        if (!visitor || !appointment || !issueDate || !expiryDate) {
            return res.status(400).json({
                success: false,
                error: 'Please fill all the fields'
            });
        }

        const passNumber = `PASS-${Date.now()}`;
        const newPass = await pass.create({
            visitor,
            appointment,
            passNumber,
            issueDate,
            expiryDate,
            status: 'active'
        });

        const qrCode = await QRCode.toDataURL(newPass._id.toString());
        newPass.qrcode = qrCode;
        await newPass.save();

        return res.status(201).json({
            success: true,
            data: newPass
        });
    } catch (error) {
        return res.status(400).json({ success: false, error: error.message });
    }
};

// GET ALL PASSES
exports.getAllPasses = async (req, res) => {
    try {
        const passes = await pass.find().populate('visitor').populate('appointment');
        return res.status(200).json({ success: true, data: passes });
    } catch (error) {
        return res.status(400).json({ success: false, error: error.message });
    }
};

// GET A PASS BY ID
exports.getPassById = async (req, res) => {
    try {
        const { id } = req.params;
        const foundPass = await pass.findById(id).populate('visitor').populate('appointment');

        if (!foundPass) {
            return res.status(404).json({ success: false, error: 'Pass not found' });
        }

        return res.status(200).json({ success: true, data: foundPass });
    } catch (error) {
        return res.status(400).json({ success: false, error: error.message });
    }
};

// UPDATE A PASS BY ID
exports.updatePassById = async (req, res) => {
    try {
        const { id } = req.params;
        const { data } = req.body;

        if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length === 0) {
            return res.status(400).json({
                success: false,
                error: 'Please provide pass fields to update'
            });
        }

        const updatedPass = await pass.findByIdAndUpdate(id, data, {
            new: true,
            runValidators: true
        }).populate('visitor').populate('appointment');

        if (!updatedPass) {
            return res.status(404).json({ success: false, error: 'Pass not found' });
        }

        return res.status(200).json({ success: true, data: updatedPass });
    } catch (error) {
        return res.status(400).json({ success: false, error: error.message });
    }
};

// DELETE A PASS BY ID
exports.deletePassById = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedPass = await pass.findByIdAndDelete(id);

        if (!deletedPass) {
            return res.status(404).json({ success: false, error: 'Pass not found' });
        }

        return res.status(200).json({ success: true, data: deletedPass });
    } catch (error) {
        return res.status(400).json({ success: false, error: error.message });
    }
};
