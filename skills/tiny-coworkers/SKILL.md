---
name: tiny-coworkers
description: Set up or launch the Tiny Coworkers local Codex dashboard from its checkout. Choose a localhost name and whether the server keeps running after the terminal closes.
---

# Tiny Coworkers setup

Ask only these two questions together, skipping any the user already answered.

1. What localhost name would you like? The default is `office`, which opens at `http://office.localhost:4182/`.
2. Should Tiny Coworkers keep running in the background after you close the terminal? The default is no.

Wait for the answers. Accept a single label or that label followed by `.localhost`. Trim and lowercase it. The label must be 1–63 ASCII letters, digits or hyphens, starting and ending with a letter or digit. If an answer is invalid, clarify only that choice.

Use the Tiny Coworkers checkout from the install step or current workspace. Verify its package name and setup script. An installed copy of the skill may live outside the checkout. If asked to install from scratch, clone `https://github.com/zlayine/tiny-coworkers.git` into an unused project directory. Keep any existing checkout intact.

Run from the repository root with Node.js 24. Use `npm run setup -- studio yes` for background mode or `npm run setup -- studio no` for foreground mode, replacing `studio` with the validated label. Pass both arguments so the terminal does not ask again. Use a terminal the user can control for foreground mode. If unavailable, provide the foreground command instead of starting a detached server.

Confirm the page loads at the printed address. Use `http://127.0.0.1:4182/` if the browser cannot resolve the alias. Check the page title and indicator without copying task names or reports. If the indicator is Offline, distinguish a running web server from unavailable local Codex data. If port 4182 is occupied, leave the existing listener alone. Do not change DNS, proxies, login items or firewall settings. The name applies to this run.

Share the local URL, checkout path, exact restart command and matching stop instruction. Use `npm stop` in this checkout for background mode or Ctrl+C in the running terminal for foreground mode. Background mode does not start at login.
