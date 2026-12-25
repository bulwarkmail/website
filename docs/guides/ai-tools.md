---
title: Bulwark docs in AI tools
description: "Connect Claude, ChatGPT, Cursor or VS Code to the Bulwark docs through the MCP server at bulwarkmail.org/mcp, or use the docs as markdown."
order: 14
---

# Bulwark docs in AI tools

These docs have an MCP server, so an AI tool can look things up in them while it helps you:

```text
https://bulwarkmail.org/mcp
```

It is public and read-only. There is nothing to sign in to and no key. It answers from the pages you see here and knows nothing about your own Bulwark or your mail. For an assistant that works with your mail, see the [AI assistant](/docs/features/ai-assistant) plugin.

The steps below were checked against each tool's own instructions on 25 December 2026.

## Claude

In the app and on claude.ai, custom connectors are on every plan. The Free plan allows one.

1. Open [Connectors](https://claude.ai/customize/connectors).
2. Select **Add**, then **Add custom connector**.
3. Enter `https://bulwarkmail.org/mcp` and finish the dialog. The server needs no sign-in.

On a Team or Enterprise plan, an owner adds it for the organisation first, under **Organization settings > Connectors**. ([Claude's instructions](https://claude.com/docs/connectors/custom/add-unlisted))

In Claude Code, for all your projects:

```bash
claude mcp add --transport http --scope user bulwark-docs https://bulwarkmail.org/mcp
```

`claude mcp list` then shows `bulwark-docs` as connected. ([Claude Code's instructions](https://code.claude.com/docs/en/mcp))

## ChatGPT

On the web. In a workspace, an admin may have to allow it.

1. Open [Plugins](https://chatgpt.com/plugins), select the plus button, then **Add custom MCP server**.
2. Enter a name and the server URL `https://bulwarkmail.org/mcp`.
3. Set the authentication to **No authentication**.
4. Read the risk warning, confirm it, and select **Create as a plugin**.
5. Install the plugin. In a chat, type `@` and pick it.

([OpenAI's instructions](https://developers.openai.com/api/docs/guides/custom-mcp-server))

## Cursor

Put this into `~/.cursor/mcp.json` for all projects, or into `.cursor/mcp.json` in one project:

```json
{
  "mcpServers": {
    "bulwark-docs": {
      "url": "https://bulwarkmail.org/mcp"
    }
  }
}
```

Cursor's documentation has moved to the Grok Build docs, which describe the same file. ([Instructions](https://docs.grok.com/build/agents-window/mcp))

## VS Code

Run **MCP: Add Server** from the Command Palette, choose **HTTP (HTTP or Server-Sent Events)**, enter `https://bulwarkmail.org/mcp` and a name such as `bulwark-docs`, then choose where to save it.

To share it with everyone who works on a project, add `.mcp.json` to the workspace root instead:

```json
{
  "mcpServers": {
    "bulwark-docs": {
      "type": "http",
      "url": "https://bulwarkmail.org/mcp"
    }
  }
}
```

([VS Code's instructions](https://code.visualstudio.com/docs/agent-customization/mcp-servers))

## Other tools

Any client that speaks MCP over streamable HTTP can use the address. It offers four tools:

| Tool | What it does |
| --- | --- |
| `search_docs` | Finds pages and headings for a few words |
| `read_page` | Returns a page as markdown, long pages in parts |
| `list_pages` | Gives the main facts and pages, or every page of one section |
| `get_version` | Names the current release, the Stalwart version it needs and what the machine needs |

To see that it answers:

```bash
curl -s https://bulwarkmail.org/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_version","arguments":{}}}'
```

A request may hold up to 32 KB and one tool call. One address may send 180 requests a minute. After that the server answers `429`, and `Retry-After` says when to go on.

The server doesn't keep what is asked. The web server's access log holds the same as for any page: address, time, path and the tool's name, but not the question.

## Without MCP

Every docs page is also markdown: add `.md` to its address, or use **Copy page** at the top of the page.

- [llms.txt](https://bulwarkmail.org/llms.txt) has the most important facts and a list of the main pages.
- [llms-full.txt](https://bulwarkmail.org/llms-full.txt) has every page in one file. It is large, so most tools do better with single pages.
