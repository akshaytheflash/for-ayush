import React from "react";

interface Props {
  children: React.ReactNode;
}

const App: React.FC<Props> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-500 flex items-center justify-center text-xs font-bold text-white">
              AI
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight">Nova Proctor</div>
              <div className="text-xs text-slate-400">Lightweight AI exam proctoring</div>
            </div>
          </div>
          <div className="text-xs text-slate-400">Local Dev • FastAPI + React</div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">{children}</main>

      <footer className="border-t border-slate-900/80 text-xs text-slate-500 py-3 text-center">
        Prototype • do not use for production
      </footer>
    </div>
  );
};

export default App;

