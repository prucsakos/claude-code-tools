# Prompt Time

A standalone plugin that gives the model the local date, time and offset from UTC (Coordinated Universal Time) each time the host submits a prompt. It uses Node.js, the JavaScript runtime, with no extra packages.

For example, two messages sent six hours apart in Budapest add these lines to their respective model requests.

```text
Prompt time: 2026-12-16T10:15:00+01:00
Prompt time: 2026-12-16T16:15:00+01:00
```

The visible message stays unchanged. The hook reads the clock on the machine running the plugin when the host fires `UserPromptSubmit`. It discards the prompt input, writes no files and makes no network requests. The time and UTC offset travel with the model request. If the host drops earlier context, the model may lose the earlier timestamp.

## Install from a local checkout

Run the commands for your client from the repository root. Skip the marketplace command if this checkout is already registered as `prucsakos-tools`.

### Claude Code

```sh
claude plugin marketplace add .
claude plugin install prompt-time@prucsakos-tools
```

### Codex

```sh
codex plugin marketplace add .
codex plugin add prompt-time@prucsakos-tools
```

Review and trust the hook in `/hooks` in the terminal or **Settings > Hooks** in the desktop app. Codex skips untrusted hooks. Local command hooks require a local session.

### Antigravity

For a host with Agent Plugins 1.1 support, install the self-contained portable package.

```sh
agy plugin install ./plugins/prompt-time/portable
```

## Coverage

[Claude Code](https://code.claude.com/docs/en/hooks#userpromptsubmit) and [Codex](https://learn.chatgpt.com/docs/hooks#userpromptsubmit) receive the timestamp as additional context. [Antigravity](https://antigravity.google/docs/build-plugins/) uses the portable form of that event. A host may also fire the event for automatically started turns.

[Dictated text](https://code.claude.com/docs/en/voice-dictation) follows the normal submission path when sent as a prompt. [Live voice conversations](https://learn.chatgpt.com/docs/features/voice) may group speech into turns or skip this event. There is no per-utterance guarantee.

## Test

```sh
node --test plugins/prompt-time/time.test.cjs
```
