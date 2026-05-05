import { useState, useEffect, useCallback } from 'react';
import {
  getClasses, createClass, deleteClass, getStudents, enrollStudents, removeStudentFromClass,
} from '../services/api';
import { Button, Badge, Modal, Input, Spinner, EmptyState, Card } from '../components/ui';

export const Classes = ({ toast }) => {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [enrollOpen, setEnrollOpen] = useState(null); // class object
  const [form, setForm] = useState({ name: '', subject: '' });
  const [formError, setFormError] = useState({});
  const [saving, setSaving] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState([]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([getClasses(), getStudents()])
      .then(([c, s]) => { setClasses(c.data.data); setStudents(s.data.data); })
      .catch(() => toast?.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    const errors = {};
    if (!form.name.trim()) errors.name = 'Required';
    if (!form.subject.trim()) errors.subject = 'Required';
    if (Object.keys(errors).length) { setFormError(errors); return; }
    setSaving(true);
    try {
      await createClass({ name: form.name.trim(), subject: form.subject.trim() });
      toast?.success(`Class "${form.name}" created`);
      setAddOpen(false);
      setForm({ name: '', subject: '' });
      load();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Failed to create class');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete class "${name}"?`)) return;
    try {
      await deleteClass(id);
      toast?.success(`${name} deleted`);
      load();
    } catch {
      toast?.error('Failed to delete class');
    }
  };

  const openEnroll = (cls) => {
    const enrolled = cls.students.map((s) => s._id);
    setSelectedStudents(enrolled);
    setEnrollOpen(cls);
  };

  const handleEnroll = async () => {
    if (!enrollOpen) return;
    setSaving(true);
    try {
      // Enroll selected
      if (selectedStudents.length > 0)
        await enrollStudents(enrollOpen._id, selectedStudents);
      // Remove unchecked who were enrolled
      const prevIds = enrollOpen.students.map((s) => s._id);
      const toRemove = prevIds.filter((id) => !selectedStudents.includes(id));
      await Promise.all(toRemove.map((sid) => removeStudentFromClass(enrollOpen._id, sid)));
      toast?.success('Enrolment updated');
      setEnrollOpen(null);
      load();
    } catch {
      toast?.error('Failed to update enrolment');
    } finally {
      setSaving(false);
    }
  };

  const toggleStudent = (id) =>
    setSelectedStudents((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  return (
    <div className="p-8 max-w-4xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">Management</p>
          <h1 className="text-2xl font-mono font-semibold text-slate-100">Classes</h1>
        </div>
        <Button onClick={() => setAddOpen(true)}>+ New Class</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size={24} /></div>
      ) : classes.length === 0 ? (
        <EmptyState icon="▦" title="No classes yet" subtitle="Create your first class above" />
      ) : (
        <div className="flex flex-col gap-4">
          {classes.map((cls) => {
            const registered = cls.students.filter((s) => s.btDevice?.deviceId).length;
            return (
              <Card key={cls._id} className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-mono font-semibold text-slate-200">{cls.name}</span>
                    <Badge color="slate">{cls.subject}</Badge>
                  </div>
                  <div className="text-xs font-mono text-slate-600">
                    {cls.students.length} students · {registered} BT registered
                  </div>

                  {/* Student chips */}
                  {cls.students.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {cls.students.slice(0, 8).map((s) => (
                        <span
                          key={s._id}
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                            s.btDevice?.deviceId
                              ? 'bg-teal-500/10 border-teal-500/25 text-teal-500'
                              : 'bg-slate-800 border-slate-700 text-slate-500'
                          }`}
                        >
                          {s.name}
                        </span>
                      ))}
                      {cls.students.length > 8 && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded border bg-slate-800 border-slate-700 text-slate-600">
                          +{cls.students.length - 8} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => openEnroll(cls)}>
                    Enrol Students
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleDelete(cls._id, cls.name)}>
                    Delete
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add class modal */}
      <Modal open={addOpen} onClose={() => { setAddOpen(false); setFormError({}); }} title="New Class">
        <div className="flex flex-col gap-4">
          <Input
            label="Class Name"
            placeholder="e.g. Section A"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={formError.name}
          />
          <Input
            label="Subject"
            placeholder="e.g. Data Structures"
            value={form.subject}
            onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            error={formError.subject}
          />
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={saving}>
              {saving ? <Spinner size={14} /> : 'Create Class'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Enrol modal */}
      <Modal
        open={!!enrollOpen}
        onClose={() => setEnrollOpen(null)}
        title={`Enrol in ${enrollOpen?.name}`}
      >
        <div className="flex flex-col gap-3 max-h-72 overflow-y-auto pr-1 mb-4">
          {students.map((s) => {
            const checked = selectedStudents.includes(s._id);
            return (
              <label
                key={s._id}
                className="flex items-center gap-3 cursor-pointer px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleStudent(s._id)}
                  className="accent-teal-500"
                />
                <div className="flex-1">
                  <div className="text-sm font-mono text-slate-200">{s.name}</div>
                  <div className="text-xs font-mono text-slate-600">{s.studentId}</div>
                </div>
                {s.btDevice?.deviceId ? (
                  <Badge color="teal">◉ BT</Badge>
                ) : (
                  <Badge color="slate">No device</Badge>
                )}
              </label>
            );
          })}
          {students.length === 0 && (
            <p className="text-sm font-mono text-slate-600 text-center py-4">
              No students added yet
            </p>
          )}
        </div>
        <div className="flex gap-3 justify-end border-t border-slate-800 pt-4">
          <Button variant="ghost" onClick={() => setEnrollOpen(null)}>Cancel</Button>
          <Button onClick={handleEnroll} disabled={saving}>
            {saving ? <Spinner size={14} /> : `Save (${selectedStudents.length} selected)`}
          </Button>
        </div>
      </Modal>
    </div>
  );
};
