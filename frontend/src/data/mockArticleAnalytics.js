export const defaultWindow = 2;

export const windows = [
  { start: '09:55', end: '10:00', total: 1844 },
  { start: '10:00', end: '10:05', total: 2178 },
  { start: '10:05', end: '10:10', total: 2487 },
  { start: '10:10', end: '10:15', total: 2786 },
  { start: '10:15', end: '10:20', total: 2640 },
  { start: '10:20', end: '10:25', total: 3178 },
  { start: '10:25', end: '10:30', total: 3021 },
];

export const languages = {
  enwiki: 'English',
  frwiki: 'French',
  arwiki: 'Arabic',
  eswiki: 'Spanish',
};

export const articles = [
  ['Artificial intelligence', 'enwiki', [163, 301, 248, 456, 403, 696, 584]],
  ['2026 FIFA World Cup', 'enwiki', [175, 214, 229, 271, 239, 326, 310]],
  ['Climate change', 'enwiki', [132, 159, 187, 202, 195, 216, 211]],
  ['Python (programming language)', 'enwiki', [117, 152, 164, 183, 174, 201, 198], 'Python (programming)'],
  ['Wikipedia', 'enwiki', [98, 125, 142, 160, 168, 175, 166]],
  ['Machine learning', 'frwiki', [86, 117, 128, 152, 137, 169, 154]],
  ['Palestine', 'arwiki', [76, 113, 119, 146, 127, 151, 142]],
  ['Solar System', 'enwiki', [84, 98, 107, 109, 118, 134, 126]],
  ['Quantum computing', 'enwiki', [68, 89, 96, 115, 108, 132, 121]],
  ['Open-source software', 'eswiki', [56, 81, 88, 95, 87, 105, 97]],
].map(([title, wiki, edits, chartTitle = title]) => ({ title, wiki, edits, chartTitle }));
