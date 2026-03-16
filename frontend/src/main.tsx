import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import App from "./App";
import "./styles/index.css";
import StudentExam from "./components/StudentExam";
import TeacherDashboard from "./components/TeacherDashboard";

const Root = () => (
  <BrowserRouter>
    <App>
      <Routes>
        <Route
          path="/"
          element={
            <div className="flex flex-col gap-4 items-center justify-center h-[70vh]">
              <h1 className="text-3xl font-semibold">AI Exam Proctoring</h1>
              <div className="flex gap-4">
                <Link
                  to="/student"
                  className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium"
                >
                  Student View
                </Link>
                <Link
                  to="/teacher"
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-sm font-medium"
                >
                  Teacher Dashboard
                </Link>
              </div>
              <div className="text-xs text-slate-400 max-w-lg text-center">
                Demo flow: open Teacher Dashboard, then Student View. Use the student
                “Simulate cheating” button to generate alerts + clips.
              </div>
            </div>
          }
        />
        <Route path="/student" element={<StudentExam />} />
        <Route path="/teacher" element={<TeacherDashboard />} />
      </Routes>
    </App>
  </BrowserRouter>
);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);

