import { useState, useEffect } from 'react';
import { getClasses, getReport } from '../services/api';
import { Button, Spinner, EmptyState, Card, Badge } from '../components/ui';

const PctBar = ({ value }) => (
  <div className="flex items-center gap-2">
    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${
          value >= 75 ? 'bg-teal-500' : value >= 50 ? 'bg-amber-500' : 'bg-red-500'
        }`}
        style={{ width: `${value}%` }}
      />
    </div>
    <span
      className={`text-xs font-mono w-10 text-right ${
        value >= 75 ? 'text-teal-400' : value >= 50 ? 'text-amber-400' : 'text-red-400'
      }`}
    >
      {value}%
    </span>
  </div>
);

export const Reports = ({ toast }) => {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [report, setReport] = useState(null);
  const [totalSessions, setTotalSessions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    getClasses()
      .then((r) => {
        setClasses(r.data.data);
        if (r.data.data.length > 0) fetchReport(r.data.data[0]);
      })
      .catch(() => toast?.error('Failed to load classes'))
      .finally(() => setLoading(false));
  }, []);

  const fetchReport = async (cls) => {
    setSelectedClass(cls);
    setReportLoading(true);
    try {
      const r = await getReport(cls._id);
      setReport(r.data.data);
      setTotalSessions(r.data.totalSessions || 0);
    } catch {
      toast?.error('Failed to load report');
    } finally {
      setReportLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><Spinner size={24} /></div>;

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6">
        <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">Analytics</p>
        <h1 className="text-2xl font-mono font-semibold text-slate-100">Reports</h1>
      </div>

      {classes.length === 0 ? (
        <EmptyState icon="▤" title="No data yet" subtitle="Run some attendance sessions first" />
      ) : (
        <>
          {/* Class selector */}
          <div className="flex gap-2 flex-wrap mb-6">
            {classes.map((c) => (
              <Button
                key={c._id}
                variant={selectedClass?._id === c._id ? 'primary' : 'ghost'}
                size="sm"
                onClick={() => fetchReport(c)}
              >
                {c.name}
              </Button>
            ))}
          </div>

          {reportLoading ? (
            <div className="flex justify-center py-16"><Spinner size={24} /></div>
          ) : report && (
            <>
              <div className="flex items-center gap-3 mb-5">
                <span className="text-sm font-mono text-slate-400">{selectedClass?.name}</span>
                <Badge color="slate">{selectedClass?.subject}</Badge>
                <span className="text-xs font-mono text-slate-600">{totalSessions} sessions total</span>
              </div>

              {report.length === 0 ? (
                <Card>
                  <p className="text-sm font-mono text-slate-600 text-center py-8">
                    No completed sessions for this class yet
                  </p>
                </Card>
              ) : (
                <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-800">
                        {['Student', 'ID', 'Present', 'Absent', 'Attendance'].map((h) => (
                          <th
                            key={h}
                            className="text-left text-[10px] font-mono uppercase tracking-widest text-slate-500 px-5 py-3"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {report.map((row, i) => (
                        <tr
                          key={row.studentId}
                          className={`border-b border-slate-800/50 last:border-0 ${i % 2 ? 'bg-slate-800/20' : ''}`}
                        >
                          <td className="px-5 py-3 font-mono text-sm text-slate-200">{row.name}</td>
                          <td className="px-5 py-3 font-mono text-xs text-slate-500">{row.studentId}</td>
                          <td className="px-5 py-3 font-mono text-sm text-teal-500">{row.present}</td>
                          <td className="px-5 py-3 font-mono text-sm text-red-500">{row.absent}</td>
                          <td className="px-5 py-3 w-44">
                            <PctBar value={row.percentage} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};
