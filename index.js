/**
 * Jyeoo (菁优网) connector for DeepSeek Harness.
 *
 * Registers Jyeoo's hosted MCP server with the shared MCP manager, shows the
 * account on the plugin page, adds naming guidance to the system prompt, and
 * contributes the ported Jyeoo workflow as a bundled skill. Connection,
 * OAuth authorization, saved grants, token refresh, and sign-out all belong
 * to the shared MCP manager and credentials provider.
 *
 * This is a community port of the workflow exposed by the official WorkBuddy
 * connector `yoyoai`; it is not an official DeepSeek connector.
 */

import { readFileSync } from 'node:fs'

export const name = 'jyeoo'
export const inject = ['mcpManager', 'systemPrompt']

// Keep the upstream connector id so tool names and the credential key stay
// stable and comparable with WorkBuddy: mcp__yoyoai__<tool>.
const SERVER_NAME = 'yoyoai'
const CREDENTIAL_KEY = 'mcp-client/yoyoai'
const PACKAGE_NAME = 'dsh-jyeoo'
const MCP_URL = 'https://api.jyeoo.com/mcp'
// Request offline_access so the shared MCP manager can refresh the grant
// without another browser login. The server advertises both scopes.
const OAUTH_SCOPE = 'mcp:tools offline_access'
const SKILL_NAME = 'yoyoai'

const SKILL_DESCRIPTION = '服务于K12教师与学生：搜索全国各地各学科已有试卷，或用 AI 组卷；只展示试卷元信息、细目表和菁优网链接。'
  + ' Search existing K-12 exam papers and create papers with AI from Jyeoo (菁优网).'

const GUIDANCE = 'Tools named `mcp__yoyoai__*` come from the Jyeoo (菁优网) plugin. In user-facing replies, call it the 菁优网 plugin (Jyeoo in English), not MCP. '
  + 'If neither `mcp__yoyoai__*` tools nor an on-demand tool list for server `yoyoai` appears, Jyeoo is not connected yet; ask the user to connect it on the 菁优网 plugin page in Plugins. '
  + 'Use `search_papers` for existing exam papers and `create_paper` / `get_paper_result` for AI paper creation. '
  + 'After a successful paper creation, present the metadata, item outline, and links, then stop polling; continue only if the user asks to adjust or create another paper. '
  + 'Exam paper question text, answers, and analyses are copyrighted and are not returned: show only metadata, item outlines, and jyeoo.com links, never invent missing fields, and omit account or phone-number prefixes from displayed paper names.'

const COPY = {
  title: {
    zh: '菁优网账号',
    en: 'Jyeoo account',
  },
  connect: {
    zh: '连接菁优网',
    en: 'Connect Jyeoo',
  },
  activation: {
    title: {
      zh: '连接菁优网账号',
      en: 'Connect your Jyeoo account',
    },
    body: {
      zh: '菁优网插件已经开启。连接你的菁优网账号后，就可以搜索试卷和组卷。',
      en: 'The Jyeoo plugin is on. Connect your Jyeoo account to search exam papers and create papers.',
    },
  },
  detail: {
    disconnected: {
      zh: '连接菁优网账号后，可以搜索已有试卷并使用 AI 组卷。题目正文、答案和解析仍在菁优网查看。',
      en: 'Connect your Jyeoo account to search existing exam papers and create papers with AI. Question text, answers, and analyses remain on Jyeoo.',
    },
    waitingBrowser: {
      zh: '已打开菁优网登录授权页面。在浏览器中完成登录授权后，回到这里查看结果。',
      en: 'The Jyeoo sign-in page is open. Complete sign-in and authorization in your browser, then return here.',
    },
    authorizing: {
      zh: '正在完成菁优网授权。',
      en: 'Finishing authorization with Jyeoo.',
    },
    connecting: {
      zh: '正在连接菁优网。',
      en: 'Connecting to Jyeoo.',
    },
    connected: {
      zh: '菁优网已连接，可以在对话中搜索试卷和组卷。',
      en: 'Jyeoo is connected. You can search exam papers and create papers in conversations.',
    },
    rejected: {
      zh: '菁优网拒绝了已保存的授权。请重新连接账号。',
      en: 'Jyeoo rejected the saved authorization. Reconnect your account.',
    },
    scope: {
      zh: '已保存的授权缺少菁优网所需的权限。请重新连接账号。',
      en: 'The saved authorization lacks a permission Jyeoo requires. Reconnect your account.',
    },
  },
  signOut: {
    title: {
      zh: '退出菁优网登录？',
      en: 'Sign out of Jyeoo?',
    },
    body: {
      zh: '这会删除本机保存的菁优网授权。之后需要重新连接才能使用试卷搜索和组卷。',
      en: 'This removes the Jyeoo authorization saved on this device. You will need to connect again to use paper search and paper creation.',
    },
  },
  notice: {
    connected: {
      zh: '菁优网账号已连接。',
      en: 'Jyeoo account connected.',
    },
    signedOut: {
      zh: '已退出菁优网账号。',
      en: 'Jyeoo account signed out.',
    },
  },
}

/** Read the bundled skill body, dropping its YAML frontmatter. */
function readSkillContent() {
  const raw = readFileSync(new URL('./skills/yoyoai/SKILL.md', import.meta.url), 'utf8')
  const frontmatter = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/u.exec(raw)
  const content = (frontmatter === null ? raw : raw.slice(frontmatter[0].length)).trim()
  if (content.length === 0) throw new Error('dsh-jyeoo: bundled skill is empty')
  return content
}

/**
 * Register the Jyeoo MCP server, its naming guidance, its plugin-page account,
 * and its bundled skill for the lifetime of this plugin.
 * @param ctx - Context carrying the MCP manager and system prompt.
 */
export function apply(ctx) {
  ctx.mcpManager.register(SERVER_NAME, {
    transport: 'streamable-http',
    url: MCP_URL,
    oauth: {
      credentialKey: CREDENTIAL_KEY,
      scope: OAUTH_SCOPE,
    },
    toolLoading: 'on-demand',
  })

  // Sections at one order sort by name, so `yoyoai` sits with other MCP
  // server guidance sections.
  ctx.systemPrompt.section({
    name: SERVER_NAME,
    order: ctx.systemPrompt.getSectionOrder('MCP_SERVERS'),
    text: GUIDANCE,
  })

  ctx.inject(['mcpAccounts'], (scope) => {
    scope.effect(() => scope.mcpAccounts.register({
      server: SERVER_NAME,
      packageName: PACKAGE_NAME,
      copy: COPY,
    }), 'jyeoo: Plugins page account')
  })

  // Register only when the skills service is present; the MCP tools and the
  // connection itself do not depend on the skill catalog.
  ctx.inject(['skills'], (scope) => {
    scope.effect(() => scope.skills.register({
      name: SKILL_NAME,
      description: SKILL_DESCRIPTION,
      content: readSkillContent(),
      source: 'bundled',
      invocation: { modelInvocable: true, userInvocable: true },
    }), 'jyeoo: bundled skill')
  })
}
