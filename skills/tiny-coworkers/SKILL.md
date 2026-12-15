---
name: tiny-coworkers
description: Install Tiny Coworkers in Codex, start the local pixel office, or verify an existing dashboard. Use when the user asks to set up or launch Tiny Coworkers.
---

# Tiny Coworkers

Keep Codex data on this computer. Never upload sessions, database files, task names or reports. The dashboard listens on loopback and reads local Codex activity.

## Install in Codex

1. Check `git --version`, `node --version` and `npm --version`. Use the Node.js version range in the checkout’s `package.json` under `engines.node`. Prefer an existing compatible runtime. If a prerequisite is missing or incompatible, offer to install it and wait for permission before changing the system.
2. Reuse a verified Tiny Coworkers checkout if available. Otherwise, from a persistent projects directory, run `git clone https://github.com/zlayine/tiny-coworkers.git` into an unused folder. Keep existing work intact. Verify the origin, the `tiny-coworkers` package name and the setup script. Review `src/setup.mjs`, `src/server.mjs` and the skill before running them. No dependency installation is needed.
3. For a first install, copy the entire `skills/tiny-coworkers` folder from the checkout, including `agents/openai.yaml`, into the user's Codex skills directory. Use `$CODEX_HOME/skills` if configured, otherwise `~/.agents/skills`. Create the parent if needed. Check both that location and `~/.codex/skills` for an existing `tiny-coworkers` skill first. Never overwrite a skill or install a duplicate.
4. Confirm that the installed folder contains `SKILL.md`. Check for `$tiny-coworkers` in Codex's skill list when available. If discovery needs a restart, tell the user and continue setup from this file now.

## Start the office

If Tiny Coworkers is already running, skip to verification with its existing URL. If another service owns port 4182, leave it running. Setup automatically selects a free loopback port. Never stop a process, change DNS, edit a hosts file or add a login item as part of installation.

Ask one question per message. Skip any choice the user has already supplied. Wait for a valid answer before asking the next question.

1. **Which local address would you like?** Offer `office.localhost` (default), `studio.localhost`, or a custom name. Accept a single label with an optional `.localhost` suffix. Trim it, lowercase it and remove the suffix. Require 1–63 ASCII letters, digits or internal hyphens. If invalid, ask again for the name alone.
2. **Run in the foreground or background?** Explain that foreground runs in the current terminal. Recommend background for collecting reports after the terminal closes. Wait for the user's choice and require explicit consent for background mode.

From the checkout root, substitute the validated label for `office` and pass both choices to avoid a second prompt.

- **Background** · Run `npm run setup -- office background`. Stop with `npm stop` in the same checkout. It won't restart at login.
- **Foreground** · Run `npm run setup -- office foreground` in a terminal the user controls. Stop with Ctrl+C. If no such terminal is available, give the user that command.

## Verify and hand off

Open the printed URL. If the name fails, try `127.0.0.1` with the same port. Verify the Tiny Coworkers title and sync indicator without copying any activity. If the indicator says Waiting, suggest starting the first task in local Codex. The dashboard will update automatically. If it says Offline, the page is reachable but activity is unavailable. Check the compatibility section in the checkout’s README.

Report the verified URL, sync status, checkout and skill locations, and the exact stop and restart commands. Keep future starts in the same checkout so unread reports stay available.
