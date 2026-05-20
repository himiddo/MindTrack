import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createMood } from '../services/api';
import RatingRow from '../components/RatingRow';

const TAGS = [
  { value: 'sleep', label: '😴 Sleep' },
  { value: 'workload', label: '📚 Workload' },
  { value: 'social', label: '🤝 Social activity' },
  { value: 'exercise', label: '🏃 Exercise' },
  { value: 'nutrition', label: '🥗 Nutrition' },
  { value: 'relationships', label: '❤️ Relationships' },
];

const MOOD_LABELS = {
  1: 'Very low', 2: 'Low', 3: 'Quite low', 4: 'Below average',
  5: 'Neutral', 6: 'Slightly good', 7: 'Good', 8: 'Very good',
  9: 'Great', 10: 'Excellent',
};

export default function MoodEntry() {
  const navigate = useNavigate();

  const [mood, setMood] = useState(null);
  const [stress, setStress] = useState(null);
  const [tags, setTags] = useState([]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  function toggleTag(value) {
    setTags(prev =>
      prev.includes(value) ? prev.filter(t => t !== value) : [...prev, value]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!mood) {
      setError('Please select a mood rating before saving.');
      return;
    }
    if (!stress) {
      setError('Please select a stress level before saving.');
      return;
    }

    setLoading(true);
    try {
      await createMood({ mood_rating: mood, stress_level: stress, tags, notes });
      setSuccess(true);
      // short pause so the confirmation is visible before navigating away
      setTimeout(() => navigate('/dashboard'), 1500);
    } catch (e) {
      setError(e.response?.data?.error || 'Could not save your entry. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <main className="page-container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <div style={{ fontSize: '3rem' }} aria-hidden="true">✅</div>
        <h2 style={{ marginTop: '1rem' }}>Entry saved</h2>
        <p style={{ color: 'var(--colour-muted)', marginTop: '0.5rem' }}>
          Redirecting to your dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="page-container">
      <h1 className="section-title" style={{ fontSize: '1.6rem' }}>
        How are you feeling today?
      </h1>
      <p className="section-subtitle">
        Log your mood and any factors that may have affected it today.
      </p>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label id="mood-label" style={{ fontSize: '1.05rem' }}>
              How would you rate your current mood?
              <span style={{ color: 'var(--colour-muted)', fontWeight: 400, marginLeft: '0.5rem', fontSize: '0.875rem' }}>
                (1 = very low, 10 = excellent)
              </span>
            </label>
            {mood && (
              <p style={{ color: 'var(--colour-primary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                {mood}: {MOOD_LABELS[mood]}
              </p>
            )}
            <RatingRow
              value={mood}
              onChange={setMood}
              labelId="mood-label"
              style={{ marginTop: '0.75rem' }}
              getAriaLabel={n => `Mood ${n}, ${MOOD_LABELS[n]}`}
            />
          </div>
        </div>

        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label id="stress-label" style={{ fontSize: '1.05rem' }}>
              How stressed are you feeling right now?
              <span style={{ color: 'var(--colour-muted)', fontWeight: 400, marginLeft: '0.5rem', fontSize: '0.875rem' }}>
                (1 = very calm, 10 = very stressed)
              </span>
            </label>
            {stress && (
              <p style={{ color: stress >= 7 ? 'var(--colour-warning)' : 'var(--colour-accent-dk)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
                {stress}: {stress <= 3 ? 'Low' : stress <= 6 ? 'Moderate' : 'High'}
              </p>
            )}
            <RatingRow
              value={stress}
              onChange={setStress}
              labelId="stress-label"
              style={{ marginTop: '0.75rem' }}
              getAriaLabel={n => `Stress ${n}`}
            />
          </div>
        </div>

        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <fieldset style={{ border: 'none', padding: 0 }}>
            <legend style={{ fontWeight: 600, fontSize: '1.05rem', marginBottom: '0.85rem' }}>
              Which of these currently affects your wellbeing? <span style={{ fontWeight: 400, color: 'var(--colour-muted)', fontSize: '0.875rem' }}>(optional)</span>
            </legend>
            <div className="tag-grid">
              {TAGS.map(({ value, label }) => (
                <label
                  key={value}
                  className={`tag-chip${tags.includes(value) ? ' checked' : ''}`}
                  aria-label={`${tags.includes(value) ? 'Remove tag' : 'Add tag'}: ${label}`}
                >
                  <input
                    type="checkbox"
                    checked={tags.includes(value)}
                    onChange={() => toggleTag(value)}
                    aria-checked={tags.includes(value)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="card" style={{ marginBottom: '1.75rem' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="notes" style={{ fontSize: '1.05rem' }}>
              Anything else to note?{' '}
              <span style={{ fontWeight: 400, color: 'var(--colour-muted)', fontSize: '0.875rem' }}>(optional)</span>
            </label>
            <p style={{ fontSize: '0.875rem', color: 'var(--colour-muted)', marginBottom: '0.5rem' }}>
              You can add notes about your day.
            </p>
            <textarea
              id="notes"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Busy day, had a lot of deadlines to deal with..."
              rows={4}
              aria-describedby="notes-hint"
              maxLength={1000}
            />
            <span id="notes-hint" style={{ fontSize: '0.8rem', color: 'var(--colour-muted)', textAlign: 'right' }}>
              {notes.length}/1000
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-success"
          style={{ width: '100%', fontSize: '1.05rem', padding: '0.85rem' }}
          disabled={loading}
        >
          {loading ? <span className="spinner" aria-hidden="true" /> : null}
          {loading ? 'Saving...' : '✓ Save mood entry'}
        </button>
      </form>
    </main>
  );
}
