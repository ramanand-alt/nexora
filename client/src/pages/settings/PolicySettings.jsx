import { useLocation } from 'react-router-dom';
import { POLICIES } from '../../policies';
import SettingsPageShell from './SettingsPageShell';

export default function PolicySettings() {
  const { pathname } = useLocation();
  const slug = pathname.endsWith('/privacy') ? 'privacy-policy' : 'terms-and-conditions';
  const policy = POLICIES.find((item) => item.slug === slug);

  return (
    <SettingsPageShell title={policy?.title || 'Policies'}>
      <article className="rounded-2xl border border-gray-100 bg-white px-5 py-6 text-[15px] leading-relaxed text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 sm:px-8">
        <div className="[&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-gray-900 [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-gray-900 [&_li]:mb-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 dark:[&_h2]:text-gray-100 dark:[&_h3]:text-gray-100">
          {policy?.content}
        </div>
      </article>
    </SettingsPageShell>
  );
}
