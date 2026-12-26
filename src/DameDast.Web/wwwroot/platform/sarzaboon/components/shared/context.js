import { dailyVocabulary } from "../../../../language-model.js";

export function languageContext(c) {
  const kind = name => c.records.filter(row => row.kind === name);
  const todayWords = dailyVocabulary(c.records, c.today).data.words;
  const vocabulary = kind("languageVocabulary");
  const words = vocabulary.flatMap(row => row.data.words || []);
return {kind,todayWords,vocabulary,words};
}
