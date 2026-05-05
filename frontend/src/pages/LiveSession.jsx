import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSession, submitScan, endSession } from '../services/api';
import { isBluetoothSupported, startPassiveScan, manualScanOnce } from '../services/bluetooth';
import { useSocket } from '../context/SocketContext';
import { Button, Badge, Spinner, Card } from '../components/ui';

const SCAN_INTERVAL_MS = 6000;

export const LiveSession = ({ toast }) => {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { socket } = useSocket() || {};

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanMode, setScanMode] = useState(null); // 'passive' | 'manual' | null
  const [ending, setEnding] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [scanCount, setScanCount] = useState(0);

  const scanRef = useRef(null);       // interval id
  const stopBTRef = useRef(null);     // BT scan stop fn
  const detectedRef = useRef(new Set()); // device IDs seen this session

  const load = useCallback(() => {
    getSession(sessionId)
      .then((r) => setSession(r.data.data))
      .catch(() => toast?.error('Failed to load session'))
      .finally(() => setLoading(false));
  }, [sessionId]);

  useEffect(() => { load(); }, [load]);

  // Live updates from socket
  useEffect(() => {
    if (!socket) return;
    const handler = (updatedSession) => {
      if (updatedSession._id === sessionId) setSession(updatedSession);
    };
    socket.on('session:updated', handler);
    socket.on('session:ended', handler);
    return () => { socket.off('session:updated', handler); socket.off('session:ended', handler); };
  }, [socket, sessionId]);

  // Submit detected IDs to backend
  const pushScan = useCallback(async () => {
    const ids = [...detectedRef.current];
    if (ids.length === 0) return;
    try {
      await submitScan(sessionId, ids);
      setLastScan(new Date());
      setScanCount((c) => c + 1);
    } catch {
      /* silent — socket will update UI */
    }
  }, [sessionId]);

  const startScanning = async () => {
    if (!isBluetoothSupported()) {
      toast?.error('Web Bluetooth not supported. Use Chrome or Edge.');
      return;
    }
    setScanning(true);
    try {
      const { mode, stop } = await startPassiveScan((deviceId) => {
        detectedRef.current.add(deviceId);
      });
      stopBTRef.current = stop;
      setScanMode(mode);

      if (mode === 'passive') {
        // Push collected IDs every SCAN_INTERVAL_MS
        scanRef.current = setInterval(pushScan, SCAN_INTERVAL_MS);
        toast?.info('Passive BT scan started — keep this tab open');
      } else {
        toast?.info('Manual mode — tap "Scan Now" each round to detect phones');
      }
    } catch (err) {
      toast?.error(err.message || 'Failed to start Bluetooth scan');
      setScanning(false);
    }
  };

  const stopScanning = () => {
    clearInterval(scanRef.current);
    stopBTRef.current?.();
    detectedRef.current.clear();
    setScanning(false);
    setScanMode(null);
  };

  const handleManualScan = async () => {
    try {
      toast?.info('Browser picker — student taps their phone to confirm');
      const { deviceId, deviceName } = await manualScanOnce();
      detectedRef.current.add(deviceId);
      await submitScan(sessionId, [deviceId]);
      setLastScan(new Date());
      setScanCount((c) => c + 1);
      toast?.success(`Detected: ${deviceName}`);
    } catch (err) {
      if (err.name !== 'NotFoundError')
        toast?.error(err.message || 'Scan failed');
    }
  };

  const handleEnd = async () => {
    if (!window.confirm('End this session? Absent students will be locked in.')) return;
    setEnding(true);
    stopScanning();
    try {
      await endSession(sessionId);
      toast?.success('Session ended');
      navigate('/attendance');
    } catch {
      toast?.error('Failed to end session');
      setEnding(false);
    }
  };

  useEffect(() => () => stopScanning(), []); // cleanup on unmount

  if (loading) return <div className="flex items-center justify-center h-full"><Spinner size={24} /></div>;
  if (!session) return <p className="p-8 font-mono text-slate-500">Session not found.</p>;

  const records = session.records || [];
  const present = records.filter((r) => r.status === 'present');
  const absent = records.filter((r) => r.status === 'absent');
  const pct = records.length ? Math.round((present.length / records.length) * 100) : 0;
  const isActive = session.status === 'active';

  return (
    <div className="p-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">
            {new Date(session.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="text-2xl font-mono font-semibold text-slate-100">
            {session.class?.name}
          </h1>
          <p className="text-sm font-mono text-slate-500">{session.class?.subject}</p>
        </div>
        <div className="flex items-center gap-2">
          {isActive ? <Badge color="teal">● LIVE</Badge> : <Badge color="slate">ENDED</Badge>}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Present', value: present.length, accent: 'text-teal-400' },
          { label: 'Absent', value: absent.length, accent: 'text-red-400' },
          { label: 'Total', value: records.length, accent: 'text-slate-200' },
          { label: 'Rate', value: `${pct}%`, accent: pct >= 75 ? 'text-teal-400' : 'text-amber-400' },
        ].map((s) => (
          <Card key={s.label} className="text-center py-4">
            <div className={`text-2xl font-mono font-semibold ${s.accent}`}>{s.value}</div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-slate-600 mt-1">{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Scan controls */}
      {isActive && (
        <Card className="mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="text-sm font-mono font-medium text-slate-200 mb-0.5">
                Bluetooth Scanner
              </div>
              <div className="text-xs font-mono text-slate-500">
                {!isBluetoothSupported()
                  ? '⚠ Not supported — use Chrome or Edge'
                  : scanning
                  ? scanMode === 'passive'
                    ? `Scanning every ${SCAN_INTERVAL_MS / 1000}s · ${scanCount} round(s)`
                    : `Manual mode · ${scanCount} scan(s)`
                  : 'Not scanning'}
              </div>
              {lastScan && (
                <div className="text-[10px] font-mono text-slate-600 mt-0.5">
                  Last push: {lastScan.toLocaleTimeString()}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {scanning && scanMode === 'manual' && (
                <Button variant="outline" onClick={handleManualScan}>
                  ◉ Scan Now
                </Button>
              )}
              {scanning ? (
                <Button variant="danger" onClick={stopScanning}>
                  ⏹ Stop
                </Button>
              ) : (
                <Button onClick={startScanning} disabled={!isBluetoothSupported()}>
                  ▶ Start Scan
                </Button>
              )}
              <Button variant="danger" onClick={handleEnd} disabled={ending}>
                {ending ? <Spinner size={14} /> : 'End Session'}
              </Button>
            </div>
          </div>

          {/* Pulse bar when scanning */}
          {scanning && (
            <div className="mt-4 h-0.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-500 rounded-full"
                style={{ animation: 'scan-pulse 6s linear infinite', width: '40%' }}
              />
            </div>
          )}
        </Card>
      )}

      {/* Student list */}
      <div className="grid grid-cols-2 gap-4">
        {/* Present */}
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-teal-600 mb-3">
            Present ({present.length})
          </div>
          <div className="flex flex-col gap-2">
            {present.length === 0 ? (
              <p className="text-xs font-mono text-slate-600 py-4">None detected yet</p>
            ) : (
              present.map((r) => (
                <div
                  key={r.student?._id}
                  className="flex items-center justify-between bg-teal-950/30 border border-teal-800/30 rounded-lg px-4 py-2.5"
                >
                  <div>
                    <div className="text-sm font-mono text-slate-200">{r.student?.name}</div>
                    <div className="text-[10px] font-mono text-slate-600">{r.student?.studentId}</div>
                  </div>
                  {r.detectedAt && (
                    <div className="text-[10px] font-mono text-teal-700">
                      {new Date(r.detectedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Absent */}
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-red-800 mb-3">
            Absent ({absent.length})
          </div>
          <div className="flex flex-col gap-2">
            {absent.map((r) => (
              <div
                key={r.student?._id}
                className="flex items-center bg-slate-900 border border-slate-800 rounded-lg px-4 py-2.5"
              >
                <div>
                  <div className="text-sm font-mono text-slate-400">{r.student?.name}</div>
                  <div className="text-[10px] font-mono text-slate-600">{r.student?.studentId}</div>
                </div>
              </div>
            ))}
            {absent.length === 0 && (
              <p className="text-xs font-mono text-slate-600 py-4">Everyone is present 🎉</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
