import { Clock, MessageSquare } from 'lucide-react';
import SettingsPageShell from './SettingsPageShell';

export default function HelpSupport() {
  return (
    <SettingsPageShell title="Help and Support">
      <section className="rounded-2xl border border-gray-100 bg-white p-8 text-center dark:border-gray-800 dark:bg-gray-900">
        <MessageSquare size={40} className="mx-auto mb-3 text-[#00A3FF]" />
        <h2 className="mb-1 text-lg font-bold">Chat with Support</h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Direct chat with the Nexora support team is coming soon.
        </p>
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <Clock size={13} /> Coming Soon
        </span>
      </section>
    </SettingsPageShell>
  );
}
