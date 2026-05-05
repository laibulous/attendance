import { useState, useEffect, useCallback } from 'react';
import {
  getStudents, createStudent, deleteStudent, registerDevice, unregisterDevice,
} from '../services/api';
import { pickStudentDevice, isBluetoothSupported } from '../services/bluetooth';
import { Button, Badge, Modal, Input, Spinner, EmptyState, Card } from '../components/ui';

const DeviceStatus = ({ student, onRegister, onUnregister, registering }) => {
  const has = !!student.btDevice?.deviceId;
  return (
    <div className="flex items-center gap-2">
      {has ? (
        <>
          <Badge color="teal">◉ {student.btDevice.deviceName}</Badge>
          <Button
            variant="danger"
            size="sm"
            onClick={() => onUnregister(student._id)}
            disabled={registering === student._id}
          >
            Remove
          </Button>
        </>
      ) : (
        <>
          <Badge color="slate">No device</Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRegister(student._id)}
            disabled={registering === student._id || !isBluetoothSupported()}
          >
            {registering === student._id ? <Spinner size={12} /> : '+ Register'}
          </Button>
        </>
      )}
    </div>
  );
};

export const Students = ({ toast }) => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [registering, setRegistering] = useState(null); // studentId being registered
  const [form, setForm] = useState({ name: '', studentId: '' });
  const [formError, setFormError] = useState({});
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    getStudents()
      .then((r) => setStudents(r.data.data))
      .catch(() => toast?.error('Failed to load students'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Required';
    if (!form.studentId.trim()) errors.studentId = 'Required';
    if (Object.keys(errors).length) { setFormError(errors); return; }

    setSaving(true);
    try {
      await createStudent({ name: form.name.trim(), studentId: form.studentId.trim() });
      toast?.success(`Student "${form.name}" added`);
      setAddOpen(false);
      setForm({ name: '', studentId: '' });
      setFormError({});
      load();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Failed to add student');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Remove ${name}? This won't delete their attendance history.`)) return;
    try {
      await deleteStudent(id);
      toast?.success(`${name} removed`);
      load();
    } catch {
      toast?.error('Failed to remove student');
    }
  };

  const handleRegister = async (studentId) => {
    if (!isBluetoothSupported()) {
      toast?.error('Web Bluetooth not supported. Use Chrome or Edge.');
      return;
    }
    setRegistering(studentId);
    try {
      toast?.info('Browser picker opening — ask the student to make their phone discoverable');
      const { deviceId, deviceName } = await pickStudentDevice();
      await registerDevice(studentId, { deviceId, deviceName });
      toast?.success(`Device "${deviceName}" registered`);
      load();
    } catch (err) {
      if (err.name !== 'NotFoundError') {
        toast?.error(err.response?.data?.message || err.message || 'Registration failed');
      }
    } finally {
      setRegistering(null);
    }
  };

  const handleUnregister = async (studentId) => {
    try {
      await unregisterDevice(studentId);
      toast?.success('Device removed');
      load();
    } catch {
      toast?.error('Failed to remove device');
    }
  };

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.studentId.toLowerCase().includes(search.toLowerCase())
  );

  const registered = students.filter((s) => s.btDevice?.deviceId).length;

  return (
    <div className="p-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">Management</p>
          <h1 className="text-2xl font-mono font-semibold text-slate-100">Students</h1>
          <p className="text-xs font-mono text-slate-600 mt-1">
            {students.length} total · {registered} with registered devices
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>+ Add Student</Button>
      </div>

      {/* Search */}
      <div className="mb-5">
        <Input
          placeholder="Search by name or ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-72"
        />
      </div>

      {/* BT warning */}
      {!isBluetoothSupported() && (
        <Card className="mb-5 border-amber-500/30 bg-amber-950/20">
          <p className="text-xs font-mono text-amber-400">
            ⚠ Web Bluetooth is not available in this browser. Use Google Chrome or Microsoft Edge
            to register student devices.
          </p>
        </Card>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16"><Spinner size={24} /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon="◉" title="No students yet" subtitle="Add your first student above" />
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="text-left text-[10px] font-mono uppercase tracking-widest text-slate-500 px-5 py-3">Name</th>
                <th className="text-left text-[10px] font-mono uppercase tracking-widest text-slate-500 px-5 py-3">ID</th>
                <th className="text-left text-[10px] font-mono uppercase tracking-widest text-slate-500 px-5 py-3">BT Device</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((student, i) => (
                <tr
                  key={student._id}
                  className={`border-b border-slate-800/50 last:border-0 ${i % 2 === 0 ? '' : 'bg-slate-800/20'}`}
                >
                  <td className="px-5 py-3 font-mono text-sm text-slate-200">{student.name}</td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-500">{student.studentId}</td>
                  <td className="px-5 py-3">
                    <DeviceStatus
                      student={student}
                      onRegister={handleRegister}
                      onUnregister={handleUnregister}
                      registering={registering}
                    />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(student._id, student.name)}
                    >
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add modal */}
      <Modal open={addOpen} onClose={() => { setAddOpen(false); setFormError({}); }} title="Add Student">
        <div className="flex flex-col gap-4">
          <Input
            label="Full Name"
            placeholder="e.g. Ali Hassan"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={formError.name}
          />
          <Input
            label="Student ID"
            placeholder="e.g. CS-2024-01"
            value={form.studentId}
            onChange={(e) => setForm((f) => ({ ...f, studentId: e.target.value }))}
            error={formError.studentId}
          />
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving}>
              {saving ? <Spinner size={14} /> : 'Add Student'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
