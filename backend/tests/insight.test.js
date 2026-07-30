process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';
process.env.DB_PATH = ':memory:';

const { generateInsight } = require('../src/controllers/moodController');

// builds a mock entry matching the shape the DB returns
function makeEntry(mood, stress, tags = []) {
  return { mood_rating: mood, stress_level: stress, tags: JSON.stringify(tags) };
}

// repeats an entry n times to push a tag above the threshold
function repeat(entry, n) {
  return Array(n).fill(entry);
}

describe('generateInsight — edge cases', () => {
  test('returns default message when called with an empty array', () => {
    const result = generateInsight([]);
    expect(result).toMatch(/no entries logged yet/i);
  });

  test('returns default message when called with null', () => {
    const result = generateInsight(null);
    expect(result).toMatch(/no entries logged yet/i);
  });
});

describe('generateInsight — mood thresholds', () => {
  test('flags low mood when average is below 5', () => {
    const entries = repeat(makeEntry(3, 5), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/lower side/i);
  });

  test('does not flag low mood when average is exactly 5', () => {
    const entries = repeat(makeEntry(5, 5), 3);
    const result = generateInsight(entries);
    expect(result).not.toMatch(/lower side/i);
  });

  test('gives positive feedback when average mood is 7 or above', () => {
    const entries = repeat(makeEntry(8, 5), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/fairly high/i);
  });

  test('triggers high mood message at exactly 7', () => {
    const entries = repeat(makeEntry(7, 5), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/fairly high/i);
  });

  test('gives neutral feedback when average mood is between 5 and 7', () => {
    const entries = repeat(makeEntry(6, 5), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/fairly average/i);
  });
});

describe('generateInsight — stress thresholds', () => {
  test('flags high stress when average is 7 or above', () => {
    const entries = repeat(makeEntry(6, 8), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/quite high/i);
  });

  test('triggers high stress message at exactly 7', () => {
    const entries = repeat(makeEntry(6, 7), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/quite high/i);
  });

  test('gives moderate stress feedback when average is between 5 and 7', () => {
    const entries = repeat(makeEntry(6, 6), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/moderate/i);
  });

  test('triggers moderate stress at exactly 5', () => {
    const entries = repeat(makeEntry(6, 5), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/moderate/i);
  });

  test('acknowledges manageable stress when average is below 5', () => {
    const entries = repeat(makeEntry(6, 3), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/manageable/i);
  });
});

describe('generateInsight — tag messages', () => {
  test('includes sleep message when sleep tag appears 2 or more times', () => {
    const entries = repeat(makeEntry(6, 5, ['sleep']), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/sleep/i);
  });

  test('includes workload message when workload tag appears 2 or more times', () => {
    const entries = repeat(makeEntry(6, 5, ['workload']), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/workload/i);
  });

  test('includes social message when social tag appears 2 or more times', () => {
    const entries = repeat(makeEntry(6, 5, ['social']), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/social/i);
  });

  test('includes exercise message when exercise tag appears 2 or more times', () => {
    const entries = repeat(makeEntry(6, 5, ['exercise']), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/exercise/i);
  });

  test('includes nutrition message when nutrition tag appears 2 or more times', () => {
    const entries = repeat(makeEntry(6, 5, ['nutrition']), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/nutrition/i);
  });

  test('includes relationships message when relationships tag appears 2 or more times', () => {
    const entries = repeat(makeEntry(6, 5, ['relationships']), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/relationships/i);
  });

  test('does not include a tag message when a tag appears only once', () => {
    // one sleep entry surrounded by untagged entries — sleep count stays at 1
    const entries = [
      makeEntry(6, 5, ['sleep']),
      makeEntry(6, 5, []),
      makeEntry(6, 5, []),
    ];
    const result = generateInsight(entries);
    expect(result).not.toMatch(/sleep has come up/i);
  });

  test('does not include a tag message for an unrecognised tag even with 2+ appearances', () => {
    const entries = repeat(makeEntry(6, 5, ['unknown_tag']), 3);
    const result = generateInsight(entries);
    // none of the six known tag phrases should appear
    const knownTagPhrases = ['sleep has come up', 'workload keeps', 'logging social', 'exercise is appearing', 'nutrition has come up', 'relationships have been'];
    knownTagPhrases.forEach(phrase => expect(result).not.toMatch(new RegExp(phrase, 'i')));
  });

  test('picks the most frequent tag when multiple tags are present', () => {
    const entries = [
      makeEntry(6, 5, ['sleep', 'workload']),
      makeEntry(6, 5, ['sleep']),
      makeEntry(6, 5, ['workload']),
    ];
    // sleep: 2, workload: 2 — tied, but sleep appears first so it wins
    const result = generateInsight(entries);
    expect(result).toMatch(/sleep/i);
  });
});

describe('generateInsight — combined scenarios', () => {
  test('low mood + high stress + sleep tag produces all three feedback sentences', () => {
    const entries = repeat(makeEntry(3, 8, ['sleep']), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/lower side/i);
    expect(result).toMatch(/quite high/i);
    expect(result).toMatch(/sleep/i);
  });

  test('high mood + low stress with no tags produces only two sentences', () => {
    const entries = repeat(makeEntry(9, 2, []), 3);
    const result = generateInsight(entries);
    expect(result).toMatch(/fairly high/i);
    expect(result).toMatch(/manageable/i);
    const sentences = result.split('. ').filter(Boolean);
    expect(sentences.length).toBe(2);
  });
});
