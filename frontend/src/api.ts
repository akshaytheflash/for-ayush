const API_BASE = "http://localhost:8000";

export async function joinExam(examId: string, studentId: string, name: string) {
  const res = await fetch(`${API_BASE}/api/exams/${examId}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ student_id: studentId, name })
  });
  if (!res.ok) throw new Error("Failed to join exam");
  return res.json();
}

export async function uploadSelfie(examId: string, studentId: string, imageBase64: string) {
  const res = await fetch(`${API_BASE}/api/exams/${examId}/students/${studentId}/selfie`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      student_id: studentId,
      exam_id: examId,
      timestamp: new Date().toISOString(),
      image_base64: imageBase64
    })
  });
  if (!res.ok) throw new Error("Failed to upload selfie");
  return res.json();
}

export async function simulateCheating(examId: string, studentId: string) {
  const res = await fetch(`${API_BASE}/api/exams/${examId}/students/${studentId}/simulate-cheating`, {
    method: "POST"
  });
  if (!res.ok) throw new Error("Failed to simulate cheating");
  return res.json();
}

export async function fetchClip(examId: string, clipId: string) {
  const res = await fetch(`${API_BASE}/api/exams/${examId}/clips/${clipId}`);
  if (!res.ok) throw new Error("Failed to fetch clip");
  return res.json();
}

export async function fetchStudents(examId: string) {
  const res = await fetch(`${API_BASE}/api/exams/${examId}/students`);
  if (!res.ok) throw new Error("Failed to fetch students");
  return res.json();
}

export async function fetchClips(examId: string) {
  const res = await fetch(`${API_BASE}/api/exams/${examId}/clips`);
  if (!res.ok) throw new Error("Failed to fetch clips");
  return res.json();
}

