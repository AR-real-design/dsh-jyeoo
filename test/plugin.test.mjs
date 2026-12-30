import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { apply, inject, name } from '../index.js'

function harness() {
  const calls = { injects: [] }
  const ctx = {
    mcpManager: {
      register(server, entry) {
        calls.mcp = { server, entry }
        return () => {}
      },
    },
    systemPrompt: {
      getSectionOrder(key) {
        return key === 'MCP_SERVERS' ? 50 : 0
      },
      section(section) {
        calls.prompt = section
      },
    },
    inject(dependencies, callback) {
      calls.injects.push(dependencies.join(','))
      const scope = {
        effect(fn) {
          return fn()
        },
        mcpAccounts: {
          register(registration) {
            calls.account = registration
            return () => {}
          },
        },
        skills: {
          register(registration) {
            calls.skill = registration
            return () => {}
          },
        },
      }
      callback(scope)
    },
  }
  return { calls, ctx }
}

test('registers the Jyeoo MCP server, account, guidance, and skill', () => {
  const { calls, ctx } = harness()
  apply(ctx)

  assert.equal(name, 'jyeoo')
  assert.deepEqual(inject, ['mcpManager', 'systemPrompt'])
  assert.equal(calls.mcp.server, 'yoyoai')
  assert.equal(calls.mcp.entry.transport, 'streamable-http')
  assert.equal(calls.mcp.entry.url, 'https://api.jyeoo.com/mcp')
  assert.equal(calls.mcp.entry.oauth.credentialKey, 'mcp-client/yoyoai')
  assert.equal(calls.mcp.entry.oauth.scope, 'mcp:tools offline_access')
  assert.equal(calls.mcp.entry.toolLoading, 'on-demand')

  assert.equal(calls.prompt.name, 'yoyoai')
  assert.equal(calls.prompt.order, 50)
  assert.match(calls.prompt.text, /mcp__yoyoai__\*/)
  assert.match(calls.prompt.text, /stop polling/)

  assert.equal(calls.account.server, 'yoyoai')
  assert.equal(calls.account.packageName, 'dsh-jyeoo')
  assert.equal(calls.account.copy.connect.zh, '连接菁优网')
  assert.equal(calls.account.copy.connect.en, 'Connect Jyeoo')

  assert.equal(calls.skill.name, 'yoyoai')
  assert.equal(calls.skill.source, 'bundled')
  assert.deepEqual(calls.skill.invocation, { modelInvocable: true, userInvocable: true })
  assert.match(calls.skill.content, /mcp__yoyoai__search_papers/)
  assert.match(calls.skill.content, /mcp__yoyoai__create_paper/)
  assert.match(calls.skill.content, /mcp__yoyoai__get_paper_result/)
  assert.match(calls.skill.content, /ask_user_question/)
  assert.ok(!calls.skill.content.startsWith('---'), 'frontmatter must be stripped')
})

test('package manifest, locale metadata, and detail files are present', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.license, 'MIT')
  assert.equal(pkg.icon, './icon.svg')
  assert.ok(!pkg.private)
  for (const file of ['en', 'zh']) {
    const locale = JSON.parse(readFileSync(new URL(`../locale/${file}.json`, import.meta.url), 'utf8'))
    assert.ok(locale.meta.title)
    assert.ok(locale.meta.description)
    const detail = locale.meta.detail
    assert.ok(detail)
    const markdown = readFileSync(new URL(`../${detail}`, import.meta.url), 'utf8').trim()
    assert.match(markdown, /^!\[[^\]]+\]\([^)]+\)$/, 'detail document must contain exactly one image line')
  }
  assert.ok(readFileSync(new URL('../icon.svg', import.meta.url), 'utf8').includes('<svg'))
})
