import { Circle } from 'lucide-react';

const FIELD_LABELS = {
  dob: 'Date of Birth',
  username: 'Username',
  mobile: 'Mobile Number',
  country: 'Country',
  province: 'Province',
  district: 'District',
  municipality: 'Municipality / Rural Municipality',
  tole: 'Tole / Street',
};

export default function ProfileCompletionPopup({ user, onComplete, onLater }) {
  const missing = user?.profileMissingFields || [];
  const totalMandatory = 8;
  const done = totalMandatory - missing.length;
  const percent = Math.round((done / totalMandatory) * 100);

  if (missing.length === 0) return null;

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1 flex items-center justify-between text-xs font-bold text-gray-600">
          <span>{done} of {totalMandatory} complete</span>
          <span>{percent}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-[#00A3FF] transition-all" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <div>
        <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-gray-500">Still missing</p>
        <ul className="space-y-1">
          {missing.map((field) => (
            <li key={field} className="flex items-center gap-2 text-sm text-gray-700">
              <Circle size={8} className="fill-amber-400 text-amber-400" />
              {FIELD_LABELS[field] || field}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex gap-2 pt-1">
        <button onClick={onLater} className="flex-1 rounded-xl bg-gray-100 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-200">Later</button>
        <button onClick={onComplete} className="flex-1 rounded-xl bg-[#00A3FF] py-2.5 text-sm font-bold text-white hover:bg-blue-600">Complete now</button>
      </div>
    </div>
  );
}
