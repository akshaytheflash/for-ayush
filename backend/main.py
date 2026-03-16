from __future__ import annotations

from datetime import datetime
import uuid
from typing import Dict, List, Set, Tuple

from fastapi import Body, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from models import (
    CheatingAnalysisResult,
    MonitoringPacket,
    StoredClip,
    StudentPublicState,
    StudentSelfie,
    TeacherAlert,
)

app = FastAPI(title="AI Exam Proctoring (Minimal)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # local dev only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- In-memory state (simple + ephemeral) ----

ExamId = str
StudentId = str
Key = Tuple[ExamId, StudentId]

teacher_connections: Dict[ExamId, Set[WebSocket]] = {}
student_connections: Dict[Key, WebSocket] = {}

students: Dict[Key, StudentPublicState] = {}
clips_by_exam: Dict[ExamId, List[StoredClip]] = {}

# (exam_id, student_id) -> True means next packet is cheating
simulate_cheating_flag: Dict[Key, bool] = {}


async def broadcast_to_teachers(exam_id: str, message: dict):
    conns = list(teacher_connections.get(exam_id, set()))
    dead: List[WebSocket] = []
    for ws in conns:
        try:
            await ws.send_json(message)
        except Exception:
            dead.append(ws)
    for ws in dead:
        teacher_connections.get(exam_id, set()).discard(ws)


def compute_teacher_stats(exam_id: str):
    exam_students = [s for (e, _), s in students.items() if e == exam_id]
    if not exam_students:
        return {
            "active_students": 0,
            "alert_count": len(clips_by_exam.get(exam_id, [])),
            "average_trust": 0,
        }
    avg_trust = sum(s.trust_score for s in exam_students) / len(exam_students)
    return {
        "active_students": len(exam_students),
        "alert_count": len(clips_by_exam.get(exam_id, [])),
        "average_trust": round(avg_trust, 1),
    }


def analyze_frames(packet: MonitoringPacket, force_cheating: bool) -> CheatingAnalysisResult:
    # TODO: replace with real model call (HTTP, SDK, etc.)
    if force_cheating:
        return CheatingAnalysisResult(
            cheating_detected=True,
            reason="SIMULATED CHEATING EVENT",
            confidence=1.0,
        )
    return CheatingAnalysisResult(
        cheating_detected=False,
        reason="No cheating detected (stub model).",
        confidence=0.1,
    )


async def handle_monitoring_packet(packet: MonitoringPacket):
    key: Key = (packet.exam_id, packet.student_id)
    student = students.get(key)
    if not student:
        return

    force_cheating = simulate_cheating_flag.get(key, False)
    if force_cheating:
        simulate_cheating_flag[key] = False

    analysis = analyze_frames(packet, force_cheating=force_cheating)

    # lightweight live preview on teacher side
    student.last_frame = packet.frames[-1] if packet.frames else None

    # Storage logic: only store if cheating
    if analysis.cheating_detected:
        student.trust_score += 5

        clip = StoredClip(
            id=str(uuid.uuid4()),
            student_id=packet.student_id,
            exam_id=packet.exam_id,
            timestamp=packet.timestamp,
            frames=packet.frames,
            reason=analysis.reason,
            confidence=analysis.confidence,
        )
        clips_by_exam.setdefault(packet.exam_id, []).append(clip)

        alert = TeacherAlert(
            id=str(uuid.uuid4()),
            exam_id=packet.exam_id,
            student_id=packet.student_id,
            student_name=student.name,
            reason=analysis.reason,
            confidence=analysis.confidence,
            timestamp=packet.timestamp,
            clip_id=clip.id,
        )

        await broadcast_to_teachers(
            packet.exam_id,
            {
                "type": "cheating_alert",
                "payload": {
                    "alert": alert.model_dump(),
                    "student": student.model_dump(),
                    "stats": compute_teacher_stats(packet.exam_id),
                },
            },
        )

    # Auto-terminate at trust >= 100
    if student.trust_score >= 100 and student.status != "terminated":
        student.status = "terminated"

        ws = student_connections.get(key)
        if ws:
            try:
                await ws.send_json(
                    {
                        "type": "exam_terminated",
                        "reason": "Exam terminated due to integrity violations.",
                    }
                )
            except Exception:
                pass

        await broadcast_to_teachers(
            packet.exam_id,
            {
                "type": "student_terminated",
                "payload": {
                    "student": student.model_dump(),
                    "stats": compute_teacher_stats(packet.exam_id),
                },
            },
        )
        return

    await broadcast_to_teachers(
        packet.exam_id,
        {
            "type": "student_update",
            "payload": {
                "student": student.model_dump(),
                "stats": compute_teacher_stats(packet.exam_id),
            },
        },
    )


# ---- REST ----


@app.post("/api/exams/{exam_id}/join")
async def join_exam(exam_id: str, student_id: str = Body(...), name: str = Body(...)):
    key: Key = (exam_id, student_id)
    if key not in students:
        students[key] = StudentPublicState(
            student_id=student_id,
            exam_id=exam_id,
            name=name,
            trust_score=0,
            status="pre_exam",
            thumbnail=None,
            last_frame=None,
        )
    return {"status": "ok", "student": students[key].model_dump()}


@app.post("/api/exams/{exam_id}/students/{student_id}/selfie")
async def upload_selfie(exam_id: str, student_id: str, payload: StudentSelfie):
    key: Key = (exam_id, student_id)
    student = students.get(key)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    student.thumbnail = payload.image_base64
    student.status = "monitoring"

    await broadcast_to_teachers(
        exam_id,
        {
            "type": "student_joined",
            "payload": {"student": student.model_dump(), "stats": compute_teacher_stats(exam_id)},
        },
    )
    return {"status": "ok"}


@app.post("/api/exams/{exam_id}/students/{student_id}/simulate-cheating")
async def simulate_cheating(exam_id: str, student_id: str):
    key: Key = (exam_id, student_id)
    if key not in students:
        raise HTTPException(status_code=404, detail="Student not found")
    simulate_cheating_flag[key] = True
    return {"status": "ok", "message": "Next 5-second packet will be marked as cheating."}


@app.get("/api/exams/{exam_id}/clips")
async def list_clips(exam_id: str):
    return {"clips": [c.model_dump() for c in clips_by_exam.get(exam_id, [])]}


@app.get("/api/exams/{exam_id}/clips/{clip_id}")
async def get_clip(exam_id: str, clip_id: str):
    for clip in clips_by_exam.get(exam_id, []):
        if clip.id == clip_id:
            return clip
    raise HTTPException(status_code=404, detail="Clip not found")


@app.get("/api/exams/{exam_id}/students")
async def list_students(exam_id: str):
    exam_students = [s.model_dump() for (e, _), s in students.items() if e == exam_id]
    return {"students": exam_students, "stats": compute_teacher_stats(exam_id)}


# ---- WebSockets ----


@app.websocket("/ws/student/{exam_id}/{student_id}")
async def ws_student(websocket: WebSocket, exam_id: str, student_id: str):
    await websocket.accept()
    key: Key = (exam_id, student_id)
    student_connections[key] = websocket
    try:
        while True:
            data = await websocket.receive_json()
            if data.get("type") == "monitoring_packet":
                payload = data.get("payload") or {}
                packet = MonitoringPacket(
                    student_id=student_id,
                    exam_id=exam_id,
                    timestamp=datetime.fromisoformat(payload["timestamp"]),
                    frames=payload.get("frames", []),
                )
                await handle_monitoring_packet(packet)
    except WebSocketDisconnect:
        student_connections.pop(key, None)


@app.websocket("/ws/teacher/{exam_id}")
async def ws_teacher(websocket: WebSocket, exam_id: str):
    await websocket.accept()
    teacher_connections.setdefault(exam_id, set()).add(websocket)

    snapshot_students = [s.model_dump() for (e, _), s in students.items() if e == exam_id]
    snapshot_clips = [c.model_dump() for c in clips_by_exam.get(exam_id, [])]
    await websocket.send_json(
        {
            "type": "initial_state",
            "payload": {
                "students": snapshot_students,
                "stats": compute_teacher_stats(exam_id),
                "clips": snapshot_clips,
            },
        }
    )

    try:
        while True:
            _ = await websocket.receive_text()
    except WebSocketDisconnect:
        teacher_connections.get(exam_id, set()).discard(websocket)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

