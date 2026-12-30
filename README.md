# 菁优网连接器（dsh-jyeoo）

[![test](https://github.com/AR-real-design/dsh-jyeoo/actions/workflows/test.yml/badge.svg)](https://github.com/AR-real-design/dsh-jyeoo/actions/workflows/test.yml)

![菁优网连接器示意图](docs/preview.svg)

把菁优网（Jyeoo）的托管 MCP 服务接入 DeepSeek Harness，在对话中搜索已有试卷、用 AI 组卷并查看试卷细目表。菁优网面向 K12 教师与学生。

本插件是社区移植版，根据 WorkBuddy 官方连接器 `yoyoai` 1.0.5 的公开元数据、工具说明和技能文件适配而来，并针对 DSH 的 OAuth、按需工具加载和技能机制重写。**不是 DeepSeek 官方连接器，也与菁优网、WorkBuddy 没有隶属关系。**

## 功能

- 搜索全国各地、各学科已有试卷和真题，返回标题、学科、年级、年份和链接；
- 用 AI 组卷，返回试卷元信息（名称、学科、地区、教材版本、年级、学期、结构、难度分布）和逐题细目表（题号、题型、难度、知识点）；
- 在插件页查看账号状态，连接、重新授权或退出登录菁优网账号。

## 安装

**从插件市场：** 在 [dsh-market](https://github.com/dsh-market/dsh-market) 中搜索 `dsh-jyeoo` 安装（社区清单收录后可见）。

**从 GitHub：** 在 DSH 的“插件”页选择 **Add plugin**，填入：

```
github:AR-real-design/dsh-jyeoo
```

或在命令行中执行（把 `<profile>` 换成你的 profile，例如 `desktop`）：

```sh
dsh plugin --profile <profile> add github:AR-real-design/dsh-jyeoo
```

本插件是纯 JavaScript，没有构建步骤和运行时依赖；仓库根目录的 `package.json` 已声明 `dsh.bundle`，`cordis.patch.yml` 位于同一目录。

## 连接账号

1. 安装并启用本插件；
2. 打开“插件 → 菁优网”页面；
3. 点击“连接菁优网”，在系统浏览器中用菁优网账号登录并完成授权；
4. 回到 DSH，账号显示“已连接”后，在新会话中提出需求即可。

连接后，工具按需加载为 `mcp__yoyoai__search_papers`、`mcp__yoyoai__create_paper`、`mcp__yoyoai__get_paper_result`；技能 `yoyoai` 会自动参与搜卷和组卷流程。

## 使用示例

- 找 2026 年新高考一卷数学试卷；
- 找初中数学广州市七年级上学期期中试卷；
- 组一份初中数学深圳市中考试卷；
- 对刚才那份试卷换两道题。

组卷成功后，在同一会话中才能自然接续“修改这份试卷”或“换一道题”；新会话不保留上一份试卷的会话上下文。

## 限制

- 需要有效的菁优网账号；可用功能和额度以菁优网账号为准；
- 只返回试卷元信息、细目表和 jyeoo.com 链接；不展示题干、选项、答案或解析，也不生成 Word/PDF/HTML 等文件；
- 组卷是异步任务，需要轮询结果，可能需要等待一两分钟；条件不全时菁优网会追问或要求补充信息；
- 搜不到试卷时不会换关键词反复重试；组卷或检索中未提到的维度不会被编造；
- 菁优网 MCP 服务的接口或授权方式如有变更，插件可能需要同步更新。

## 隐私与数据

- 使用时会向菁优网发送检索关键词或组卷需求；账号授权在浏览器中由菁优网完成；
- OAuth 授权记录保存在本机 DSH 的凭据库中，插件本身不保存、不输出令牌；
- 可在插件页退出登录以删除本机保存的授权。卸载插件会停用工具与技能，但已保存的授权记录不会因此自动删除，建议先退出登录；
- 插件不会访问、抓取或转载试卷正文、答案和解析。

## 技术说明

- 目标版本：DeepSeek Harness `0.4.0-rc.2`（`engines.dsh` 为 `^0.4.0-rc.2`）；
- MCP 端点：`https://api.jyeoo.com/mcp`，Streamable HTTP；
- 授权：OAuth 2.1（动态客户端注册 + PKCE S256 + refresh token），scope 为 `mcp:tools offline_access`；
- MCP 服务名保留为 `yoyoai`，对话工具名为 `mcp__yoyoai__search_papers`、`mcp__yoyoai__create_paper`、`mcp__yoyoai__get_paper_result`；
- 工具按需加载（`on-demand`），技能以运行时技能 `yoyoai` 注册；
- 插件图标为原创示意图，不使用 WorkBuddy 的图标资源。

## 已验证

在 DSH `0.4.0-rc.2` 和真实菁优网账号上实测通过：

- OAuth 登录成功，插件重载后授权保持；
- `search_papers` 返回匹配的试卷标题、学科、年份和 Markdown 链接；
- `create_paper` 受理组卷任务后，用同一个 `jobId` 轮询 `get_paper_result` 成功得到元信息、25 题细目表和试卷链接；
- 需求过简时，服务端可能返回 `processing → failed` 的追问文本和 `conversationId`；补齐条件后可用同一 `conversationId` 继续并成功组卷。

## 开发

```sh
npm test
```

测试只依赖 Node.js 内置的 `node:test`，不需要安装依赖。发布的技能、本地化账号文案与 `meta.detail` 详情文档都在本仓库内。

相关链接：

- 社区插件市场：[dsh-market](https://github.com/dsh-market/dsh-market)
- 社区插件清单：[awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)

## 许可证

[MIT](LICENSE)
