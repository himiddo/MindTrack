process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';
process.env.DB_PATH = ':memory:';

const request = require('supertest');
const app = require('../src/app');

let userAToken = '';
let userBToken = '';
let userAEntryId = null;

beforeAll(async () => {
  // register two separate users for isolation tests
  const resA = await request(app)
    .post('/api/auth/register')
    .send({ username: 'userA', email: 'usera@example.com', password: 'password123' });
  userAToken = resA.body.token;

  const resB = await request(app)
    .post('/api/auth/register')
    .send({ username: 'userB', email: 'userb@example.com', password: 'password123' });
  userBToken = resB.body.token;

  // user A creates an entry that user B will try to touch
  const entry = await request(app)
    .post('/api/moods')
    .set('Authorization', `Bearer ${userAToken}`)
    .send({ mood_rating: 6, stress_level: 4, tags: [], notes: '' });
  userAEntryId = entry.body.id;
});

describe('Data isolation', () => {
  test('user B cannot update an entry belonging to user A', async () => {
    const res = await request(app)
      .put(`/api/moods/${userAEntryId}`)
      .set('Authorization', `Bearer ${userBToken}`)
      .send({ mood_rating: 9, stress_level: 1, tags: [], notes: 'tampered' });

    expect(res.statusCode).toBe(404);
  });

  test('user B cannot delete an entry belonging to user A', async () => {
    const res = await request(app)
      .delete(`/api/moods/${userAEntryId}`)
      .set('Authorization', `Bearer ${userBToken}`);

    expect(res.statusCode).toBe(404);
  });

  test('user A entry is untouched after user B attempted changes', async () => {
    const res = await request(app)
      .get('/api/moods')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(res.statusCode).toBe(200);
    const entry = res.body.find(e => e.id === userAEntryId);
    expect(entry).toBeDefined();
    expect(entry.mood_rating).toBe(6);
    expect(entry.notes).toBe('');
  });
});

describe('Dashboard — empty state', () => {
  let freshToken = '';

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'freshuser', email: 'fresh@example.com', password: 'password123' });
    freshToken = res.body.token;
  });

  test('returns null averages when user has no entries', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${freshToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.averageMood).toBeNull();
    expect(res.body.averageStress).toBeNull();
  });

  test('returns zero streak and empty arrays when user has no entries', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${freshToken}`);

    expect(res.body.streak).toBe(0);
    expect(res.body.trendData).toEqual([]);
    expect(res.body.tagData).toEqual([]);
    expect(res.body.totalEntries).toBe(0);
  });

  test('loggedToday is false when user has no entries', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${freshToken}`);

    expect(res.body.loggedToday).toBe(false);
  });
});

describe('Dashboard — with entries', () => {
  let token = '';

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'dashuser', email: 'dash@example.com', password: 'password123' });
    token = res.body.token;

    // log entries with known values to assert averages against
    await request(app).post('/api/moods').set('Authorization', `Bearer ${token}`)
      .send({ mood_rating: 4, stress_level: 8, tags: ['sleep', 'workload'], notes: '' });
    await request(app).post('/api/moods').set('Authorization', `Bearer ${token}`)
      .send({ mood_rating: 6, stress_level: 6, tags: ['sleep'], notes: '' });
    await request(app).post('/api/moods').set('Authorization', `Bearer ${token}`)
      .send({ mood_rating: 8, stress_level: 2, tags: ['exercise'], notes: '' });
  });

  test('averageMood is calculated correctly across entries', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${token}`);

    // (4 + 6 + 8) / 3 = 6.0
    expect(res.body.averageMood).toBe(6.0);
  });

  test('averageStress is calculated correctly across entries', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${token}`);

    // (8 + 6 + 2) / 3 = 5.3
    expect(res.body.averageStress).toBe(5.3);
  });

  test('loggedToday is true after logging an entry today', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.loggedToday).toBe(true);
  });

  test('streak is at least 1 when entries exist', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.streak).toBeGreaterThanOrEqual(1);
  });

  test('tagData is sorted by count descending', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${token}`);

    const counts = res.body.tagData.map(t => t.count);
    for (let i = 0; i < counts.length - 1; i++) {
      expect(counts[i]).toBeGreaterThanOrEqual(counts[i + 1]);
    }
  });

  test('sleep is the most frequent tag', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${token}`);

    // sleep appears in 2 entries, workload and exercise appear in 1 each
    expect(res.body.tagData[0].tag).toBe('sleep');
    expect(res.body.tagData[0].count).toBe(2);
  });

  test('trendData does not exceed 14 entries', async () => {
    // log enough entries to push past the 14 entry cap
    for (let i = 0; i < 14; i++) {
      await request(app).post('/api/moods').set('Authorization', `Bearer ${token}`)
        .send({ mood_rating: 5, stress_level: 5, tags: [], notes: '' });
    }

    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.trendData.length).toBeLessThanOrEqual(14);
  });

  test('trendData entries each contain date, mood and stress fields', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${token}`);

    res.body.trendData.forEach(point => {
      expect(point).toHaveProperty('date');
      expect(point).toHaveProperty('mood');
      expect(point).toHaveProperty('stress');
    });
  });
});
