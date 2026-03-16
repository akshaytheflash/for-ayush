import React from "react";

interface Props {
  alerts: any[];
  onSelectClip: (clipId: string) => void;
}

const AlertsPanel: React.FC<Props> = ({ alerts, onSelectClip }) => {
  return (
    <div className="card h-full flex flex-col">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm font-semibold">Alerts</div>
        <div className="text-[11px] text-slate-400">{alerts.length}</div>
      </div>
      <div className="flex-1 overflow-y-auto space-y-2">
        {alerts.length === 0 && (
          <div className="text-[11px] text-slate-500">No cheating alerts yet.</div>
        )}
        {alerts.map((a) => (
          <button
            key={a.id}
            onClick={() => onSelectClip(a.clip_id)}
            className="w-full text-left text-xs bg-slate-900/80 border border-slate-800 rounded-md px-2 py-1.5 hover:border-amber-400/60"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-amber-300">{a.student_name}</span>
              <span className="text-[10px] text-slate-400">
                {new Date(a.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-slate-300">{a.reason}</div>
            <div className="mt-0.5 text-[10px] text-slate-400">
              Confidence: {(a.confidence * 100).toFixed(0)}%
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default AlertsPanel;

