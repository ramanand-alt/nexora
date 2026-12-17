import { Code2, Search, Lightbulb, GraduationCap, ArrowUpRight } from 'lucide-react';

const suggestions = [
  { icon: Code2, title: 'Write code', prompt: 'Help me write a modern React application.' },
  { icon: Search, title: 'Explore the web', prompt: 'Tell me about the latest technology trends.' },
  { icon: Lightbulb, title: 'Get creative', prompt: 'Give me some creative startup business ideas.' },
  { icon: GraduationCap, title: 'Learn something', prompt: 'Explain artificial intelligence in simple words.' },
];

export default function WelcomeScreen({ onSuggestion }) {
  return (
    <div className="relative flex min-h-full w-full items-center justify-center overflow-hidden bg-[#fafbff] px-4 py-6 sm:px-6">
      <main className="relative z-10 mx-auto w-full max-w-xl">
        <div className="mb-5 flex justify-center sm:mb-7">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white bg-white p-2 shadow-lg sm:h-16 sm:w-16">
            <img src="/logo.png" alt="Nexon AI" className="h-full w-full object-contain" />
          </div>
        </div>
        <div className="mb-7 text-center sm:mb-9">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Meet <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">Nexon AI</span>
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
          {suggestions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => onSuggestion?.(item.prompt)}
                className="group flex min-h-[92px] items-center gap-2.5 rounded-xl border border-slate-100 bg-white/90 p-3 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg sm:min-h-[105px] sm:gap-3 sm:rounded-2xl sm:p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 sm:h-11 sm:w-11 sm:rounded-xl">
                  <Icon size={19} />
                </div>
                <span className="min-w-0 flex-1 text-xs font-semibold leading-snug text-slate-800 sm:text-sm">{item.title}</span>
                <ArrowUpRight size={15} className="shrink-0 text-slate-300 group-hover:text-blue-600" />
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
