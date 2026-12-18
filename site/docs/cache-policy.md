---
layout: doc.njk
title: Cache policy
description: A hydrAI CachePolicy says who may store a tool's result and for how long, in terms that map to the directives of RFC 9111 and RFC 5861.
---
{% from "termref.njk" import termCard, shapeCard %}

# Cache policy

<p class="lede">A tool's result can often be reused: a weekly report does not change between nine and five past nine. A cache policy says so in the tool's description, before anyone calls it, in terms that map one-to-one to HTTP caching.</p>

## What it is for

HTTP already says how a response may be cached, but only on the response, after the request. An agent choosing between calling a tool again and reusing what it has wants to know beforehand. A [`CachePolicy`](/ns/agent#CachePolicy), linked from the tool by [`cachePolicy`](/ns/agent#cachePolicy), states it as data:

| Term | Means | HTTP |
|---|---|---|
| [`cacheScope`](/ns/agent#cacheScope) [`PrivateCache`](/ns/agent#PrivateCache) | only the caller's own cache may store it | `private` (RFC 9111) |
| `cacheScope` [`SharedCache`](/ns/agent#SharedCache) | any cache may store it | `public` (RFC 9111) |
| `cacheScope` [`NoStore`](/ns/agent#NoStore) | no cache may store it | `no-store` (RFC 9111) |
| [`maxAge`](/ns/agent#maxAge) | how long it stays fresh, as an `xsd:duration` | `max-age` (RFC 9111) |
| [`staleWhileRevalidate`](/ns/agent#staleWhileRevalidate) | how long a stale copy may be served while a fresh one is fetched | `stale-while-revalidate` (RFC 5861) |
| [`expiresAt`](/ns/agent#expiresAt) | when it goes stale: an `xsd:dateTime`, or a [run-time value](/docs/run-time-values/) | `Expires` (RFC 9111) |

Durations are durations (`"PT5M"^^xsd:duration`) rather than counts of seconds, and `expiresAt` can be a run-time value, so "until the end of today" is one term the server resolves.

```turtle
</queries/9f3c…> hydrai:cachePolicy [
    a hydrai:CachePolicy ;
    hydrai:cacheScope           hydrai:PrivateCache ;
    hydrai:maxAge               "PT5M"^^xsd:duration ;
    hydrai:staleWhileRevalidate "PT1M"^^xsd:duration ] .
```

## The server has the last word

A server answers the policy as `Cache-Control` and `Expires` headers on the tool's result. It may narrow the policy, and says so when it does: a server that caps every result at `private` (because results depend on who asks) serves a `SharedCache` tool's result as `private` and documents the cap. It never widens one.

## The definitions

{{ termCard(vocab.byLocal.CachePolicy, 3) }}
{{ termCard(vocab.byLocal.cachePolicy, 3) }}
{{ termCard(vocab.byLocal.cacheScope, 3) }}
{{ termCard(vocab.byLocal.CacheScope, 3) }}
{{ termCard(vocab.byLocal.PrivateCache, 3) }}
{{ termCard(vocab.byLocal.SharedCache, 3) }}
{{ termCard(vocab.byLocal.NoStore, 3) }}
{{ termCard(vocab.byLocal.maxAge, 3) }}
{{ termCard(vocab.byLocal.staleWhileRevalidate, 3) }}
{{ termCard(vocab.byLocal.expiresAt, 3) }}

{{ shapeCard(vocab.byLocal.CachePolicyShape, 3) }}
