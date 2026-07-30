const getDb = require('../database');

function generateInsight(entries) {
  if (!entries || entries.length === 0) {
    return "No entries logged yet. Start adding your mood to see feedback here.";
  }

  const avgMood = entries.reduce((s, e) => s + e.mood_rating, 0) / entries.length;
  const avgStress = entries.reduce((s, e) => s + e.stress_level, 0) / entries.length;

  const tagCounts = {};
  entries.forEach(e => {
    JSON.parse(e.tags || '[]').forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  const topTag = Object.entries(tagCounts).sort((a, b) => b[1] - a[1])[0];

  const insights = [];

  if (avgMood < 5) {
    insights.push("Your mood has been on the lower side lately. It might help to talk to someone you trust.");
  } else if (avgMood >= 7) {
    insights.push("Your mood has been fairly high recently, keep it up.");
  } else {
    insights.push("Mood has been fairly average over this period. Keeping a consistent routine can help with that.");
  }

  if (avgStress >= 7) {
    insights.push("Stress looks quite high at the moment. Try to take proper breaks where you can.");
  } else if (avgStress >= 5) {
    insights.push("Your stress levels are moderate. Finding time to wind down during the day can help.");
  } else {
    insights.push("Stress levels look manageable right now, which is good.");
  }

  // only worth surfacing a tag if it has appeared more than once, a single entry isn't a pattern
  if (topTag && topTag[1] >= 2) {
    const tagMessages = {
      sleep: "Sleep has come up quite a bit in your entries. It affects more than just how tired you feel, so it might be worth looking at your routine.",
      workload: "Workload keeps showing up as a factor. When things pile up, breaking tasks into smaller steps often makes them feel less overwhelming.",
      social: "You've been logging social activity fairly often. Staying connected tends to do more for mood than people expect.",
      exercise: "Exercise is appearing in your logs regularly, which is a good sign for both mood and stress over time.",
      nutrition: "Nutrition has come up a few times. Even fairly small changes to what and when you eat can have a noticeable effect.",
      relationships: "Relationships have been a recurring theme. Having decent support around you really does make a difference.",
    };
    const msg = tagMessages[topTag[0]];
    if (msg) insights.push(msg);
  }

  return insights.join(' ');
}

async function getEntries(req, res) {
  const db = await getDb();
  const entries = db
    .prepare('SELECT * FROM mood_entries WHERE user_id = ? ORDER BY logged_at DESC')
    .all(req.user.id);
  res.json(entries.map(parseEntry));
}

async function createEntry(req, res) {
  const { mood_rating, stress_level, tags = [], notes = '' } = req.body;
  const errors = validateEntry({ mood_rating, stress_level });
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });

  try {
    const db = await getDb();
    const result = db
      .prepare('INSERT INTO mood_entries (user_id, mood_rating, stress_level, tags, notes) VALUES (?, ?, ?, ?, ?)')
      .run(req.user.id, mood_rating, stress_level, JSON.stringify(tags), notes.trim());

    const entry = db.prepare('SELECT * FROM mood_entries WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(parseEntry(entry));
  } catch {
    res.status(500).json({ error: 'Could not save entry' });
  }
}

async function updateEntry(req, res) {
  const db = await getDb();
  const entry = db
    .prepare('SELECT * FROM mood_entries WHERE id = ? AND user_id = ?')
    .get(req.params.id, req.user.id);

  if (!entry) return res.status(404).json({ error: 'Entry not found' });

  const { mood_rating, stress_level, tags, notes } = req.body;
  const errors = validateEntry({ mood_rating, stress_level });
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });

  db.prepare('UPDATE mood_entries SET mood_rating=?, stress_level=?, tags=?, notes=? WHERE id=?')
    .run(mood_rating, stress_level, JSON.stringify(tags || []), (notes || '').trim(), req.params.id);

  const updated = db.prepare('SELECT * FROM mood_entries WHERE id = ?').get(req.params.id);
  res.json(parseEntry(updated));
}

async function deleteEntry(req, res) {
  const db = await getDb();
  const result = db
    .prepare('DELETE FROM mood_entries WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user.id);

  if (result.changes === 0) return res.status(404).json({ error: 'Entry not found' });
  res.json({ message: 'Entry deleted successfully' });
}

async function getDashboard(req, res) {
  const db = await getDb();
  const recentEntries = db
    .prepare('SELECT * FROM mood_entries WHERE user_id = ? ORDER BY logged_at DESC LIMIT 30')
    .all(req.user.id);

  if (recentEntries.length === 0) {
    return res.json({
      averageMood: null, averageStress: null, trendData: [],
      insight: generateInsight([]), totalEntries: 0,
      streak: 0, loggedToday: false, tagData: [],
    });
  }

  // toFixed returns a string so the unary + converts it back to a number
  const avgMood = +(recentEntries.reduce((s, e) => s + e.mood_rating, 0) / recentEntries.length).toFixed(1);
  const avgStress = +(recentEntries.reduce((s, e) => s + e.stress_level, 0) / recentEntries.length).toFixed(1);

  // reverse so the chart renders oldest to newest going left to right
  const trendData = recentEntries.slice(0, 14).reverse().map(e => {
    const parts = (e.logged_at || '').split(/[T ]/);
    const time = parts[1] ? parts[1].slice(0, 5) : '';
    return { date: parts[0], time, mood: e.mood_rating, stress: e.stress_level };
  });

  // streak needs all entries, not just the recent 30
  const allDates = db
    .prepare('SELECT logged_at FROM mood_entries WHERE user_id = ? ORDER BY logged_at DESC')
    .all(req.user.id);

  const uniqueDays = [];
  const daysAdded = new Set();
  for (const row of allDates) {
    const day = (row.logged_at || '').split(/[T ]/)[0];
    if (day && !daysAdded.has(day)) {
      daysAdded.add(day);
      uniqueDays.push(day);
    }
  }

  let streak = 0;
  if (uniqueDays.length > 0) {
    let checkDate = uniqueDays[0];
    for (const day of uniqueDays) {
      if (day === checkDate) {
        streak++;
        const d = new Date(checkDate + 'T12:00:00');
        d.setDate(d.getDate() - 1);
        checkDate = d.toISOString().split('T')[0];
      } else {
        break;
      }
    }
  }

  const today = new Date().toISOString().split('T')[0];
  const loggedToday = uniqueDays.length > 0 && uniqueDays[0] === today;

  const tagCounts = {};
  recentEntries.forEach(e => {
    JSON.parse(e.tags || '[]').forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  const tagData = Object.entries(tagCounts)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);

  res.json({
    averageMood: avgMood, averageStress: avgStress, trendData,
    insight: generateInsight(recentEntries), totalEntries: recentEntries.length,
    streak, loggedToday, tagData,
  });
}

function validateEntry({ mood_rating, stress_level }) {
  const errors = [];
  const mood = Number(mood_rating);
  const stress = Number(stress_level);
  if (!mood_rating && mood_rating !== 0) errors.push('Mood rating is required');
  else if (!Number.isInteger(mood) || mood < 1 || mood > 10) errors.push('Mood rating must be a whole number between 1 and 10');
  if (!stress_level && stress_level !== 0) errors.push('Stress level is required');
  else if (!Number.isInteger(stress) || stress < 1 || stress > 10) errors.push('Stress level must be a whole number between 1 and 10');
  return errors;
}

function parseEntry(entry) {
  if (!entry) return entry;
  return { ...entry, tags: JSON.parse(entry.tags || '[]') };
}

module.exports = { getEntries, createEntry, updateEntry, deleteEntry, getDashboard, generateInsight };
