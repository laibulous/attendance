# Bluetooth Attendance System — Backend

Node.js / Express / MongoDB backend for the Bluetooth-based attendance system.

## Setup

```bash
npm install
cp .env.example .env   # edit MONGO_URI if needed
npm run dev            # starts with nodemon on port 5000
```

## Project Structure

```
attendance-backend/
├── server.js                  # Entry point, Express + Socket.IO setup
├── config/
│   └── db.js                  # MongoDB connection
├── middleware/
│   └── socket.js              # Attaches io to req for route-level emit
├── models/
│   ├── Student.js             # Student + registered BT device
│   ├── Class.js               # Class / course with enrolled students
│   └── AttendanceSession.js   # One session per class per day
└── routes/
    ├── students.js            # CRUD + device registration
    ├── classes.js             # CRUD + enrol/remove students
    └── attendance.js          # Start/end sessions, scan, reports
```

---

## API Reference

### Students `/api/students`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List all active students |
| GET | `/:id` | Get a single student |
| POST | `/` | Create student `{ name, studentId }` |
| PUT | `/:id` | Update student info |
| DELETE | `/:id` | Soft-delete student |
| POST | `/:id/register-device` | Register BT device `{ deviceId, deviceName }` |
| DELETE | `/:id/register-device` | Remove registered device |

**Register device example:**
```json
POST /api/students/665abc.../register-device
{
  "deviceId": "AA:BB:CC:DD:EE:FF",
  "deviceName": "Ali's iPhone"
}
```

---

### Classes `/api/classes`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List all classes (students populated) |
| GET | `/:id` | Get single class with students |
| POST | `/` | Create class `{ name, subject }` |
| PUT | `/:id` | Update class info |
| DELETE | `/:id` | Delete class |
| POST | `/:id/students` | Enrol students `{ studentIds: [...] }` |
| DELETE | `/:id/students/:studentId` | Remove student from class |

---

### Attendance `/api/attendance`

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | List sessions (query: `?classId=&date=`) |
| GET | `/:sessionId` | Get session detail |
| POST | `/start` | Start a session `{ classId }` |
| POST | `/:sessionId/scan` | Submit BT scan `{ detectedDeviceIds: [...] }` |
| POST | `/:sessionId/end` | End the session |
| GET | `/report/:classId` | Attendance summary for a class |

**Scan endpoint — how it works:**

The React frontend scans via Web Bluetooth API and sends an array of discovered device IDs every few seconds:

```json
POST /api/attendance/665xyz.../scan
{
  "detectedDeviceIds": ["AA:BB:CC:DD:EE:FF", "11:22:33:44:55:66"]
}
```

The backend looks these up in the `students` collection, marks matching students `present`, and emits `session:updated` via Socket.IO so the dashboard updates live.

---

## Socket.IO Events

| Event | Direction | Payload |
|-------|-----------|---------|
| `session:started` | Server → Client | Full session object |
| `session:updated` | Server → Client | Updated session after a scan |
| `session:ended` | Server → Client | Final session object |

Frontend connection:
```js
import { io } from 'socket.io-client';
const socket = io('http://localhost:5000');
socket.on('session:updated', (session) => { /* update UI */ });
```

---

## Data Models

### Student
```js
{
  name: String,
  studentId: String,        // e.g. "CS-2024-01" (unique)
  btDevice: {
    deviceId: String,       // Bluetooth MAC / browser device ID
    deviceName: String,
    registeredAt: Date,
  },
  isActive: Boolean,
  isRegistered: Boolean     // virtual — true if btDevice.deviceId exists
}
```

### Class
```js
{
  name: String,             // e.g. "Section A"
  subject: String,          // e.g. "Data Structures"
  students: [ObjectId],     // ref → Student
}
```

### AttendanceSession
```js
{
  class: ObjectId,          // ref → Class
  date: Date,
  status: 'active' | 'ended',
  endedAt: Date,
  records: [{
    student: ObjectId,
    status: 'present' | 'absent',
    detectedAt: Date,
    btDeviceId: String,
  }]
}
```
