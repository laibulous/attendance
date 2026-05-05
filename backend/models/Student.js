const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
    },
    studentId: {
      type: String,
      required: [true, 'Student ID is required'],
      unique: true,
      trim: true,
    },
    // Bluetooth device registered to this student
    btDevice: {
      deviceId: {
        type: String,
        unique: true,
        sparse: true, // allows null while keeping uniqueness on real values
      },
      deviceName: {
        type: String,
        default: 'Unknown Device',
      },
      registeredAt: {
        type: Date,
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Virtual: whether this student has a registered BT device
studentSchema.virtual('isRegistered').get(function () {
  return !!this.btDevice?.deviceId;
});

studentSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Student', studentSchema);
