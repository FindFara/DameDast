

export function reviewQueue(c) {
  c={...c,records:c.records.filter(row=>!row.deleted)};
  const reviews = new Map(c.records.filter(row => row.kind === "languageReview")
    .map(row => [JSON.stringify([row.data.vocabularyId, row.data.term]), row]));
  return c.records.filter(row => row.kind === "languageVocabulary").sort((a, b) => b.data.date.localeCompare(a.data.date))
    .flatMap(row => (row.data.words || []).map(word => ({
      ...word, vocabularyId: row.id, review: reviews.get(JSON.stringify([row.id, word.term]))
    }))).filter(word => !word.review || word.review.data.dueOn <= c.today);
}
