import React, { useEffect, useState, useCallback } from 'react';
import { getMoods, updateMood, deleteMood } from '../services/api';
import RatingRow from '../components/RatingRow';

const TAGS = [
  { value: 'sleep', label: '😴 Sleep' },
  { value: 'workload', label: '📚 Workload' },
  { value: 'social', label: '🤝 Social' },
  { value: 'exercise', label: '🏃 Exercise' },
  { value: 'nutrition', label: '🥗 Nutrition' },
  { value: 'relationships', label: '❤️ Relationships' },
];

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function MoodBadge({ value }) {
  const colour = value >= 7 ? '#388E3C' : value >= 5 ? '#F57C00' : '#C62828';
  return (
    <span style={{
      display: 'inline-block',
      width: '32px',
      height: '32px',
      lineHeight: '32px',
      textAlign: 'center',
      borderRadius: '50%',
      background: colour + '22',
      color: colour,
      fontWeight: '700',
      fontSize: '0.9rem',
    }}>{value}</span>
  );
}

function EditModal({ entry, onSave, onClose }) {
  const [mood, setMood] = useState(entry.mood_rating);
  const [stress, setStress] = useState(entry.stress_level);
  const [tags, setTags] = useState(entry.tags || []);
  const [notes, setNotes] = useState(entry.notes || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function toggleTag(v) {
    setTags(prev => prev.includes(v) ? prev.filter(t => t !== v) : [...prev, v]);
  }

  async function handleSave() {
    setError('');
    if (!mood || !stress) {
      setError('Mood rating and stress level are required.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await updateMood(entry.id, { mood_rating: mood, stress_level: stress, tags, notes });
      onSave(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update entry.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal">
        <h2 id="edit-modal-title" className="modal-title">Edit entry</h2>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <div className="form-group">
          <label id="edit-mood-label">Mood rating</label>
          <RatingRow
            value={mood}
            onChange={setMood}
            labelId="edit-mood-label"
            getAriaLabel={n => `Mood ${n}`}
          />
        </div>

        <div className="form-group">
          <label id="edit-stress-label">Stress level</label>
          <RatingRow
            value={stress}
            onChange={setStress}
            labelId="edit-stress-label"
            getAriaLabel={n => `Stress ${n}`}
          />
        </div>

        <div className="form-group">
          <label>Tags</label>
          <div className="tag-grid">
            {TAGS.map(({ value, label }) => (
              <label
                key={value}
                className={`tag-chip${tags.includes(value) ? ' checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={tags.includes(value)}
                  onChange={() => toggleTag(value)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="edit-notes">Notes</label>
          <textarea
            id="edit-notes"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            maxLength={1000}
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? <span className="spinner" aria-hidden="true" /> : null}
            {loading ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MoodHistory() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [editTarget, setEditTarget] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await getMoods();
      setEntries(data);
    } catch (err) {
      console.error(err);
      setError('Could not load mood history. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = entries.filter(e => {
    if (filter === 'all') return true;
    const days = filter === '7d' ? 7 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return new Date(e.logged_at) >= cutoff;
  });

  const selectedEntry = filtered.find(e => e.id === selectedId);

  async function handleDelete(id) {
    setDeleteError('');
    try {
      await deleteMood(id);
      setEntries(prev => prev.filter(e => e.id !== id));
      if (selectedId === id) setSelectedId(null);
      setDeleteId(null);
    } catch (err) {
      console.error(err);
      setDeleteError('Could not delete entry. Please try again.');
    }
  }

  function handleEditSave(updated) {
    setEntries(prev => prev.map(e => e.id === updated.id ? updated : e));
    setEditTarget(null);
  }

  function handleExport() {
    if (entries.length === 0) return;

    let text = 'MindTrack - Mood History Export\n';
    text += `Generated: ${new Date().toLocaleDateString('en-GB')}\n\n`;

    entries.forEach(e => {
      const tagStr = e.tags && e.tags.length > 0
        ? e.tags.map(t => { const found = TAGS.find(x => x.value === t); return found ? found.label.replace(/^\S+\s/, '') : t; }).join(', ')
        : 'None';
      text += `Date: ${formatDateTime(e.logged_at)}\n`;
      text += `Mood: ${e.mood_rating}/10\n`;
      text += `Stress: ${e.stress_level}/10\n`;
      text += `Tags: ${tagStr}`;
      if (e.notes) text += `\nNotes: ${e.notes}`;
      text += '\n\n';
    });

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mindtrack-export.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <main className="page-container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <span className="spinner" aria-label="Loading history..." style={{ width: '2rem', height: '2rem' }} />
      </main>
    );
  }

  return (
    <main className="page-container">
      <h1 className="section-title">Mood History</h1>
      <p className="section-subtitle">Review your past entries and spot patterns in your wellbeing.</p>

      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {deleteError && <div className="alert alert-error" role="alert">{deleteError}</div>}

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <label htmlFor="date-filter" style={{ fontWeight: 600, fontSize: '0.95rem' }}>
          Show entries from:
        </label>
        <select
          id="date-filter"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          style={{ width: 'auto', padding: '0.45rem 0.75rem' }}
          aria-label="Filter entries by date range"
        >
          <option value="all">All time</option>
          <option value="30d">Last 30 days</option>
          <option value="7d">Last 7 days</option>
        </select>
        <span style={{ color: 'var(--colour-muted)', fontSize: '0.875rem' }}>
          {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
        </span>
        {entries.length > 0 && (
          <button
            className="btn btn-outline btn-sm"
            onClick={handleExport}
            style={{ marginLeft: 'auto' }}
          >
            Export as TXT
          </button>
        )}
      </div>

      {/* TODO: add pagination if entries list gets very long */}
      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <p>No entries found for this period.</p>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="history-table" aria-label="Mood history entries">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Mood</th>
                  <th>Stress</th>
                  <th>Tags</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(entry => (
                  <tr
                    key={entry.id}
                    style={{ cursor: 'pointer', background: selectedId === entry.id ? 'var(--colour-primary-lt)' : undefined }}
                    onClick={() => setSelectedId(selectedId === entry.id ? null : entry.id)}
                  >
                    <td>{formatDateTime(entry.logged_at)}</td>
                    <td><MoodBadge value={entry.mood_rating} /></td>
                    <td><MoodBadge value={entry.stress_level} /></td>
                    <td style={{ maxWidth: '200px' }}>
                      {entry.tags && entry.tags.length > 0
                        ? entry.tags.map(t => {
                            const tag = TAGS.find(x => x.value === t);
                            return tag ? tag.label : t;
                          }).join(', ')
                        : <span style={{ color: 'var(--colour-muted)', fontSize: '0.85rem' }}>None</span>
                      }
                    </td>
                    {/* stop the row expand from firing when edit or delete is clicked */}
                    <td onClick={e => e.stopPropagation()}>
                      <div className="table-actions">
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => setEditTarget(entry)}
                          aria-label={`Edit entry from ${formatDate(entry.logged_at)}`}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteId(entry.id)}
                          aria-label={`Delete entry from ${formatDate(entry.logged_at)}`}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedEntry && (
        <div
          className="card"
          style={{ marginTop: '1.25rem', borderLeft: '4px solid var(--colour-primary)' }}
        >
          <h2 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.75rem' }}>
            Entry from {formatDateTime(selectedEntry.logged_at)}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem 1.5rem', marginBottom: '0.75rem' }}>
            <div>
              <span style={{ fontWeight: 600, fontSize: '0.875rem', color: '#6B7280' }}>MOOD</span>
              <p style={{ fontWeight: 700, color: 'var(--colour-primary)', fontSize: '1.2rem' }}>
                {selectedEntry.mood_rating} / 10
              </p>
            </div>
            <div>
              <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--colour-muted)' }}>STRESS</span>
              <p style={{ fontWeight: 700, color: selectedEntry.stress_level >= 7 ? 'var(--colour-warning)' : 'var(--colour-accent-dk)', fontSize: '1.2rem' }}>
                {selectedEntry.stress_level} / 10
              </p>
            </div>
          </div>

          {selectedEntry.tags && selectedEntry.tags.length > 0 && (
            <div style={{ marginBottom: '0.75rem' }}>
              <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--colour-muted)', display: 'block', marginBottom: '0.4rem' }}>
                FACTORS
              </span>
              <div className="tag-grid">
                {selectedEntry.tags.map(t => {
                  const tag = TAGS.find(x => x.value === t);
                  return (
                    <span key={t} className="tag-chip checked" style={{ cursor: 'default' }}>
                      {tag ? tag.label : t}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {selectedEntry.notes && (
            <div>
              <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--colour-muted)', display: 'block', marginBottom: '0.3rem' }}>
                NOTES
              </span>
              <p style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--colour-text)' }}>
                {selectedEntry.notes}
              </p>
            </div>
          )}
        </div>
      )}

      {deleteId && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-labelledby="delete-modal-title"
        >
          <div className="modal" style={{ maxWidth: '380px' }}>
            <h2 id="delete-modal-title" className="modal-title">Delete this entry?</h2>
            <p style={{ color: 'var(--colour-muted)', fontSize: '0.95rem' }}>
              This action cannot be undone. The entry will be permanently removed.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn-outline" onClick={() => setDeleteId(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => handleDelete(deleteId)}
              >
                Yes, delete
              </button>
            </div>
          </div>
        </div>
      )}

      {editTarget && (
        <EditModal
          entry={editTarget}
          onSave={handleEditSave}
          onClose={() => setEditTarget(null)}
        />
      )}
    </main>
  );
}
