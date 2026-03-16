import React, { useEffect, useMemo, useState } from "react";
import { joinExam, simulateCheating, uploadSelfie } from "../api";
import { useWebcamCapture } from "../hooks/useWebcamCapture";
import PreExamChecklist, { CHECKLIST_ITEMS } from "./PreExamChecklist";

const WS_BASE = "ws://localhost:8000";
const EXAM_ID = "exam-1";

type Step = "join" | "checklist" | "consent" | "selfie" | "exam" | "terminated";

const StudentExam: React.FC = () => {
  const [studentId, setStudentId] = useState("student-1");
  const [name, setName] = useState("John Doe");
  const [step, setStep] = useState<Step>("join");
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [wsStatus, setWsStatus] = useState<"not_connected" | "connecting" | "open" | "closed" | "error">(
    "not_connected"
  );

  const allChecklistDone = useMemo(
    () => CHECKLIST_ITEMS.every((i) => checklist[i]),
    [checklist]
  );

  const { videoRef, start, stop } = useWebcamCapture({
    onPacketReady: (frames) => {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          type: "monitoring_packet",
          payload: { timestamp: new Date().toISOString(), frames }
        })
      );
    }
  });

  useEffect(() => {
    return () => {
      stop();
      ws?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enableWebcam = async () => {
    try {
      await start();
    } catch {
      setStatusMessage("Could not access webcam. Please allow camera permissions.");
    }
  };

  const handleJoin = async () => {
    try {
      setStatusMessage(null);
      await joinExam(EXAM_ID, studentId, name);
      setStep("checklist");
    } catch {
      setStatusMessage("Backend not reachable. Start backend at http://localhost:8000");
    }
  };

  const goToConsent = async () => {
    if (!allChecklistDone) {
      setStatusMessage("Please complete the checklist first.");
      return;
    }
    setStep("consent");
  };

  const acceptConsent = () => {
    if (!consentAccepted) return;
    setStep("selfie");
  };

  const takeSelfieAndStart = async () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL("image/jpeg", 0.7);

    try {
      await uploadSelfie(EXAM_ID, studentId, image);
    } catch {
      setStatusMessage("Failed to upload selfie. Is the backend running?");
      return;
    }

    const socket = new WebSocket(`${WS_BASE}/ws/student/${EXAM_ID}/${studentId}`);
    setWsStatus("connecting");
    socket.onopen = () => {
      setWsStatus("open");
      setStatusMessage("Connected to proctoring server.");
    };
    socket.onclose = () => setWsStatus("closed");
    socket.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "exam_terminated") {
        setStep("terminated");
        stop();
        setStatusMessage(msg.reason);
      }
    };
    socket.onerror = () => {
      setWsStatus("error");
      setStatusMessage("WebSocket error. Is the backend running?");
    };
    setWs(socket);

    setStep("exam");
  };

  const triggerSim = async () => {
    try {
      await simulateCheating(EXAM_ID, studentId);
      setStatusMessage("Next 5-second packet will be marked as cheating.");
    } catch {
      setStatusMessage("Failed to trigger simulation. Is backend running?");
    }
  };

  return (
    <div className="grid md:grid-cols-[3fr,2fr] gap-6">
      <div className="space-y-4">
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Student exam</h2>
            <div className="text-[11px] text-slate-400">
              <span className="font-mono">{EXAM_ID}</span>{" "}
              <span className={wsStatus === "open" ? "text-emerald-400" : "text-slate-500"}>
                • {wsStatus}
              </span>
            </div>
          </div>

          {step === "join" && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400">
                Join the exam session. This prototype uses a single exam: <span className="font-mono">exam-1</span>.
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-300">Student ID</span>
                  <input
                    className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-sm"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-300">Name</span>
                  <input
                    className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-sm"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
              </div>
              <button
                onClick={handleJoin}
                className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium"
              >
                Join exam
              </button>
            </div>
          )}

          {step === "checklist" && (
            <div className="space-y-3">
              <PreExamChecklist value={checklist} onChange={setChecklist} />
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={enableWebcam}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs"
                >
                  Enable webcam
                </button>
                <button
                  onClick={goToConsent}
                  disabled={!allChecklistDone}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    allChecklistDone
                      ? "bg-indigo-500 hover:bg-indigo-400 text-white"
                      : "bg-slate-700 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {step === "consent" && (
            <div className="space-y-3">
              <div className="text-sm font-semibold">Monitoring consent</div>
              <p className="text-xs text-slate-300">
                You are being monitored by AI and a live proctor. Your webcam will be analyzed during the exam.
              </p>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                />
                I accept and consent to monitoring.
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setStep("checklist")}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs"
                >
                  Back
                </button>
                <button
                  onClick={acceptConsent}
                  disabled={!consentAccepted}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    consentAccepted
                      ? "bg-indigo-500 hover:bg-indigo-400 text-white"
                      : "bg-slate-700 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  Continue to selfie
                </button>
              </div>
            </div>
          )}

          {step === "selfie" && (
            <div className="space-y-3">
              <div className="text-sm font-semibold">Initial selfie</div>
              <p className="text-xs text-slate-300">
                This selfie becomes your thumbnail in the teacher dashboard.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={enableWebcam}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs"
                >
                  Ensure webcam is on
                </button>
                <button
                  onClick={takeSelfieAndStart}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-medium text-white"
                >
                  Capture selfie & start exam
                </button>
              </div>
            </div>
          )}

          {step === "exam" && (
            <div className="space-y-3">
              <div className="text-sm font-semibold">Exam in progress</div>
              <p className="text-xs text-slate-300">
                Webcam frames are captured at 1 fps and analyzed in 5-second packets.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={triggerSim}
                  className="px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-xs font-medium text-slate-900"
                >
                  Simulate cheating
                </button>
                <button
                  onClick={stop}
                  className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs"
                >
                  Pause webcam
                </button>
              </div>
              <div className="text-[11px] text-slate-400">
                Simulation marks the <span className="font-medium">next</span> 5-second packet as cheating, then resets.
              </div>
            </div>
          )}

          {step === "terminated" && (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-red-400">Exam terminated</div>
              <div className="text-xs text-slate-300">
                Exam terminated due to integrity violations.
              </div>
            </div>
          )}

          {statusMessage && <div className="text-[11px] text-slate-400">{statusMessage}</div>}
        </div>
      </div>

      <div className="space-y-4">
        <div className="card">
          <div className="flex justify-between items-center mb-2">
            <div className="text-sm font-semibold">Webcam preview</div>
            <div className="text-[11px] text-slate-400">Student side</div>
          </div>
          <div className="rounded-lg overflow-hidden border border-slate-800 bg-slate-950/80 aspect-video flex items-center justify-center">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
          </div>
          <div className="mt-2 text-[11px] text-slate-400">
            Tip: open <span className="font-mono">/teacher</span> in another tab to watch live updates.
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentExam;

