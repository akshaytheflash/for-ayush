import React from "react";

interface Props {
  value: Record<string, boolean>;
  onChange: (value: Record<string, boolean>) => void;
}

export const CHECKLIST_ITEMS = [
  "Webcam is working",
  "Face clearly visible",
  "Good lighting",
  "No other people in room",
  "No phones or secondary devices",
  "Stable internet connection"
] as const;

const PreExamChecklist: React.FC<Props> = ({ value, onChange }) => {
  const allChecked = CHECKLIST_ITEMS.every((item) => value[item]);

  const toggle = (item: string) => {
    onChange({ ...value, [item]: !value[item] });
  };

  return (
    <div className="card space-y-4">
      <h2 className="text-lg font-semibold">Pre-exam checklist</h2>
      <p className="text-xs text-slate-400">
        Please confirm each item before you start. This mirrors real proctoring flows.
      </p>
      <ul className="space-y-2">
        {CHECKLIST_ITEMS.map((item) => (
          <li key={item} className="flex items-center gap-2">
            <button
              type="button"
              className={`h-4 w-4 border rounded-sm flex items-center justify-center text-[10px] ${
                value[item] ? "bg-emerald-500 border-emerald-500" : "border-slate-500"
              }`}
              onClick={() => toggle(item)}
            >
              {value[item] ? "✓" : ""}
            </button>
            <span className="text-sm text-slate-200">{item}</span>
          </li>
        ))}
      </ul>
      <div className="text-xs text-slate-400">
        Status:{" "}
        <span className={allChecked ? "text-emerald-400" : "text-amber-400"}>
          {allChecked ? "Ready" : "Incomplete"}
        </span>
      </div>
    </div>
  );
};

export default PreExamChecklist;

