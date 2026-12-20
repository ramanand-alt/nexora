import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import MessagesPanel from '../components/activities/MessagesPanel';

export default function Messages() {
  const navigate = useNavigate();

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
        <h1 className="text-lg font-bold text-gray-900">Messages</h1>
      </div>

      <div className="px-4 pt-4">
        <MessagesPanel />
      </div>
    </div>
  );
}
