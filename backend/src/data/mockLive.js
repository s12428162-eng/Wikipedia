const rows = [
  ["Artificial intelligence", "AlexWiki", "enwiki", false],
  ["2026 FIFA World Cup", "CitationBot", "enwiki", true],
  ["Climate change", "WikiEditor42", "dewiki", false],
  ["Python (programming language)", "DataFixBot", "enwiki", true],
  ["Palestine", "NourWiki", "arwiki", false],
  ["Quantum computing", "ArchiveBot", "enwiki", true],
  ["Solar System", "Editor2026", "enwiki", false],
  ["Wikipedia", "SamWiki", "enwiki", false],
  ["Machine learning", "MarieEditor", "frwiki", false],
  ["Open-source software", "OpenKnowledge", "eswiki", true],
  ["Tokyo", "TokyoEditor", "jawiki", false],
  ["Mathematics", "MathEditor", "enwiki", false],
  ["Internet", "NetBot", "enwiki", true],
  ["Science", "ScienceEditor", "enwiki", false],
  ["History", "HistoryEditor", "enwiki", false],
];

let sequence = 0;

function createEvent(row, timestamp) {
  const [title, user, wiki, bot] = row;

  return {
    id: `demo-${++sequence}`,
    title,
    user,
    wiki,
    bot,
    timestamp,
    namespace: 0,
    type: "edit",
  };
}

export function initialEvents() {
  const now = Math.floor(Date.now() / 1000);

  return rows.map(function (row, index) {
    return createEvent(row, now - 5 - index * 4);
  });
}

export function nextEvent() {
  const index = Math.floor(Math.random() * rows.length);
  const timestamp = Math.floor(Date.now() / 1000);

  return createEvent(rows[index], timestamp);
}

export const initialStats = {
  totalEvents: 124860,
  humanEvents: 97391,
  botEvents: 27469,
  eventsPerSecond: 48.2,
};