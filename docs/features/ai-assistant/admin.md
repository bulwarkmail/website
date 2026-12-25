---
title: Set up the AI assistant
description: "Install the AI Assistant plugin, connect it to an AI service and decide what it may do."
edition: full
editionNote: "The assistant is a plugin, and plugins don't run in Bulwark Lite."
---

# Set up the AI assistant

## Settings

Install the plugin in the admin console under Plugins, from the [marketplace](/docs/guides/marketplace) or as `ai-assistant.zip` from the [plugins repository](https://github.com/bulwarkmail/plugins), then fill in its settings on its page. Set up one or both services.

| Setting | Key | What it does |
| --- | --- | --- |
| Default service | `defaultProvider` | Which service users get when both are set up: `openai` (default) or `anthropic` |
| OpenAI-compatible API address | `openaiBaseUrl` | Up to and including `/v1`, such as `https://api.openai.com/v1` or `http://ollama:11434/v1`. Empty: not offered |
| OpenAI-compatible API key | `openaiKey` | The key; stays on the server. Ollama needs none, but the field must not be empty: enter any text |
| OpenAI-compatible model | `openaiModel` | Such as `gpt-4o-mini`, or `qwen2.5:7b` on Ollama (default `gpt-4o-mini`). Users may pick another |
| OpenAI-compatible: API | `openaiApi` | `auto` (default): the Responses API for api.openai.com, Chat Completions for other servers such as Ollama. `chat` always uses Chat Completions. `responses` is for a gateway in front of OpenAI that supports it; OpenAI's newer models only call tools there. Nothing is stored at OpenAI. Users' own keys always use `auto` |
| OpenAI-compatible: extra headers | `openaiHeaders` | Optional JSON object of headers the service needs besides the key, such as `{"x-opencode-session": "{{CHAT_ID}}"}` for OpenCode Go. `{{CHAT_ID}}` becomes the conversation's id. Only sent to this service, never to a user's own key's server. Users' browsers can read it, so no secrets |
| Anthropic API address | `anthropicBaseUrl` | `https://api.anthropic.com/v1`, or a gateway that speaks the Messages API. Empty: not offered |
| Anthropic API key | `anthropicKey` | The key; stays on the server |
| Anthropic model | `anthropicModel` | Such as `claude-haiku-4-5` (the default). Users may pick another |
| Anthropic: extra headers | `anthropicHeaders` | The same for the Anthropic service |
| Instructions for the assistant | `instructions` | Standing instructions for everyone, added to every request: house style, sign-offs, languages, things never to say. Several lines from 1.20; on older versions one line, so separate them with semicolons |
| Actions | `actions` | The most users may choose: `off`, `manual` (ask first) or `auto` (automatic allowed, the default). Each user starts with actions off |
| Let users connect their own API key | `allowUserKeys` | Off by default. A user's key is stored encrypted on the server and replaces yours for them |
| More context | `allowContext` | Attachments and pictures of the open message, the whole conversation, the messages selected in the list, @ mentions, the user's folders and tags, and what the user is looking at. On by default |
| Anthropic: images | `anthropicImages` | Whether the Anthropic model gets images: `auto` (default; yes), `yes` or `no` (file name only) |
| OpenAI-compatible: images | `openaiImages` | The same for the OpenAI-compatible model. `auto`: yes for api.openai.com apart from text-only models (o3-mini, gpt-oss, gpt-3.5), no for other servers such as Ollama, vLLM or LM Studio |
| More actions | `allowMoreActions` | Answer invitations, change and delete events, tag messages, set the out-of-office reply, create filters, act on many messages at once, change contacts, and the out-of-office and filter lookups. All but changing an event and tags always ask the user first. Off hides them and their switches. On by default |
| Most messages per batch | `batchLimit` | How many messages one batch action may change, 1 to 200, default 50. A larger batch is refused before the user is asked |
| Most lookup rounds per answer | `maxToolRounds` | How often the assistant may go back to its lookups for one answer, 1 to 100, default 30. Every round is one more request to the AI service that carries the conversation again, so a higher number finds more and costs more. At the limit the assistant answers from what it has and says that it stopped looking |
| Change settings | `allowSettingsChanges` | Let users allow the assistant to change their app settings (appearance, reading, composing, list, notifications, calendar view). Never account, security, sharing, forwarding or plugin settings, and never one your policy locks. Each change asks first and can be undone. Off by default |
| Files | `allowFiles` | Find and read the user's files, attach them to drafts, save attachments to Files, create text files and folders, replace a text file, move and rename. Never deletes or shares. Off hides the lookups, the actions, @ files and the user's Files settings. On by default. The webmail's own Files switch and the server's Files support decide whether there are files at all |
| Chat tools | `allowChatTools` | Earlier chats, saved prompts, `/` commands, Edit and Answer again, notes and templates. Off switches all of them off, notes and templates included, and the reader keeps one chat that never moves to Earlier chats. On by default |
| Prompts for everyone | `prompts` | Saved prompts every user gets, one per line: `Name: what to ask`. Lines without a name, empty lines and lines starting with `#` are left out; at most 30 |
| Remember notes | `allowMemory` | Let users have the assistant keep short notes about them, which go with every request. Off: no remember action, no notes sent, the settings hide them. On by default |
| Every view | `allowEverywhere` | The assistant in Calendar, Contacts, Files and Settings, and Catch me up. Off hides both and their user settings. On by default |
| Tasks | `allowTasks` | The Add to tasks button on the to-dos the assistant suggests (the user's own click, so it also works while actions are off), looking at the user's tasks, and adding, changing, ticking off and deleting them as actions. Deleting always asks first. Off: the assistant does nothing with tasks. On by default |

When the images setting is automatic and a model refuses an image anyway, the assistant asks once more with the file names only and says so. OpenAI-compatible servers other than api.openai.com get pictures at 1,024 px on the long edge instead of 1,568.

Lookups need a model that supports tool calls; small local models often answer without them. An address on your own network, such as Ollama on the same host, is only reachable when its origin is listed in `PLUGIN_PROXY_PRIVATE_ORIGINS` on the webmail server:

```sh
PLUGIN_PROXY_PRIVATE_ORIGINS=http://ollama:11434
```

## Webmail versions

Version 2.6 needs Bulwark 1.24 or newer. Version 2.5 runs on Bulwark 1.17.0 and newer and shows only what the webmail offers. On 1.19.1 it has the composer and reader panels, quick actions, lookups, actions, chat tools, @ mentions, Catch me up in Mail, and of the more actions changing events, tags and contacts. These need Bulwark 1.20 or newer:

- reading attachments and pictures, whole conversations and the messages selected in the list
- the panel in Calendar, Contacts, Files and Settings, Alt+A there, and Catch me up in that panel
- the check for sent mail waiting for a reply in Catch me up
- answering invitations, deleting events, the out-of-office reply, filters, many messages at once and changing settings
- everything in [Files](/docs/features/ai-assistant#files): finding, reading, attaching and saving files
- several lines in the instructions field

These need Bulwark 1.23 or newer:

- the mail search with totals, paging, counting and the filters by recipient, tag, read state, star and attachment, the search across all folders of a team or shared mailbox, and the message counts in the lookup of a person
- the message list on screen as part of what you are looking at
- Undo after deleting a task, opening a task in the task editor from the mail view, and the link to the message in Bulwark's task editor
- **For everyone** in the [Change key](/docs/features/ai-assistant#changing-the-key-from-an-error) dialog

Version 2.4 asks for no new permissions. The check for an admin session and the link to the plugin's admin page use `admin:config`, which the plugin already has to read your settings: the webmail answers yes or no, never who is signed in.

The panel in the other views needs the `ui:side-panel` permission, answering invitations `calendar:respond`, and changing settings `settings:change`. The plugin asks for these three as optional permissions, so older webmails, which don't know them, still install it. The consent dialog marks `calendar:respond` and `settings:change` as high risk. The templates tools need `templates:read` and `templates:write`, the out-of-office and filters `vacation:read`, `vacation:write`, `filters:read` and `filters:write`, and Files `files:read` and `files:write`.

A plugin that was turned on before an update added a permission doesn't have it yet, and the assistant hides those parts until the user turns the plugin off and on in Settings > Add-ons, or you install it again. For the panel in the other views its settings say so.

Every permission and what the plugin uses it for is listed in the plugin's [README](https://github.com/bulwarkmail/plugins/tree/main/ai-assistant).
