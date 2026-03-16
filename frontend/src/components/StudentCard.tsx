import React from "react";

interface Props {
  student: any;
  onClick?: () => void;
}

const StudentCard: React.FC<Props> = ({ student, onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card w-full text-left hover:border-indigo-500/60 hover:bg-slate-900 transition-colors"
    >
      <div className="flex gap-3">
        <div className="relative h-14 w-14 rounded-lg overflow-hidden bg-slate-800">
          {student.thumbnail ? (
            <img src={student.thumbnail} alt={student.name} className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-[10px] text-slate-400">
              No selfie
            </div>
          )}
          {student.last_frame && (
            <div className="absolute bottom-0 right-0 h-6 w-10 border border-slate-900 rounded-tl-md overflow-hidden bg-black/80">
              <img src={student.last_frame} alt="live preview" className="h-full w-full object-cover" />
            </div>
          )}
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">{student.name}</div>
            <div className="text-[10px] text-slate-400 font-mono">{student.student_id}</div>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <div>
              <span className="text-slate-400">Trust</span>{" "}
              <span
                className={
                  student.trust_score >= 80
                    ? "text-red-400"
                    : student.trust_score >= 40
                    ? "text-amber-400"
                    : "text-emerald-400"
                }
              >
                {student.trust_score} / 100
              </span>
            </div>
            <div className="text-[11px] text-slate-400 capitalize">{student.status}</div>
          </div>
        </div>
      </div>
    </button>
  );
};

export default StudentCard;

