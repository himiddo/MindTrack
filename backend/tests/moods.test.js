process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';
process.env.DB_PATH = ':memory:';

const request = require('supertest');
const app = require('../src/app');

let authToken = '';
let entryId = null;

describe('POST /api/auth/register', () => {
  test('registers a new user and returns a token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'testuser', email: 'test@example.com', password: 'password123' });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.username).toBe('testuser');
    authToken = res.body.token;
  });

  test('rejects duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'other', email: 'test@example.com', password: 'password123' });

    expect(res.statusCode).toBe(409);
    expect(res.body).toHaveProperty('error');
  });

  test('rejects missing fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'incomplete@example.com' });

    expect(res.statusCode).toBe(400);
  });

  test('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'shortpass', email: 'short@example.com', password: '123' });

    expect(res.statusCode).toBe(400);
  });

  test('rejects an invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'bademail', email: 'notanemail', password: 'password123' });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

describe('POST /api/auth/login', () => {
  test('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  test('rejects incorrect password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'wrongpassword' });

    expect(res.statusCode).toBe(401);
  });
});

describe('POST /api/moods', () => {
  test('creates a valid mood entry', async () => {
    const res = await request(app)
      .post('/api/moods')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        mood_rating: 7,
        stress_level: 4,
        tags: ['sleep', 'workload'],
        notes: 'Feeling okay today.',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.mood_rating).toBe(7);
    expect(res.body.stress_level).toBe(4);
    expect(res.body.tags).toEqual(['sleep', 'workload']);
    entryId = res.body.id;
  });

  test('rejects missing mood rating', async () => {
    const res = await request(app)
      .post('/api/moods')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ stress_level: 5 });

    expect(res.statusCode).toBe(400);
  });

  test('rejects request without auth token', async () => {
    const res = await request(app)
      .post('/api/moods')
      .send({ mood_rating: 5, stress_level: 3 });

    expect(res.statusCode).toBe(401);
  });
});

describe('GET /api/moods', () => {
  test('returns a list of entries for the authenticated user', async () => {
    const res = await request(app)
      .get('/api/moods')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/api/moods');
    expect(res.statusCode).toBe(401);
  });
});

describe('PUT /api/moods/:id', () => {
  test('updates an existing entry', async () => {
    const res = await request(app)
      .put(`/api/moods/${entryId}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ mood_rating: 8, stress_level: 3, tags: ['exercise'], notes: 'Updated.' });

    expect(res.statusCode).toBe(200);
    expect(res.body.mood_rating).toBe(8);
    expect(res.body.tags).toEqual(['exercise']);
  });

});

describe('GET /api/moods/dashboard', () => {
  test('returns dashboard stats with averages, trend data, and insight', async () => {
    const res = await request(app)
      .get('/api/moods/dashboard')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('averageMood');
    expect(res.body).toHaveProperty('averageStress');
    expect(res.body).toHaveProperty('trendData');
    expect(res.body).toHaveProperty('insight');
    expect(typeof res.body.insight).toBe('string');
    expect(Array.isArray(res.body.trendData)).toBe(true);
  });
});

describe('DELETE /api/moods/:id', () => {
  test('deletes an existing entry', async () => {
    const res = await request(app)
      .delete(`/api/moods/${entryId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toMatch(/deleted/i);
  });

});
