import { useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, MessageCircle } from 'lucide-react';
import NotificationsPanel from '../components/activities/NotificationsPanel';
import MessagesPanel from '../components/activities/MessagesPanel';

const TABS = [
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'messages', label: 'Messages', icon: MessageCircle },
];

export default function Activities() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab')?.toLowerCase();
  const activeTab = TABS.some((tab) => tab.id === requestedTab)
    ? requestedTab
    : 'notifications';

  const handleTabChange = (nextTab) => {
    setSearchParams((current) => {
      const params = new URLSearchParams(current);
      params.set('tab', nextTab);
      return params;
    }, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-20 font-sans">
      <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-40">
        <button
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition"
        >
          <ArrowLeft size={20} className="text-gray-700" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">Activities</h1>
      </div>

      <div className="px-4 pt-4">
        <div className="flex bg-white rounded-xl border border-gray-100 p-1 max-w-md">
          {TABS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id)}
                aria-pressed={isActive}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${
                  isActive
                    ? 'bg-[#00A3FF] text-white shadow'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={14} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4">
        {activeTab === 'notifications' ? <NotificationsPanel /> : <MessagesPanel />}
      </div>
    </div>
  );
}
