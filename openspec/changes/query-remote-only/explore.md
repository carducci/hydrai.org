# Explore: query-remote-only

## Intent

Written by Pax; Michael confirms it by merging the spec PR.

- **What Michael is after:** the Mago MCP connector's `sparql` tool (carducci/mago-mcp
  `sparql-tool`, `mago#1868`), run only on Mago's own endpoint, so no member's graph sits in the
  shared server's memory (his 2026-12-14 decision).
- **Why it lands here:** he chose to keep SPARQL off the local path by composing HydraClient's
  steps in mago-mcp, "falling back to A if the wrapper can't reach what it needs" ("I go with both
  of your leans", 2026-12-24). It can't: a `Session` exposes no graph or model. So this change
  gives the MCP server one option, `localQueries`, and leaves every other caller as it is.
- **What he'd hate to see:** a whole collection materialised in a shared server to answer a
  query, or a confident wrong total from an endpoint out of step with the API. Refusals carry the
  counts.

## Transcript

The conversation is in carducci/mago-mcp, `openspec/changes/sparql-tool/explore.md`.
