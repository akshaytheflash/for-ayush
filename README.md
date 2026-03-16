# AI Exam Proctoring (Minimal)

Lightweight local prototype:
- FastAPI backend (REST + WebSockets)
- React (Vite) + Tailwind frontend
- 1 fps webcam sampling, grouped into 5-second packets
- Simulation mode: student can trigger next packet as cheating

## Run backend

```bash
cd backend
pip install -r requirements.txt
python main.py
```

Backend runs on `http://localhost:8000`.

## Run frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`.

## Test flow

- Open `http://localhost:5173/teacher`
- Open `http://localhost:5173/student`
- Student: join → checklist → consent → selfie → exam
- Click **Simulate cheating** to generate an alert + clip in the teacher dashboard.

