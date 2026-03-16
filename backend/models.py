from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime


class MonitoringPacket(BaseModel):
    student_id: str
    exam_id: str
    timestamp: datetime
    frames: List[str]  # base64 data URLs


class CheatingAnalysisResult(BaseModel):
    cheating_detected: bool
    reason: str
    confidence: float


class StoredClip(BaseModel):
    id: str
    student_id: str
    exam_id: str
    timestamp: datetime
    frames: List[str]
    reason: str
    confidence: float


class StudentSelfie(BaseModel):
    student_id: str
    exam_id: str
    timestamp: datetime
    image_base64: str


class StudentPublicState(BaseModel):
    student_id: str
    exam_id: str
    name: str
    trust_score: int
    status: str  # "pre_exam", "monitoring", "terminated"
    thumbnail: Optional[str] = None  # selfie
    last_frame: Optional[str] = None  # small live preview


class TeacherAlert(BaseModel):
    id: str
    exam_id: str
    student_id: str
    student_name: str
    reason: str
    confidence: float
    timestamp: datetime
    clip_id: str

