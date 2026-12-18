# Style guide: how hydrai.org prose reads

Every reader-facing word on hydrai.org (the site, the README, the client's docs) follows this guide.
The vocabulary's own `rdfs:comment`s follow it too, minus the personality: a definition is plain.
It is Michael Carducci's voice, condensed for this repository; `npm test` checks the mechanical rules
(`site/style.test.mjs`).

## What governs

1. **Authentic, never impressive.** Say what is true and stop. That is enough to impress the right
   reader.
2. **Precision over distillation.** Say exactly what you mean. Exact beats short. A sentence that
   could appear on any vocabulary's site has no business on this one.
3. **Choose every word.** Language shapes thought: interrogate a borrowed term before using it, and
   prefer the vocabulary's own term to a near synonym.
4. **One smart outsider.** Write to one reader who knows the web and has never seen hydrAI. A line
   must land without the backstory.
5. **Credit what you borrow.** Name the pattern's author and source (Sletten's *Named Query*, the
   W3C's DCAT). An attribution you cannot verify stays off the page.

## Punctuation

- **Em dash:** Chicago style, closed up (X—Y), and only as a pair around a thought within a thought.
  Never a single dash as a colon, a pivot or a trailing clause. Never spaced (` — `). At most one pair
  per ten paragraphs.
- **Semicolons** join a cause to its consequence. Use them.
- **Parentheses** carry what the reader may skip: a gloss, an acronym, a cross-reference, an example,
  a wry aside.
- **The read-aloud test:** where the voice drops, parentheses; where it lifts or doubles back, a pair
  of dashes; neither, a comma.
- **The Oxford comma**, always. "Organizations," not "enterprises."

## Reaches to redirect

| The reach | Write instead |
|---|---|
| "It's not X, it's Y"; "Not just X, but Y" | Lead with what it is. One clearing negation per page, at most. |
| "Do more than simply X" | The specific claim |
| unlock, leverage, elevate, empower | The actual outcome |
| transformative, game-changing, revolutionary | Show it |
| seamlessly, quietly, load-bearing, robust (as praise) | The concrete thing: what works, who didn't notice, what breaks without it |
| "In today's landscape"; "At the end of the day" | Cut; start with the claim |
| "But here's the thing"; "Here's what nobody tells you"; "The secret is" | Cut the windup; state the claim cold |
| "Whether you're X or Y" | Write to one reader |
| "Simply put"; "In other words" | Rewrite the unclear sentence |
| "Dive into"; "Let's explore" | A specific verb, or just begin |
| Anaphoric triplets ("Always X. Always Y. Always Z.") | One claim, once |
| "That's what X means in practice" | Cut the meta-sentence |
| A stack of hedges | Name the trade-off and stop |
| A defensive line answering a question nobody asked | Cut |
| Braggadocio, grand claims, famous comparisons | Plain confidence |

These are one failure in different costumes: a stock phrase carrying the feeling of significance
without earning it. The fix is the same each time: replace it with the concrete thing. If there is no
concrete thing, the sentence had no point to make.

## Moves that are his (sparingly)

- **The staccato punch:** a declarative, then its stripped repeat. Once per page.
- **Setup and reveal:** withhold the real identity of a thing until the reveal, and deliver it
  without announcing it.
- **Interrogate the word:** quote the field's term, then cross-examine it.
- **An everyday analogy as structure:** it organizes a whole section (the browser that reads a search
  form out of the page); never decoration.

## On this site in particular

- A term is written as the vocabulary writes it (`NamedQuery`, `hydrai:toolbox`), in code, and links
  to its page the first time it appears on a page.
- A page says what a term is for before how it is shaped.
- Facts stay plain: versions, IRIs, RFC numbers and what ships today are stated, not seasoned.
