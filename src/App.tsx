import { useEffect, useState, type FormEvent } from 'react';
import data from './data.json';

type Medicine = {
  id: number;
  name: string;
  dose: string;
  time: string;
  taken: boolean;
};
type Filter = 'all' | 'todo' | 'taken';

const STORAGE_KEY = 'medicine-reminders';

function loadMedicines(): Medicine[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed as Medicine[];
    }
  } catch {
    // Unreadable or blocked storage: fall back to the starting list.
  }
  return data.medicines.map((m) => ({ ...m, taken: false }));
}

const byTime = (a: Medicine, b: Medicine) => a.time.localeCompare(b.time);

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-400 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-700';
const buttonClass =
  'rounded-lg px-3 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700';
const primary = `${buttonClass} bg-blue-700 text-white hover:bg-blue-800`;
const secondary = `${buttonClass} border border-slate-400 bg-white text-slate-900 hover:bg-slate-100`;

export default function App() {
  const [medicines, setMedicines] = useState<Medicine[]>(loadMedicines);
  const [filter, setFilter] = useState<Filter>('all');

  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');

  // Every deleted medicine, most recent last, so Undo can be pressed several times.
  const [deleted, setDeleted] = useState<Medicine[]>([]);
  const lastDeleted = deleted.at(-1) ?? null;

  const [editingId, setEditingId] = useState<number | null>(null);
  const [newDose, setNewDose] = useState('');
  const [newTime, setNewTime] = useState('');
  const [editError, setEditError] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(medicines));
    } catch {
      // Storage unavailable: the page still works for this visit.
    }
  }, [medicines]);

  const sorted = [...medicines].sort(byTime);
  const takenCount = medicines.filter((m) => m.taken).length;
  const toTakeCount = medicines.length - takenCount;
  const shown = sorted.filter((m) =>
    filter === 'all' ? true : filter === 'taken' ? m.taken : !m.taken,
  );

  function handleAdd(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a medicine name');
      return;
    }
    if (!time) {
      setError('Please choose a time');
      return;
    }
    const duplicate = medicines.some(
      (m) =>
        m.name.trim().toLowerCase() === trimmed.toLowerCase() && m.time === time,
    );
    if (duplicate) {
      setError('This medicine is already in the list at that time');
      return;
    }
    const id = Math.max(0, ...medicines.map((m) => m.id)) + 1;
    setMedicines((prev) => [
      ...prev,
      { id, name: trimmed, dose: dose.trim(), time, taken: false },
    ]);
    setName('');
    setDose('');
    setTime('');
    setError('');
  }

  function toggleTaken(id: number) {
    setMedicines((prev) =>
      prev.map((m) => (m.id === id ? { ...m, taken: !m.taken } : m)),
    );
  }

  function handleDelete(medicine: Medicine) {
    setMedicines((prev) => prev.filter((m) => m.id !== medicine.id));
    setDeleted((prev) => [...prev, medicine]);
    if (editingId === medicine.id) setEditingId(null);
  }

  /** Brings back the most recently deleted medicine; press again for the one before. */
  function handleUndo() {
    if (!lastDeleted) return;
    const restored = lastDeleted;
    setMedicines((prev) =>
      prev.some((m) => m.id === restored.id) ? prev : [...prev, restored],
    );
    setDeleted((prev) => prev.slice(0, -1));
  }

  function startEdit(medicine: Medicine) {
    setEditingId(medicine.id);
    setNewDose(medicine.dose);
    setNewTime(medicine.time);
    setEditError('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError('');
  }

  function handleSave(id: number) {
    const editing = medicines.find((m) => m.id === id);
    if (!editing) return;
    const time = newTime || editing.time;
    // Same check as adding: another medicine with this name at this time.
    const duplicate = medicines.some(
      (m) =>
        m.id !== id &&
        m.name.trim().toLowerCase() === editing.name.trim().toLowerCase() &&
        m.time === time,
    );
    if (duplicate) {
      setEditError('This medicine is already in the list at that time');
      return;
    }
    setMedicines((prev) =>
      prev.map((m) => (m.id === id ? { ...m, dose: newDose, time } : m)),
    );
    setEditingId(null);
    setEditError('');
  }

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: `All (${medicines.length})` },
    { key: 'todo', label: `To take (${toTakeCount})` },
    { key: 'taken', label: `Taken (${takenCount})` },
  ];

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-slate-900">
      <h1 className="text-3xl font-bold">My Medicine Reminders</h1>
      <p className="mt-2 text-slate-700">
        This is a practice app. It does not give medical advice.
      </p>

      <form
        onSubmit={handleAdd}
        noValidate
        className="mt-6 grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4 sm:items-end"
      >
        <div>
          <label htmlFor="name" className="font-medium">
            Medicine name
          </label>
          <input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="dose" className="font-medium">
            Dose
          </label>
          <input
            id="dose"
            value={dose}
            onChange={(e) => setDose(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="time" className="font-medium">
            Time
          </label>
          <input
            id="time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className={inputClass}
          />
        </div>
        <button type="submit" className={primary}>
          Add
        </button>
        {error && (
          <p role="alert" className="font-medium text-red-700 sm:col-span-4">
            {error}
          </p>
        )}
      </form>

      <p className="mt-6 text-lg font-semibold" aria-live="polite">
        {`${takenCount} of ${medicines.length} taken`}
      </p>
      {medicines.length > 0 && takenCount === medicines.length && (
        <p className="font-semibold text-green-800">All done for today!</p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key ? 'true' : 'false'}
            onClick={() => setFilter(f.key)}
            className={filter === f.key ? primary : secondary}
          >
            {f.label}
          </button>
        ))}
      </div>

      {lastDeleted && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white p-3"
        >
          <p>{`Deleted ${lastDeleted.name}`}</p>
          <button type="button" onClick={handleUndo} className={secondary}>
            Undo
          </button>
        </div>
      )}

      {medicines.length === 0 ? (
        <p className="mt-4 text-slate-700">No medicines yet</p>
      ) : shown.length === 0 ? (
        <p className="mt-4 text-slate-700">Nothing to show here</p>
      ) : null}

      <ul aria-label="Medicines" className="mt-4 space-y-3">
        {shown.map((m) => (
          <li
            key={m.id}
            className={`rounded-xl border bg-white p-4 shadow-sm ${
              m.taken ? 'border-green-600' : 'border-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="checkbox"
                aria-label={`Taken: ${m.name}`}
                checked={m.taken}
                onChange={() => toggleTaken(m.id)}
                className="h-5 w-5 accent-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              />
              <span
                className={`flex-1 ${m.taken ? 'text-slate-500 line-through' : ''}`}
                style={m.taken ? { textDecoration: 'line-through' } : undefined}
              >
                {`${m.name}, ${m.dose}, ${m.time}`}
              </span>
              <button
                type="button"
                aria-label={`Edit ${m.name}`}
                onClick={() => startEdit(m)}
                className={secondary}
              >
                Edit
              </button>
              <button
                type="button"
                aria-label={`Delete ${m.name}`}
                onClick={() => handleDelete(m)}
                className={`${buttonClass} border border-red-700 text-red-700 hover:bg-red-50`}
              >
                Delete
              </button>
            </div>

            {editingId === m.id && (
              // A form, so Enter saves; Escape closes without saving.
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSave(m.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') cancelEdit();
                }}
                className="mt-3 grid gap-3 border-t border-slate-200 pt-3 sm:grid-cols-4 sm:items-end"
              >
                <div>
                  <label htmlFor={`new-dose-${m.id}`} className="font-medium">
                    New dose
                  </label>
                  <input
                    id={`new-dose-${m.id}`}
                    value={newDose}
                    onChange={(e) => setNewDose(e.target.value)}
                    className={inputClass}
                    // Move keyboard focus into the editor when it opens.
                    autoFocus
                  />
                </div>
                <div>
                  <label htmlFor={`new-time-${m.id}`} className="font-medium">
                    New time
                  </label>
                  <input
                    id={`new-time-${m.id}`}
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <button type="submit" className={primary}>
                  Save
                </button>
                <button type="button" onClick={cancelEdit} className={secondary}>
                  Cancel
                </button>
                {editError && (
                  <p
                    role="alert"
                    className="font-medium text-red-700 sm:col-span-4"
                  >
                    {editError}
                  </p>
                )}
              </form>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
