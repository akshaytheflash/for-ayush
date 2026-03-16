import React, { useEffect, useMemo, useState } from "react";
import AlertsPanel from "./AlertsPanel";
import ClipViewer from "./ClipViewer";
import StudentCard from "./StudentCard";
import { fetchClip, fetchClips, fetchStudents } from "../api";

const WS_BASE = "ws://localhost:8000";
const EXAM_ID = "exam-1";

interface Stats {
  active_students: number;
  alert_count: number;
  average_trust: number;
}

const TeacherDashboard: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [stats, setStats] = useState<Stats>({ active_students: 0, alert_count: 0, average_trust: 0 });
  const [alerts, setAlerts] = useState<any[]>([]);
  const [selectedClip, setSelectedClip] = useState<any | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [wsStatus, setWsStatus] = useState<"connecting" | "open" | "closed" | "error">("connecting");
  const [lastSync, setLastSync] = useState<string | null>(null);

  useEffect(() => {
    const socket = new WebSocket(`${WS_BASE}/ws/teacher/${EXAM_ID}`);
    setWsStatus("connecting");

    socket.onopen = () => setWsStatus("open");
    socket.onclose = () => setWsStatus("closed");
    socket.onerror = () => setWsStatus("error");

    socket.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      const { type, payload } = msg;

      if (type === "initial_state") {
        setStudents(payload.students);
        setStats(payload.stats);
        setAlerts(
          (payload.clips || []).map((c: any) => ({
            id: c.id,
            clip_id: c.id,
            student_id: c.student_id,
            student_name:
              payload.students.find((s: any) => s.student_id === c.student_id)?.name ?? c.student_id,
            reason: c.reason,
            confidence: c.confidence,
            timestamp: c.timestamp
          }))
        );
        if (!selectedStudentId && payload.students?.length) {
          setSelectedStudentId(payload.students[0].student_id);
        }
        setLastSync(new Date().toLocaleTimeString());
        return;
      }

      if (type === "student_joined" || type === "student_update" || type === "student_terminated") {
        const updated = payload.student;
        setStudents((prev) => {
          const idx = prev.findIndex((s) => s.student_id === updated.student_id && s.exam_id === updated.exam_id);
          if (idx === -1) return [...prev, updated];
          const next = [...prev];
          next[idx] = updated;
          return next;
        });
        setStats(payload.stats);
        setSelectedStudentId((cur) => cur ?? updated.student_id);
        setLastSync(new Date().toLocaleTimeString());
        return;
      }

      if (type === "cheating_alert") {
        const { alert, student, stats: newStats } = payload;
        setAlerts((prev) => [alert, ...prev]);
        setStudents((prev) => {
          const idx = prev.findIndex((s) => s.student_id === student.student_id && s.exam_id === student.exam_id);
          if (idx === -1) return [...prev, student];
          const next = [...prev];
          next[idx] = student;
          return next;
        });
        setStats(newStats);
        setSelectedStudentId((cur) => cur ?? student.student_id);
        setLastSync(new Date().toLocaleTimeString());
      }
    };

    return () => socket.close();
  }, []);

  // REST fallback: keeps UI correct even if WS misses a message
  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const [data, clipsData] = await Promise.all([fetchStudents(EXAM_ID), fetchClips(EXAM_ID)]);
        if (cancelled) return;
        if (Array.isArray(data.students)) setStudents(data.students);
        if (data.stats) setStats(data.stats);
        setSelectedStudentId((cur) => cur ?? (data.students?.[0]?.student_id ?? null));

        // Derive alerts from stored clips too (robust even if WS event is missed)
        const clips = Array.isArray(clipsData?.clips) ? clipsData.clips : [];
        setAlerts((prev) => {
          const seen = new Set(prev.map((a: any) => a.clip_id ?? a.id));
          const derived = clips
            .filter((c: any) => !seen.has(c.id))
            .map((c: any) => ({
              id: c.id,
              clip_id: c.id,
              student_id: c.student_id,
              student_name: data.students?.find((s: any) => s.student_id === c.student_id)?.name ?? c.student_id,
              reason: c.reason,
              confidence: c.confidence,
              timestamp: c.timestamp
            }));

          // newest first
          const next = [...derived.reverse(), ...prev];
          return next;
        });

        setLastSync(new Date().toLocaleTimeString());
      } catch {
        // ignore; shown via wsStatus and "no students" UI
      }
    };
    tick();
    const id = window.setInterval(tick, 2000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const onSelectClip = async (clipId: string) => {
    const clip = await fetchClip(EXAM_ID, clipId);
    setSelectedClip(clip);
  };

  const selectedStudent = useMemo(() => {
    if (!selectedStudentId) return null;
    return students.find((s) => s.student_id === selectedStudentId && s.exam_id === EXAM_ID) ?? null;
  }, [students, selectedStudentId]);

  return (
    <div className="grid lg:grid-cols-[2fr,1.2fr] gap-5">
      <div className="space-y-4">
        <div className="card flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold">Live exam overview</div>
            <div className="text-[11px] text-slate-400">Real-time student monitoring + AI alerts</div>
          </div>
          <div className="flex gap-4 text-xs">
            <div className="text-right">
              <div className="text-slate-400">Active students</div>
              <div className="text-lg font-semibold text-slate-50">{stats.active_students}</div>
            </div>
            <div className="text-right">
              <div className="text-slate-400">Alerts</div>
              <div className="text-lg font-semibold text-amber-300">{stats.alert_count}</div>
            </div>
            <div className="text-right">
              <div className="text-slate-400">Avg trust</div>
              <div className="text-lg font-semibold text-emerald-300">{stats.average_trust}</div>
            </div>
          </div>
        </div>

        <div className="card flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            Connection:{" "}
            <span
              className={
                wsStatus === "open"
                  ? "text-emerald-400"
                  : wsStatus === "connecting"
                  ? "text-amber-400"
                  : "text-red-400"
              }
            >
              {wsStatus}
            </span>
            {lastSync ? <span className="text-slate-500"> • last sync {lastSync}</span> : null}
          </div>
          <div className="text-[11px] text-slate-500">
            If this shows <span className="text-red-400">closed/error</span>, your backend isn’t reachable on{" "}
            <span className="font-mono">localhost:8000</span>.
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-semibold">Selected student live feed</div>
            <div className="text-[11px] text-slate-400">
              {selectedStudent ? (
                <>
                  <span className="font-medium text-slate-200">{selectedStudent.name}</span>{" "}
                  <span className="font-mono">({selectedStudent.student_id})</span>
                </>
              ) : (
                "No student selected"
              )}
            </div>
          </div>
          <div className="rounded-lg overflow-hidden border border-slate-800 bg-slate-950/80 aspect-video flex items-center justify-center">
            {selectedStudent?.last_frame ? (
              <img src={selectedStudent.last_frame} alt="live feed" className="w-full h-full object-cover" />
            ) : (
              <div className="text-[11px] text-slate-500 px-3 text-center">
                Waiting for frames… (student must be in “Exam in progress” with webcam running)
              </div>
            )}
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            This is a lightweight preview (server relays the latest frame from each 5-second packet).
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold">Students</div>
            <div className="text-[11px] text-slate-400 font-mono">{EXAM_ID}</div>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {students.length === 0 ? (
              <div className="text-[11px] text-slate-500">
                No students yet. Make sure the student completed selfie + started exam, and backend is running.
              </div>
            ) : (
              students.map((s) => (
                <StudentCard
                  key={`${s.exam_id}-${s.student_id}`}
                  student={s}
                  onClick={() => setSelectedStudentId(s.student_id)}
                />
              ))
            )}
          </div>
        </div>

        <ClipViewer clip={selectedClip} />
      </div>

      <div className="space-y-4">
        <AlertsPanel alerts={alerts} onSelectClip={onSelectClip} />
        <div className="card text-[11px] text-slate-400 space-y-1">
          <div className="text-xs font-semibold text-slate-200 mb-1">How to test</div>
          <div>
            Open <span className="font-mono">/teacher</span>, then <span className="font-mono">/student</span>, complete
            checklist + consent, take a selfie, then click <span className="font-medium">Simulate cheating</span>.
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
