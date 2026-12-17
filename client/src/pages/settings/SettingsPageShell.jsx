import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function SettingsPageShell({ title, children }) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24 font-sans text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-gray-100 bg-white px-4 py-4 dark:border-gray-800 dark:bg-gray-900">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-full bg-gray-50 p-2 transition hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700"
          aria-label="Go back"
        >
          <ArrowLeft size={20} className="text-gray-700 dark:text-gray-200" />
        </button>
        <h1 className="text-lg font-bold">{title}</h1>
      </header>
      <main className="mx-auto max-w-2xl space-y-4 p-4">{children}</main>
    </div>
  );
}
