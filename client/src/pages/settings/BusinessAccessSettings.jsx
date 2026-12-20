import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Building2, Search, X, Loader2, Trash2,
  ShieldCheck, UserPlus, Users, Check,
} from 'lucide-react';
import { api } from '../../lib/api';

const PERMISSIONS = [
  { id: 'full', label: 'Full access', description: 'Can manage everything in the business' },
  { id: 'jobs', label: 'Jobs', description: 'Can create, edit, and delete jobs' },
  { id: 'internships', label: 'Internships', description: 'Can manage internships' },
  { id: 'posts', label: 'Posts', description: 'Can manage business posts' },
  { id: 'events', label: 'Events', description: 'Can create and manage events' },
  { id: 'applicants', label: 'Applicants', description: 'Can view applicants and update their status' },
];

export default function BusinessAccessSettings() {
  const navigate = useNavigate();
  const token = localStorage.getItem('nexora_token');

  const [business, setBusiness] = useState(null);
  const [role, setRole] = useState(null);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [searchError, setSearchError] = useState('');
  const [pendingUser, setPendingUser] = useState(null);
  const [pendingPermissions, setPendingPermissions] = useState(['full']);
  const [pendingError, setPendingError] = useState('');
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingPermissions, setEditingPermissions] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    api.getMyBusiness(token)
      .then((result) => {
        if (!active) return null;
        if (!result?.hasBusiness || !result?.business?._id) {
          setBusiness(null);
          setManagers([]);
          return null;
        }

        setBusiness(result.business);
        setRole(result.role || 'owner');
        if (result.role === 'manager') return null;
        return api.listBusinessManagers(result.business._id, token);
      })
      .then((result) => {
        if (active && result) {
          setManagers(Array.isArray(result.managers) ? result.managers : []);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load business access');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const searchUsers = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setSearchError('');
    setResults([]);
    try {
      const result = await api.searchUsersForManager(query.trim(), token);
      setResults(Array.isArray(result) ? result : []);
    } catch (err) {
      setSearchError(err.message || 'User search failed');
    } finally {
      setSearching(false);
    }
  };

  const togglePermission = (setPermissions, permissionId) => {
    setPermissions((current) => {
      if (permissionId === 'full') {
        return current.includes('full') ? [] : ['full'];
      }
      const granular = current.filter((permission) => permission !== 'full');
      return granular.includes(permissionId)
        ? granular.filter((permission) => permission !== permissionId)
        : [...granular, permissionId];
    });
  };

  const addManager = async () => {
    if (!pendingUser || !business?._id || pendingPermissions.length === 0) return;
    setSaving(true);
    setPendingError('');
    try {
      const result = await api.addBusinessManager(
        business._id,
        pendingUser._id,
        pendingPermissions,
        token
      );
      setManagers(Array.isArray(result?.managers) ? result.managers : []);
      setPendingUser(null);
      setPendingPermissions(['full']);
      if (result?.notificationWarning) setError(result.notificationWarning);
    } catch (err) {
      setPendingError(err.message || 'Failed to grant business access');
    } finally {
      setSaving(false);
    }
  };

  const savePermissions = async () => {
    if (!editingUserId || !business?._id) return;
    setSaving(true);
    setError('');
    try {
      const result = await api.updateBusinessManager(
        business._id,
        editingUserId,
        editingPermissions,
        token
      );
      setManagers(Array.isArray(result?.managers) ? result.managers : []);
      setEditingUserId(null);
      setEditingPermissions([]);
    } catch (err) {
      setError(err.message || 'Failed to update manager permissions');
    } finally {
      setSaving(false);
    }
  };

  const removeManager = async (userId) => {
    if (!business?._id || !window.confirm("Remove this user's access to the business?")) return;
    setError('');
    try {
      await api.removeBusinessManager(business._id, userId, token);
      setManagers((current) =>
        current.filter((manager) => String(manager.user?._id || manager.user) !== String(userId))
      );
    } catch (err) {
      setError(err.message || 'Failed to remove manager');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#00A3FF]" size={28} />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="min-h-screen bg-[#F4F7FE] pb-24">
        <SettingsHeader navigate={navigate} />
        <div className="max-w-2xl mx-auto p-4">
          {error && (
            <div role="alert" className="mb-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center">
            <Building2 size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-500">You need to own a business to manage its access.</p>
            <button
              onClick={() => navigate('/business')}
              className="mt-4 px-4 py-2 rounded-xl text-sm font-bold text-white bg-[#00A3FF]"
            >
              Go to Business
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24">
      <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
        <button
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="p-2 bg-gray-50 rounded-full hover:bg-gray-100 transition"
        >
          <ArrowLeft size={20} className="text-gray-700" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-gray-900">Business Access</h1>
          <p className="text-[11px] text-gray-500 truncate">{business.brandName || business.legalName}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {role === 'manager' ? (
          <div className="rounded-2xl border border-blue-100 bg-white p-6 text-center">
            <ShieldCheck size={36} className="mx-auto mb-3 text-[#00A3FF]" />
            <h2 className="text-sm font-bold text-gray-900">Manager access</h2>
            <p className="mt-2 text-sm text-gray-500">
              Only the business owner can view or manage business access.
            </p>
            <button
              onClick={() => navigate('/business')}
              className="mt-4 rounded-xl bg-[#00A3FF] px-4 py-2 text-sm font-bold text-white"
            >
              Go to Business Dashboard
            </button>
          </div>
        ) : (
          <>
        {error && (
          <div role="alert" className="bg-red-50 text-red-700 text-sm rounded-xl p-3">
            {error}
          </div>
        )}

        <button
          onClick={() => {
            setSearchOpen(true);
            setQuery('');
            setResults([]);
            setSearchError('');
            setError('');
          }}
          className="w-full flex items-center justify-center gap-2 bg-[#00A3FF] text-white py-3 rounded-xl font-bold text-sm"
        >
          <UserPlus size={16} /> Add a Manager
        </button>

        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
            <Users size={16} className="text-[#00A3FF]" />
            <h2 className="text-sm font-bold text-gray-900">Managers ({managers.length})</h2>
          </div>
          {managers.length === 0 ? (
            <p className="p-6 text-center text-xs text-gray-400">
              No managers yet. Add someone to help manage your business.
            </p>
          ) : managers.map((manager) => {
            const user = manager.user && typeof manager.user === 'object' ? manager.user : {};
            const userId = String(user._id || manager.user);
            const isEditing = editingUserId === userId;
            const permissions = isEditing ? editingPermissions : (manager.permissions || []);

            return (
              <div key={userId} className="p-4 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <img
                    src={user.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.name || 'U')}`}
                    alt=""
                    className="w-10 h-10 rounded-full border border-gray-200"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{user.name || 'User'}</p>
                    <p className="text-[11px] text-gray-500 truncate">{user.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingUserId(userId);
                      setEditingPermissions(manager.permissions || []);
                    }}
                    className="text-xs font-bold text-[#00A3FF] hover:underline"
                  >
                    {isEditing ? 'Editing' : 'Edit'}
                  </button>
                  <button
                    onClick={() => removeManager(userId)}
                    aria-label={`Remove ${user.name || 'user'} access`}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 mt-2">
                  {permissions.length === 0 ? (
                    <span className="text-[10px] text-gray-400">No permissions</span>
                  ) : permissions.map((permission) => (
                    <span key={permission} className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {PERMISSIONS.find((item) => item.id === permission)?.label || permission}
                    </span>
                  ))}
                </div>

                {isEditing && (
                  <div className="mt-3 space-y-2 bg-gray-50 rounded-xl p-3">
                    {PERMISSIONS.map((permission) => (
                      <label key={permission.id} className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingPermissions.includes(permission.id)}
                          onChange={() => togglePermission(setEditingPermissions, permission.id)}
                          className="mt-0.5 w-4 h-4"
                        />
                        <div>
                          <p className="text-xs font-bold text-gray-800">{permission.label}</p>
                          <p className="text-[10px] text-gray-500">{permission.description}</p>
                        </div>
                      </label>
                    ))}
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => setEditingUserId(null)}
                        className="flex-1 py-2 rounded-lg text-xs font-bold text-gray-600 bg-white border border-gray-200"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={savePermissions}
                        disabled={saving}
                        className="flex-1 py-2 rounded-lg text-xs font-bold text-white bg-[#00A3FF] disabled:opacity-50"
                      >
                        {saving ? 'Saving…' : 'Save'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
          </>
        )}
      </div>

      {role !== 'manager' && searchOpen && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h3 className="text-base font-bold">Add a Manager</h3>
              <button onClick={() => setSearchOpen(false)} aria-label="Close search" className="p-1.5 rounded-full hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5">
                <Search size={16} className="text-gray-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter') searchUsers(); }}
                  placeholder="Search users by name or email..."
                  aria-label="Search users by name or email"
                  className="flex-1 bg-transparent text-sm outline-none"
                />
                {searching && <Loader2 size={14} className="animate-spin text-gray-400" />}
              </div>
              {searchError && (
                <p role="alert" className="mt-2 text-xs text-red-600">{searchError}</p>
              )}
              <button
                onClick={searchUsers}
                disabled={searching || !query.trim()}
                className="mt-2 w-full py-2 rounded-xl text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50"
              >
                Search
              </button>
            </div>
            <div className="overflow-y-auto flex-1 px-2 pb-3">
              {results.length === 0 && query && !searching ? (
                <p className="text-xs text-gray-400 text-center py-6">No users found</p>
              ) : results.map((user) => (
                <button
                  key={user._id}
                  onClick={() => {
                    setPendingUser(user);
                    setPendingPermissions(['full']);
                    setPendingError('');
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 text-left"
                >
                  <img
                    src={user.profileImageUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.name || 'U')}`}
                    alt=""
                    className="w-10 h-10 rounded-full border border-gray-200"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{user.name}</p>
                    <p className="text-[10px] text-gray-500 truncate">{user.email}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {role !== 'manager' && pendingUser && (
        <div className="fixed inset-0 z-[110] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-base font-bold">Permissions for {pendingUser.name}</h3>
              <button onClick={() => setPendingUser(null)} aria-label="Close permissions" className="p-1.5 rounded-full hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {pendingError && (
                <p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-700">
                  {pendingError}
                </p>
              )}
              {PERMISSIONS.map((permission) => (
                <label key={permission.id} className="flex items-start gap-2 cursor-pointer p-2 rounded-lg hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={pendingPermissions.includes(permission.id)}
                    onChange={() => togglePermission(setPendingPermissions, permission.id)}
                    className="mt-0.5 w-4 h-4"
                  />
                  <div>
                    <p className="text-xs font-bold text-gray-800">{permission.label}</p>
                    <p className="text-[10px] text-gray-500">{permission.description}</p>
                  </div>
                </label>
              ))}
            </div>
            <div className="p-4 border-t border-gray-100 flex gap-2">
              <button
                onClick={() => setPendingUser(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-gray-600 bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={addManager}
                disabled={saving || pendingPermissions.length === 0}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-[#00A3FF] disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                {saving ? 'Adding…' : 'Grant Access'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingsHeader({ navigate }) {
  return (
    <div className="bg-white px-4 py-4 flex items-center gap-4 border-b border-gray-100 sticky top-0 z-50">
      <button onClick={() => navigate(-1)} aria-label="Back" className="p-2 bg-gray-50 rounded-full">
        <ArrowLeft size={20} />
      </button>
      <h1 className="text-lg font-bold">Business Access</h1>
      <ShieldCheck size={18} className="ml-auto text-[#00A3FF]" />
    </div>
  );
}
