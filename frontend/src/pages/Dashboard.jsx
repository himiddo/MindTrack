import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar,
} from 'recharts';
import { getDashboard } from '../services/api';

// emoji in recharts axis ticks can come out wrong in some browsers
const TAG_CHART_LABELS = {
  sleep: 'Sleep',
  workload: 'Workload',
  social: 'Social',
  exercise: 'Exercise',
  nutrition: 'Nutrition',
  relationships: 'Relationships',
};

function formatDate(dateStr) {
  if (!dateStr) return '';
  // without the time part the date gets parsed as UTC and shifts by a day in some timezones
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function StatCard({ value, label, colour }) {
  return (
    <div className="stat-card">
      <div className="stat-value" style={{ color: colour }}>
        {value !== null ? value : '-'}
      </div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export default function Dashboard({ darkMode }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await getDashboard();
        setData(res.data);
      } catch (err) {
        console.error(err);
        setError('Could not load your dashboard. Please try refreshing the page.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <main className="page-container" style={{ textAlign: 'center', paddingTop: '4rem' }}>
        <span className="spinner" aria-label="Loading..." style={{ width: '2rem', height: '2rem' }} />
        <p style={{ marginTop: '1rem', color: 'var(--colour-muted)' }}>Loading...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page-container">
        <div className="alert alert-error" role="alert">{error}</div>
      </main>
    );
  }

  const hasData = data.totalEntries > 0;
  const tickFill = darkMode ? '#94A3B8' : '#6B7280';
  const tooltipStyle = {
    borderRadius: '8px',
    fontSize: '0.875rem',
    border: '1px solid #E0E0E0',
    background: darkMode ? '#1E293B' : '#fff',
    color: darkMode ? '#F1F5F9' : '#1A1A2E',
  };

  const chartData = data.trendData.map(d => ({
    ...d,
    label: d.time ? `${formatDate(d.date)} ${d.time}` : formatDate(d.date),
  }));

  const tagChartData = (data.tagData || []).map(d => ({
    ...d,
    tagName: TAG_CHART_LABELS[d.tag] || d.tag,
  }));

  return (
    <main className="page-container">
      {!data.loggedToday && (
        <div
          role="status"
          style={{
            background: 'var(--colour-primary-lt)',
            border: '1px solid var(--colour-primary)',
            borderRadius: '8px',
            padding: '0.75rem 1rem',
            marginBottom: '1.25rem',
            color: 'var(--colour-primary-dk)',
            fontSize: '0.95rem',
          }}
        >
          You haven't logged your mood today yet.{' '}
          <Link to="/log" style={{ fontWeight: 700, color: 'var(--colour-primary)' }}>Log now</Link>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 className="section-title" style={{ marginBottom: '0.2rem' }}>My Dashboard</h1>
          <p style={{ color: 'var(--colour-muted)', fontSize: '0.9rem' }}>
            Based on your last {data.totalEntries} {data.totalEntries === 1 ? 'entry' : 'entries'}
          </p>
        </div>
        <Link to="/log" className="btn btn-success" style={{ fontSize: '0.95rem' }}>
          + Log today's mood
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard value={data.averageMood} label="Average mood (out of 10)" colour="#5C6BC0" />
        <StatCard
          value={data.averageStress}
          label="Average stress (out of 10)"
          colour={data.averageStress >= 7 ? '#FB8C00' : '#66BB6A'}
        />
        <StatCard value={data.totalEntries} label="Entries logged" colour="#26A69A" />
        <StatCard value={data.streak || null} label="Day streak" colour="#AB47BC" />
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.25rem' }}>
          Mood &amp; Stress Trend
        </h2>

        {!hasData ? (
          <div className="empty-state">
            <p>No entries to show yet.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#E0E0E0'} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: tickFill }}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                tick={{ fontSize: 12, fill: tickFill }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelFormatter={label => `Logged: ${label}`}
                formatter={(value, name) => [value, name === 'mood' ? 'Mood' : 'Stress']}
              />
              <Legend
                formatter={name => name === 'mood' ? 'Mood' : 'Stress'}
                wrapperStyle={{ fontSize: '0.875rem', paddingTop: '0.75rem' }}
              />
              <Line
                type="monotone"
                dataKey="mood"
                stroke="#5C6BC0"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#5C6BC0' }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="stress"
                stroke="#FB8C00"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#FB8C00' }}
                activeDot={{ r: 6 }}
                strokeDasharray="5 3"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {hasData && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1.25rem' }}>
            Tag Insights
          </h2>
          {tagChartData.length === 0 ? (
            <div className="empty-state">
              <p>No tags logged yet. Add tags to your entries to see what affects your wellbeing.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={tagChartData} margin={{ top: 4, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={darkMode ? '#334155' : '#E0E0E0'} />
                <XAxis dataKey="tagName" tick={{ fontSize: 12, fill: tickFill }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: tickFill }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', fontSize: '0.875rem', border: '1px solid #E0E0E0', background: darkMode ? '#1E293B' : '#fff', color: darkMode ? '#F1F5F9' : '#1A1A2E' }}
                />
                <Bar dataKey="count" fill="#5C6BC0" radius={[4, 4, 0, 0]} name="Times logged" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      <div className="card">
        <h2 style={{ fontSize: '1.1rem', fontWeight: '700', marginBottom: '1rem' }}>
          Your Insight
        </h2>
        <div className="insight-box">
          <strong>Based on your recent entries:</strong>
          {data.insight}
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--colour-muted)', marginTop: '0.75rem' }}>
          This app is for self-reflection only and is not a substitute for professional support.
        </p>
      </div>
    </main>
  );
}
