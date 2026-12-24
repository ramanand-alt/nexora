import { useEffect, useState } from 'react';
import API from '../lib/api';
import { DollarSign, Loader2, Save } from 'lucide-react';

export default function ManagePricing() {
  const [plans, setPlans] = useState([]);
  const [pricing, setPricing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([API.get('/manage/plans'), API.get('/manage/pricing')])
      .then(([plansResult, pricingResult]) => {
        setPlans(plansResult.data || []);
        setPricing(pricingResult.data || []);
      })
      .catch((err) => alert(err.response?.data?.error || 'Failed to load pricing'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const updatePlan = async (plan) => {
    setSavingKey(plan.key);
    try {
      await API.put(`/manage/plans/${plan.key}`, {
        priceMonthly: plan.priceMonthly,
        priceYearly: plan.priceYearly,
        active: plan.active,
      });
      alert('Plan updated');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update plan');
    } finally {
      setSavingKey('');
    }
  };

  const updatePricing = async (item) => {
    setSavingKey(item.key);
    try {
      await API.put(`/manage/pricing/${item.key}`, {
        basePricePerDay: item.basePricePerDay,
        discountPercent: item.discountPercent,
        vatPercent: item.vatPercent,
        minDays: item.minDays,
        maxDays: item.maxDays,
        active: item.active,
      });
      alert('Pricing updated');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update pricing');
    } finally {
      setSavingKey('');
    }
  };

  if (loading) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-[#00A3FF]" /></div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-1">
        <DollarSign className="text-[#00A3FF]" /> Plans &amp; Pricing
      </h1>
      <p className="text-sm text-gray-500 mb-6">Configure subscription prices and promotion costs.</p>

      <h2 className="text-lg font-bold text-gray-900 mb-3">Subscription Plans</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {plans.map((plan) => (
          <div key={plan.key} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <h3 className="font-bold text-gray-900">{plan.name}</h3>
            <p className="text-xs text-gray-500 mb-4 capitalize">{plan.key}</p>
            <label className="block text-xs font-bold text-gray-700 mb-1">Monthly price (NPR)</label>
            <input
              type="number"
              value={plan.priceMonthly}
              onChange={(e) => setPlans((prev) => prev.map((item) => item.key === plan.key ? { ...item, priceMonthly: e.target.value } : item))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm mb-2"
            />
            <label className="block text-xs font-bold text-gray-700 mb-1">Yearly price (NPR)</label>
            <input
              type="number"
              value={plan.priceYearly}
              onChange={(e) => setPlans((prev) => prev.map((item) => item.key === plan.key ? { ...item, priceYearly: e.target.value } : item))}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm mb-3"
            />
            <button
              onClick={() => updatePlan(plan)}
              disabled={savingKey === plan.key}
              className="w-full py-2.5 rounded-xl text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {savingKey === plan.key ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
            </button>
          </div>
        ))}
      </div>

      <h2 className="text-lg font-bold text-gray-900 mb-3">Promotion &amp; Boost Pricing</h2>
      <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto shadow-sm">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs font-bold uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Item</th>
              <th className="px-4 py-3">Base/day</th>
              <th className="px-4 py-3">Discount %</th>
              <th className="px-4 py-3">VAT %</th>
              <th className="px-4 py-3">Min</th>
              <th className="px-4 py-3">Max</th>
              <th className="px-4 py-3">Active</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {pricing.map((item) => (
              <tr key={item.key}>
                <td className="px-4 py-3 font-bold text-gray-900">{item.label}</td>
                {[
                  ['basePricePerDay', 'w-20'],
                  ['discountPercent', 'w-16'],
                  ['vatPercent', 'w-16'],
                  ['minDays', 'w-16'],
                  ['maxDays', 'w-16'],
                ].map(([field, width]) => (
                  <td key={field} className="px-4 py-3">
                    <input
                      type="number"
                      value={item[field]}
                      onChange={(e) => setPricing((prev) => prev.map((row) => row.key === item.key ? { ...row, [field]: e.target.value } : row))}
                      className={`${width} border border-gray-200 rounded-lg px-2 py-1 text-sm`}
                    />
                  </td>
                ))}
                <td className="px-4 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={item.active}
                    onChange={(e) => setPricing((prev) => prev.map((row) => row.key === item.key ? { ...row, active: e.target.checked } : row))}
                  />
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => updatePricing(item)}
                    disabled={savingKey === item.key}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#00A3FF] disabled:opacity-50"
                  >
                    {savingKey === item.key ? '...' : 'Save'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
