const mongoose = require('mongoose');

// Individual student record within a session
const attendanceRecordSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
    },
    status: {
      type: String,
      enum: ['present', 'absent'],
      default: 'absent',
    },
    detectedAt: {
      type: Date, // timestamp when BT device was first detected
    },
    btDeviceId: {
      type: String, // snapshot of device ID at time of detection
    },
  },
  { _id: false }
);

const attendanceSessionSchema = new mongoose.Schema(
  {
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['active', 'ended'],
      default: 'active',
    },
    records: [attendanceRecordSchema],
    endedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// Prevent duplicate sessions for the same class on the same calendar day
attendanceSessionSchema.index(
  {
    class: 1,
    date: 1,
  },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
  }
);

module.exports = mongoose.model('AttendanceSession', attendanceSessionSchema);
