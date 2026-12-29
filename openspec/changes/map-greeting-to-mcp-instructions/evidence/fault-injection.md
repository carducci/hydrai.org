# Proof each check fires (task 3.1)

Each fault was introduced, `bash /usr/local/libexec/gonk-builders/build-hydrai.sh` run, the named test seen to
fail, and the fault undone with `git checkout`.

| Requirement | Fault | Failing test |
|---|---|---|
| The vocabulary says how a greeting maps to MCP instructions | restore the old Orientation row ("MCP's died with `initialize`") in `site/docs/vocabulary.md` | `site: the Orientation row says `instructions` belongs to one protocol's connection, and no page says it died`: "site/docs/vocabulary.md says MCP's instructions died" |
| The vocabulary says how a greeting maps to MCP instructions | drop the D1 sentence from `greeting`'s comment in `vocab/agent.ttl` | `agent#: greeting's comment says the API's own MCP server can deliver it as `instructions`` |
| Only the API's publisher delivers its greeting as instructions | remove the "Over MCP" section heading from `site/docs/greeting.md` | `site: the greeting page limits `instructions` to the API's own publisher, and links the safety page`: "greeting.md has a section on MCP" |

## Note on the definition's wording

Design D1 writes the sentence with `instructions` in backticks. The term card renders `rdfs:comment` as plain
text and no other comment in `agent.ttl` uses backticks (STYLE.md: "a definition is plain"), so the Turtle
carries the same words without them: "The API's own MCP server can deliver it as the protocol's instructions."
The test accepts either form, as the NamedQuery test does.
