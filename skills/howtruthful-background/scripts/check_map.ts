#!/usr/bin/env -S deno run
// Reads HowTruthful markdown on stdin. Prints any format or length problems,
// then one sentence per parent/child pair, so that each pair can be judged
// without the rest of the tree around it. Exits 1 if there were problems.
//
// The script can't tell whether a sentence is true. That's the reader's job.

const MAX_STATEMENT_LENGTH = 255;
const BARE_URL = /^https?:\/\/\S+$/;

export interface MapCheck {
  problems: string[];
  pairs: string[];
}

export function checkMap(markdown: string): MapCheck {
  const problems: string[] = [];
  const pairs: string[] = [];
  // The current line's ancestors, outermost first.
  const ancestors: { indent: number; text: string }[] = [];

  markdown.split(/\r?\n/).forEach((raw, index) => {
    if (!raw.trim()) return;
    const line = index + 1;
    const match = raw.match(/^( *)- ([+-]?)[1-5] (.*\S)\s*$/);
    if (!match) {
      problems.push(`line ${line}: not a rated list item: ${raw.trim()}`);
      return;
    }
    const [, { length: indent }, sign, text] = match;
    while (ancestors.length > 0 && ancestors.at(-1)!.indent >= indent) {
      ancestors.pop();
    }
    const parent = ancestors.at(-1);
    ancestors.push({ indent, text });

    const isUrl = BARE_URL.test(text);
    if (!isUrl && text.length > MAX_STATEMENT_LENGTH) {
      problems.push(
        `line ${line}: ${text.length} characters, over the limit of ${MAX_STATEMENT_LENGTH}: ${text}`,
      );
    }
    if (!parent) {
      if (sign) problems.push(`line ${line}: top-level but signed: ${text}`);
      return;
    }
    if (!sign) {
      problems.push(`line ${line}: nested but has no + or - sign: ${text}`);
      return;
    }
    // A bare URL is a citation, not something anyone would say.
    if (isUrl) return;
    const side = sign === "+" ? "for" : "against";
    pairs.push(
      `line ${line}: Someone arguing ${side} "${parent.text}" might say "${text}"`,
    );
  });

  if (ancestors.length === 0) problems.push("no statements found");
  return { problems, pairs };
}

if (import.meta.main) {
  const { problems, pairs } = checkMap(
    await new Response(Deno.stdin.readable).text(),
  );
  if (problems.length > 0) {
    console.log(`Problems to fix:\n${problems.join("\n")}\n`);
  }
  console.log(`Pairs to judge:\n${pairs.join("\n")}`);
  if (problems.length > 0) Deno.exit(1);
}
