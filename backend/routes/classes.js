const express = require('express');
const router = express.Router();
const Class = require('../models/Class');
const Student = require('../models/Student');

// GET /api/classes
router.get('/', async (req, res) => {
  try {
    const classes = await Class.find().populate('students', 'name studentId btDevice').sort({ name: 1 });
    res.json({ success: true, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/classes/:id
router.get('/:id', async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id).populate('students', 'name studentId btDevice isActive');
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/classes - create a class
router.post('/', async (req, res) => {
  try {
    const { name, subject } = req.body;
    const cls = await Class.create({ name, subject });
    res.status(201).json({ success: true, data: cls });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/classes/:id - update class info
router.put('/:id', async (req, res) => {
  try {
    const { name, subject } = req.body;
    const cls = await Class.findByIdAndUpdate(req.params.id, { name, subject }, { new: true, runValidators: true });
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, data: cls });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/classes/:id
router.delete('/:id', async (req, res) => {
  try {
    const cls = await Class.findByIdAndDelete(req.params.id);
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, message: 'Class deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/classes/:id/students - enroll students in a class
router.post('/:id/students', async (req, res) => {
  try {
    const { studentIds } = req.body; // array of Student _id values
    if (!Array.isArray(studentIds) || studentIds.length === 0) {
      return res.status(400).json({ success: false, message: 'studentIds array is required' });
    }

    const cls = await Class.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { students: { $each: studentIds } } }, // $addToSet avoids duplicates
      { new: true }
    ).populate('students', 'name studentId');

    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, data: cls });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/classes/:id/students/:studentId - remove one student from class
router.delete('/:id/students/:studentId', async (req, res) => {
  try {
    const cls = await Class.findByIdAndUpdate(
      req.params.id,
      { $pull: { students: req.params.studentId } },
      { new: true }
    ).populate('students', 'name studentId');

    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
