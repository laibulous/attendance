const express = require('express');
const router = express.Router();
const AttendanceSession = require('../models/AttendanceSession');
const Class = require('../models/Class');
const Student = require('../models/Student');

// GET /api/attendance - list sessions (filter by classId or date)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.classId) filter.class = req.query.classId;
    if (req.query.date) {
      const d = new Date(req.query.date);
      filter.date = {
        $gte: new Date(d.setHours(0, 0, 0, 0)),
        $lte: new Date(d.setHours(23, 59, 59, 999)),
      };
    }

    const sessions = await AttendanceSession.find(filter)
      .populate('class', 'name subject')
      .populate('records.student', 'name studentId')
      .sort({ date: -1 });

    res.json({ success: true, data: sessions });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/attendance/:sessionId - single session detail
router.get('/:sessionId', async (req, res) => {
  try {
    const session = await AttendanceSession.findById(req.params.sessionId)
      .populate('class', 'name subject')
      .populate('records.student', 'name studentId btDevice');

    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });
    res.json({ success: true, data: session });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/attendance/start - start a new attendance session for a class
router.post('/start', async (req, res) => {
  try {
    const { classId } = req.body;
    if (!classId) return res.status(400).json({ success: false, message: 'classId is required' });

    const cls = await Class.findById(classId).populate('students');
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });

    // Check for an already-active session for this class today
    const today = new Date();
    const dayStart = new Date(today.setHours(0, 0, 0, 0));
    const dayEnd = new Date(today.setHours(23, 59, 59, 999));

    const existing = await AttendanceSession.findOne({
      class: classId,
      status: 'active',
      date: { $gte: dayStart, $lte: dayEnd },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An active session already exists for this class today',
        data: existing,
      });
    }

    // Build initial records — all students start as 'absent'
    const records = cls.students.map((student) => ({
      student: student._id,
      status: 'absent',
    }));

    const session = await AttendanceSession.create({
      class: classId,
      date: new Date(),
      records,
    });

    await session.populate('class', 'name subject');
    await session.populate('records.student', 'name studentId');

    // Emit via Socket.IO so the dashboard updates live
    req.io.emit('session:started', session);

    res.status(201).json({ success: true, data: session });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/attendance/:sessionId/scan
// The frontend sends the list of BT device IDs currently visible.
// The backend matches them against registered students and marks them present.
router.post('/:sessionId/scan', async (req, res) => {
  try {
    const { detectedDeviceIds } = req.body; // string[]

    if (!Array.isArray(detectedDeviceIds)) {
      return res.status(400).json({ success: false, message: 'detectedDeviceIds must be an array' });
    }

    const session = await AttendanceSession.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });
    if (session.status === 'ended') {
      return res.status(400).json({ success: false, message: 'Session has already ended' });
    }

    // Look up which students own the detected device IDs
    const matchedStudents = await Student.find({
      'btDevice.deviceId': { $in: detectedDeviceIds },
    }).select('_id btDevice');

    const matchedStudentIds = new Set(matchedStudents.map((s) => s._id.toString()));
    const deviceIdMap = Object.fromEntries(
      matchedStudents.map((s) => [s._id.toString(), s.btDevice.deviceId])
    );

    let newlyMarked = 0;

    for (const record of session.records) {
      const studentId = record.student.toString();
      if (matchedStudentIds.has(studentId) && record.status === 'absent') {
        record.status = 'present';
        record.detectedAt = new Date();
        record.btDeviceId = deviceIdMap[studentId];
        newlyMarked++;
      }
    }

    await session.save();
    await session.populate('records.student', 'name studentId');

    // Broadcast updated session to all connected dashboard clients
    req.io.emit('session:updated', session);

    res.json({
      success: true,
      message: `${newlyMarked} student(s) newly marked present`,
      data: session,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/attendance/:sessionId/end - teacher ends the session
router.post('/:sessionId/end', async (req, res) => {
  try {
    const session = await AttendanceSession.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' });

    session.status = 'ended';
    session.endedAt = new Date();
    await session.save();

    await session.populate('class', 'name subject');
    await session.populate('records.student', 'name studentId');

    req.io.emit('session:ended', session);

    res.json({ success: true, message: 'Session ended', data: session });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/attendance/report/:classId - attendance summary for a class
router.get('/report/:classId', async (req, res) => {
  try {
    const sessions = await AttendanceSession.find({
      class: req.params.classId,
      status: 'ended',
    }).populate('records.student', 'name studentId');

    if (sessions.length === 0) {
      return res.json({ success: true, data: [], message: 'No completed sessions found' });
    }

    // Build a per-student summary: { studentId, name, present, absent, percentage }
    const summary = {};

    for (const session of sessions) {
      for (const record of session.records) {
        const sid = record.student._id.toString();
        if (!summary[sid]) {
          summary[sid] = {
            studentId: record.student.studentId,
            name: record.student.name,
            present: 0,
            absent: 0,
          };
        }
        summary[sid][record.status]++;
      }
    }

    const report = Object.values(summary).map((s) => {
      const total = s.present + s.absent;
      return { ...s, total, percentage: total ? Math.round((s.present / total) * 100) : 0 };
    });

    report.sort((a, b) => a.name.localeCompare(b.name));

    res.json({ success: true, totalSessions: sessions.length, data: report });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
