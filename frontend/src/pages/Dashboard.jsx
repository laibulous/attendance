import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getStudents, getClasses, getSessions } from '../services/api';
import { Card, Spinner, Badge } from '../components/ui';

const StatCard = ({ label, value, sub, accent }) => (
  <Card className="flex flex-col gap-1">
    <div className="text-xs font-mono text-slate-500 uppercase tracking-widest">{label}</div>
    <div className={`text-3xl font-mono font-semibold ${accent || 'text-slate-100'}`}>{value}</div>
    {sub && <div className="text-xs font-mono text-slate-600">{sub}</div>}
  </Card>
);

export const Dashboard = ({ toast }) => {
  const [stats, setStats] = useState({ students: 0, classes: 0, activeSessions: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getStudents(), getClasses(), getSessions()])
      .then(([s, c, sess]) => {
        setStats({
          students: s.data.data.length,
          classes: c.data.data.length,
          activeSessions: sess.data.data.filter((x) => x.status === 'active'),
        });
      })
      .catch(() => toast?.error('Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading)
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner size={28} />
      </div>
    );

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">{today}</p>
        <h1 className="text-2xl font-mono font-semibold text-slate-100">Dashboard</h1>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Students" value={stats.students} sub="Registered" />
        <StatCard label="Classes" value={stats.classes} sub="Active courses" />
        <StatCard
          label="Live Sessions"
          value={stats.activeSessions.length}
          sub="Running now"
          accent={stats.activeSessions.length > 0 ? 'text-teal-400' : 'text-slate-100'}
        />
      </div>

      {/* Active sessions */}
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-mono uppercase tracking-widest text-slate-500">Active Sessions</h2>
        <Link to="/attendance" className="text-xs font-mono text-teal-500 hover:text-teal-400 transition-colors">
          Start session →
        </Link>
      </div>

      {stats.activeSessions.length === 0 ? (
        <Card>
          <p className="text-sm font-mono text-slate-600 text-center py-6">No active sessions right now</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {stats.activeSessions.map((s) => {
            const present = s.records.filter((r) => r.status === 'present').length;
            const total = s.records.length;
            return (
              <Link key={s._id} to={`/attendance/${s._id}`}>
                <Card className="hover:border-teal-500/30 transition-colors cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-mono font-medium text-slate-200">
                        {s.class?.name}
                      </div>
                      <div className="text-xs font-mono text-slate-500 mt-0.5">
                        {s.class?.subject}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-lg font-mono font-semibold text-teal-400">
                          {present}/{total}
                        </div>
                        <div className="text-xs font-mono text-slate-600">present</div>
                      </div>
                      <Badge color="teal">LIVE</Badge>
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Quick links */}
      <div className="mt-8 grid grid-cols-2 gap-3">
        <Link to="/students">
          <Card className="hover:border-slate-600 transition-colors cursor-pointer">
            <div className="text-xl mb-1">◉</div>
            <div className="text-sm font-mono text-slate-300 font-medium">Manage Students</div>
            <div className="text-xs font-mono text-slate-600 mt-0.5">Add students & register their devices</div>
          </Card>
        </Link>
        <Link to="/classes">
          <Card className="hover:border-slate-600 transition-colors cursor-pointer">
            <div className="text-xl mb-1">▦</div>
            <div className="text-sm font-mono text-slate-300 font-medium">Manage Classes</div>
            <div className="text-xs font-mono text-slate-600 mt-0.5">Create classes and enrol students</div>
          </Card>
        </Link>
      </div>
    </div>
  );
};
