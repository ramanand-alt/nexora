import { useEffect, useState } from 'react';
import { Brain, Plus, Trash2 } from 'lucide-react';
import SettingsPageShell from './SettingsPageShell';
import { api } from '../../lib/api';

const MEMORY_KINDS = ['fact', 'preference', 'interest', 'skill', 'goal', 'project', 'learning'];

export default function NexonMemorySettings() {
  const [memories, setMemories] = useState([]);
  const [kind, setKind] = useState('fact');
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const token = localStorage.getItem('nexora_token');

  const loadMemories = async () => {
    try {
      setMemories(await api.nexonAiMemories(token));
    } catch (loadError) {
      setError(loadError.message);
    }
  };

  useEffect(() => {
    if (token) loadMemories();
  }, [token]);

  const addMemory = async (event) => {
    event.preventDefault();
    if (!value.trim()) return;
    try {
      await api.nexonAiCreateMemory({
        kind,
        key: key.trim(),
        value: value.trim(),
      }, token);
      setKey('');
      setValue('');
      setError('');
      await loadMemories();
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  const deleteMemory = async (id) => {
    await api.nexonAiDeleteMemory(id, token);
    await loadMemories();
  };

  const clearMemories = async () => {
    await api.nexonAiClearMemories(token);
    await loadMemories();
  };

  return (
    <SettingsPageShell title="Nexon AI Memory">
      <section className="rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Brain size={18} />
          </span>
          <div>
            <h2 className="text-sm font-bold">Stored memories</h2>
            <p className="text-xs text-gray-500">Review or remove information Nexon can remember.</p>
          </div>
        </div>
      </section>

      <form onSubmit={addMemory} className="space-y-3 rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-sm font-bold">Add a memory</h2>
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none dark:border-gray-700 dark:bg-gray-950"
        >
          {MEMORY_KINDS.map((memoryKind) => (
            <option key={memoryKind} value={memoryKind}>{memoryKind}</option>
          ))}
        </select>
        <input
          value={key}
          onChange={(event) => setKey(event.target.value)}
          placeholder="Optional key"
          maxLength={120}
          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none dark:border-gray-700 dark:bg-gray-950"
        />
        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Example: I prefer React and concise explanations."
          maxLength={1000}
          rows={3}
          className="w-full resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none dark:border-gray-700 dark:bg-gray-950"
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white">
          <Plus size={16} /> Add memory
        </button>
      </form>

      <section className="space-y-3">
        {memories.map((memory) => (
          <article key={memory._id} className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">{memory.kind}{memory.key ? ` · ${memory.key}` : ''}</p>
              <p className="mt-1 text-sm text-gray-700 dark:text-gray-200">{memory.value}</p>
            </div>
            <button type="button" onClick={() => deleteMemory(memory._id)} className="rounded-lg p-2 text-red-500 hover:bg-red-50" aria-label="Delete memory">
              <Trash2 size={16} />
            </button>
          </article>
        ))}
        {memories.length === 0 && (
          <p className="rounded-2xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">No memories stored.</p>
        )}
        {memories.length > 0 && (
          <button type="button" onClick={clearMemories} className="w-full rounded-xl border border-red-200 py-3 text-sm font-bold text-red-600 hover:bg-red-50">
            Clear all memories
          </button>
        )}
      </section>
    </SettingsPageShell>
  );
}
