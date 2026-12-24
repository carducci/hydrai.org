import { createServer, type Server as HttpServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { type AddressInfo } from 'node:net'
import { afterAll, describe, expect, it } from 'vitest'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'

import { createHydraMcpServer } from '../mcp/server'
import { createSessionStore } from '../mcp/session'

/**
 * Review of query-remote-only (PR 9): the map a remote-only server returns when the entry point
 * advertises an endpoint that does not answer the probe.
 *
 * The requirement "The session map states where queries run" says the map, with `localQueries:
 * false`, must not say queries run locally (design D3: "An agent reading the map is not told that
 * queries run locally"). The tier assessment's caveat for an advertised-but-silent endpoint says
 * analytics "will be computed locally over materialised collections", and the map carries it
 * unchanged, directly above the line saying SPARQL is not available.
 */

const LEND = 'https://lending.example/ns#'
const LD_CONTEXT = ['http://www.w3.org/ns/hydra/context.jsonld', { lend: LEND }]
const fixturePath = fileURLToPath(new URL('./fixtures/library-vocab.json', import.meta.url))

/** The fixture API, advertising `void:sparqlEndpoint` at `/sparql`, which answers nothing (404). */
async function startSilentEndpointHydra(): Promise<{ origin: string; server: HttpServer }> {
  let origin = ''
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', origin).pathname
    const send = (body: unknown, link?: string) => {
      response.writeHead(200, { 'Content-Type': 'application/ld+json', ...(link ? { Link: link } : {}) })
      response.end(JSON.stringify(body))
    }
    if (path === '/Api/') {
      send(
        {
          '@context': LD_CONTEXT,
          '@id': `${origin}/Api/`,
          '@type': 'EntryPoint',
          'http://rdfs.org/ns/void#sparqlEndpoint': { '@id': `${origin}/sparql` },
        },
        `</Api/Vocab>; rel="http://www.w3.org/ns/hydra/core#apiDocumentation"`,
      )
      return
    }
    if (path === '/Api/Vocab') {
      send(JSON.parse(readFileSync(fixturePath, 'utf8').replaceAll('https://lending.example/api', origin)))
      return
    }
    if (path === '/stacks') {
      send({ '@context': LD_CONTEXT, '@id': `${origin}/stacks`, '@type': 'Collection', totalItems: 0, member: [] })
      return
    }
    response.writeHead(404, { 'Content-Type': 'text/plain' })
    response.end(`no route for ${path}`)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  return { origin, server }
}

const servers: HttpServer[] = []

afterAll(async () => {
  await Promise.all(servers.map((server) => new Promise<void>((resolve) => server.close(() => resolve()))))
})

describe('a remote-only map, when the advertised endpoint did not answer (review of PR 9)', () => {
  it('does not tell the agent that analytics will be computed locally', async () => {
    const fake = await startSilentEndpointHydra()
    servers.push(fake.server)

    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
    const { server } = createHydraMcpServer({
      store: createSessionStore(),
      logSink: () => undefined,
      defaultToken: null,
      localQueries: false,
    })
    await server.connect(serverTransport)
    const client = new Client({ name: 'review', version: '0' })
    await client.connect(clientTransport)

    const result = (await client.callTool({
      name: 'connect',
      arguments: { entrypoint: `${fake.origin}/Api/` },
    })) as { content?: { text?: string }[] }
    const map = (result.content ?? []).map((block) => block.text ?? '').join('\n')

    expect(map).toContain(`SPARQL is not available on this server`)
    expect(map).not.toMatch(/locally/)
  })
})
