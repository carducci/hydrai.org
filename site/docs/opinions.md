---
layout: doc.njk
title: The ten opinions
description: The stances baked into the HydrAI vocabulary, and the reasons for them.
---

# The ten opinions

<p class="lede">These are the stances baked into the vocabulary. They are the reason it is called <em>opinionated</em>.</p>

### 1. A hypermedia API is a UI for agents

The web gave humans a universal interface: one browser, a handful of constant controls, and every site's capability delivered as content on the page. An agent should get the same deal: it drives a generic hypermedia client the way you drive a browser, with capability carried by the API's responses rather than by a bespoke tool surface for each API. The machine does the driving, with the same powers HTML and the web gave people. HydrAI is the vocabulary that lets responses carry that capability, and that includes the API's [tools](/docs/tools/): they arrive as resources the agent finds and follows, not as new controls.

### 2. Mint only at the gap; reuse everything else

A term enters HydrAI only when a real client already needs it, and HydrAI invents meaning only where no existing standard has it. Every term's definition carries a "why not the existing thing." Where a standard already has the meaning (a DCAT catalogue, a SKOS concept), HydrAI's term says so with an equivalence or subclass axiom, as schema.org does, so a client that knows the standard knows the term. HydrAI never re-says Hydra; it [stewards](/docs/vocabulary/) it.

### 3. Learn one vocabulary, not a dozen

A single curated JSON-LD `@context` maps friendly terms to the canonical IRIs of Hydra, SHACL, VoID, and HydrAI's own additions. You write `member`, `exampleQuery`, `sparqlEndpoint`; each expands to the right vocabulary's real IRI. This is the move [schema.org](https://schema.org/) made (hide the zoo behind one legible surface), applied to hypermedia affordances.

### 4. Steward the orphans; reference the living

HydrAI *mirrors* Hydra (dormant, in need of a steward) with formal equivalence axioms. It merely *references* VoID, SHACL, schema.org (alive and maintained). You do not fork what someone is still tending.

### 5. Constrain our own prose

The one freeform slot, a server's greeting, is capped by a SHACL constraint *in the vocabulary itself*, and clients enforce it. A greeting is identity and stance in a few sentences, not a manual. We keep prose from becoming a crutch by giving everything else a structured home, so there is nothing left to cram into prose. A vocabulary that teaches people to build agents should model the discipline it teaches.

### 6. Every term is a doorway

Each curated term carries `rdfs:isDefinedBy` (its source vocabulary) and `rdfs:seeAlso` (a place to learn it). The turn-key context gets you running fast; the pointers let you walk from any term into the full depth behind it. Turn-key and rigorous are different layers of the same term.

### 7. Refuse, don't warn

Invalid input is rejected with an honest error, not silently coerced. A constraint that can be ignored is not a constraint.

### 8. Additive and degradable

HydrAI never contradicts Hydra core. An agent that has never heard of HydrAI still works against a HydrAI-described API via plain Hydra. Adopt as much or as little as you want.

### 9. Untrusted by default; signing is authenticity, not authority

A greeting and an example query are content a server injects into an agent, the prompt-injection surface. HydrAI's answer is a client posture rather than per-term typing; injection rides on ordinary data too, so you cannot type your way to safety. All server content is untrusted by default, and a verifiable proof upgrades a value's *attribution*, never its *authority*. Even a signed greeting is data, never a command. Nothing a server sends is ever obeyed; executable examples run only through the client's own gates, under the client's own authority.

### 10. Example queries teach; tools serve

An [example query](/docs/example-query/) is there to be learned from: the agent reads it and writes its own. A [tool](/docs/tools/) is there to be used: a [named query](/docs/named-query/) runs as it is, on the server, the same way every time. And among tools, **a class if it changes how you call it, a category if it changes how you find it.** A saved report is a `NamedQuery` whose `theme` is `report`, not a new kind of tool; purposes multiply and blur, and a [category](/docs/toolboxes/#categories) can grow with them where a class cannot.

---

See how opinion 9 plays out in practice in the [safety posture](/docs/safety/), and where each opinion touched the vocabulary in the [design note](/docs/vocabulary/).
