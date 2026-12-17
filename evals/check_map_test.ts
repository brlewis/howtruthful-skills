import { assertEquals } from "jsr:@std/assert@1";
import { checkMap } from "../skills/howtruthful-background/scripts/check_map.ts";

Deno.test("pairs each child with its immediate parent", () => {
  const { problems, pairs } = checkMap(`- 3 The sky is blue.
  - +3 The sky looks blue.
    - +3 https://example.com/sky
  - -4 The sky is gray.
    - +3 The sky is cloudy.
- 2 Grass is green.
`);
  assertEquals(problems, []);
  assertEquals(pairs, [
    'line 2: Someone arguing for "The sky is blue." might say "The sky looks blue."',
    'line 4: Someone arguing against "The sky is blue." might say "The sky is gray."',
    'line 5: Someone arguing for "The sky is gray." might say "The sky is cloudy."',
  ]);
});

Deno.test("allows 255 characters but not 256, and exempts bare URLs", () => {
  const url = "https://example.com/" + "a".repeat(300);
  const { problems } = checkMap(
    `- 3 ${"a".repeat(255)}\n  - +3 ${"b".repeat(256)}\n  - +3 ${url}\n`,
  );
  assertEquals(problems.length, 1);
  assertEquals(problems[0].startsWith("line 2: 256 characters"), true);
});

Deno.test("reports lines that don't fit the format", () => {
  const { problems } = checkMap(
    "# Title\n- +3 Signed root.\n  - 3 Unsigned child.\n",
  );
  assertEquals(problems, [
    "line 1: not a rated list item: # Title",
    "line 2: top-level but signed: Signed root.",
    "line 3: nested but has no + or - sign: Unsigned child.",
  ]);
  assertEquals(checkMap("").problems, ["no statements found"]);
});
