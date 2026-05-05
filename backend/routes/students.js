const express = require('express');
const router = express.Router();
const Student = require('../models/Student');

// GET /api/students - list all students
router.get('/', async (req, res) => {
  try {
    const students = await Student.find({ isActive: true }).sort({ name: 1 });
    res.json({ success: true, data: students });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/students/:id - get a single student
router.get('/:id', async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/students - create a new student
router.post('/', async (req, res) => {
  try {
    const { name, studentId } = req.body;
    const student = await Student.create({ name, studentId });
    res.status(201).json({ success: true, data: student });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: 'Student ID already exists' });
    }
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/students/:id - update student info
router.put('/:id', async (req, res) => {
  try {
    const { name, studentId, isActive } = req.body;
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { name, studentId, isActive },
      { new: true, runValidators: true }
    );
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/students/:id - soft delete
router.delete('/:id', async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, message: 'Student deactivated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/students/:id/register-device
// Called after teacher scans the student's phone via Web Bluetooth
router.post('/:id/register-device', async (req, res) => {
  try {
    const { deviceId, deviceName } = req.body;

    if (!deviceId) {
      return res.status(400).json({ success: false, message: 'deviceId is required' });
    }

    // Check no other student already has this device
    const conflict = await Student.findOne({
      'btDevice.deviceId': deviceId,
      _id: { $ne: req.params.id },
    });

    if (conflict) {
      return res.status(409).json({
        success: false,
        message: `Device already registered to ${conflict.name}`,
      });
    }

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      {
        btDevice: {
          deviceId,
          deviceName: deviceName || 'Unknown Device',
          registeredAt: new Date(),
        },
      },
      { new: true }
    );

    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    res.json({
      success: true,
      message: `Device registered to ${student.name}`,
      data: student,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/students/:id/register-device - remove a registered device
router.delete('/:id/register-device', async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { $unset: { btDevice: '' } },
      { new: true }
    );
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, message: 'Device unregistered', data: student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
