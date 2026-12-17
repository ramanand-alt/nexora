export default function TypingIndicator() {
  return (
    <div className="mb-7 flex w-full items-start gap-3 sm:gap-4">
      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:h-11 sm:w-11">
        <img src="/logo.png" alt="Nexon AI" className="h-full w-full object-contain" />
      </div>
      <div className="flex items-center pt-1">
        <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
          <span className="typing-dot h-2 w-2 rounded-full bg-indigo-500" />
          <span className="typing-dot h-2 w-2 rounded-full bg-indigo-500" />
          <span className="typing-dot h-2 w-2 rounded-full bg-indigo-500" />
        </div>
      </div>
    </div>
  );
}
