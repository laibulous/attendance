import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getClasses, startSession, getSessions } from '../services/api';
import { Button, Badge, Spinner, EmptyState, Card } from '../components/ui';

export const Attendance = ({ toast }) => {
  const [classes, setClasses] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([getClasses(), getSessions()])
      .then(([c, s]) => { setClasses(c.data.data); setSessions(s.data.data); })
      .catch(() => toast?.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const handleStart = async (classId) => {
    setStarting(classId);
    try {
      const res = await startSession(classId);
      const sessionId = res.data.data._id;
      toast?.success('Session started');
      navigate(`/attendance/${sessionId}`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to start session';
      if (err.response?.status === 409) {
        // Session already active — navigate there
        const existing = err.response.data.data;
        toast?.info('Session already running — opening it');
        navigate(`/attendance/${existing._id}`);
      } else {
        toast?.error(msg);
      }
    } finally {
      setStarting(null);
    }
  };

  const recentEnded = sessions.filter((s) => s.status === 'ended').slice(0, 5);

  if (loading) return <div className="flex items-center justify-center h-full"><Spinner size={24} /></div>;

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">Bluetooth</p>
        <h1 className="text-2xl font-mono font-semibold text-slate-100">Attendance</h1>
        <p className="text-sm font-mono text-slate-500 mt-1">
          Select a class to start a live Bluetooth attendance session.
        </p>
      </div>

      {/* Start new session */}
      <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-3">Start Session</h2>
      {classes.length === 0 ? (
        <EmptyState icon="▦" title="No classes yet" subtitle="Create a class first in the Classes page" />
      ) : (
        <div className="flex flex-col gap-3 mb-10">
          {classes.map((cls) => {
            const active = sessions.find((s) => s.class?._id === cls._id && s.status === 'active');
            const registeredCount = cls.students.filter((s) => s.btDevice?.deviceId).length;
            return (
              <Card key={cls._id} className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-mono font-semibold text-slate-200">{cls.name}</span>
                    <Badge color="slate">{cls.subject}</Badge>
                    {active && <Badge color="teal">LIVE</Badge>}
                  </div>
                  <div className="text-xs font-mono text-slate-600">
                    {cls.students.length} students · {registeredCount} BT registered
                  </div>
                </div>
                <Button
                  onClick={() => active ? navigate(`/attendance/${active._id}`) : handleStart(cls._id)}
                  variant={active ? 'outline' : 'primary'}
                  disabled={starting === cls._id}
                >
                  {starting === cls._id ? (
                    <Spinner size={14} />
                  ) : active ? (
                    'Open Session →'
                  ) : (
                    '▶ Start'
                  )}
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {/* Recent sessions */}
      {recentEnded.length > 0 && (
        <>
          <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-3">Recent Sessions</h2>
          <div className="flex flex-col gap-2">
            {recentEnded.map((s) => {
              const present = s.records.filter((r) => r.status === 'present').length;
              const total = s.records.length;
              const pct = total ? Math.round((present / total) * 100) : 0;
              const date = new Date(s.date).toLocaleDateString('en-GB', {
                day: 'numeric', month: 'short', year: 'numeric',
              });
              return (
                <div
                  key={s._id}
                  className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-lg px-4 py-3"
                >
                  <div>
                    <span className="text-sm font-mono text-slate-300">{s.class?.name}</span>
                    <span className="text-xs font-mono text-slate-600 ml-3">{date}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-slate-500">{present}/{total}</span>
                    <span className={`text-sm font-mono font-semibold ${pct >= 75 ? 'text-teal-400' : 'text-amber-400'}`}>
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
