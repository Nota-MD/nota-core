import { syllables } from "@react-pdf/hyphenate/en-us";

const WORD = /[A-Za-z]+/gu;

/**
 * Return UTF-16 offsets inside `text` where Liang can insert a discretionary
 * hyphen. The caller keeps the document text unchanged; offsets only shape
 * Knuth-Plass break opportunities.
 */
export function hyphenationCuts(text: string): number[] {
  const cuts: number[] = [];
  for (const match of text.matchAll(WORD)) {
    const word = match[0];
    const start = match.index;
    const pieces = syllables(word);
    let offset = start;
    for (let index = 0; index < pieces.length - 1; index += 1) {
      offset += pieces[index]?.length ?? 0;
      if (offset > start && offset < start + word.length) cuts.push(offset);
    }
  }
  return cuts;
}
