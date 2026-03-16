import React from "react";

interface Props {
  clip: any | null;
}

const ClipViewer: React.FC<Props> = ({ clip }) => {
  if (!clip) {
    return (
      <div className="card">
        <div className="text-sm font-semibold mb-1">Flagged clip</div>
        <div className="text-[11px] text-slate-500">Select an alert to review the clip frames.</div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-1">
        <div className="text-sm font-semibold">Flagged clip</div>
        <div className="text-[10px] text-slate-400 font-mono">
          {new Date(clip.timestamp).toLocaleTimeString()}
        </div>
      </div>
      <div className="text-[11px] text-slate-400 mb-2">
        Reason: <span className="text-slate-200">{clip.reason}</span> • Confidence:{" "}
        {(clip.confidence * 100).toFixed(0)}%
      </div>
      <div className="grid grid-cols-5 gap-1">
        {clip.frames.map((f: string, idx: number) => (
          <div
            key={idx}
            className="aspect-[4/3] rounded-md overflow-hidden bg-slate-900 border border-slate-800"
          >
            <img src={f} alt={`frame-${idx}`} className="h-full w-full object-cover" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default ClipViewer;

