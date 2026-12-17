<p align="center">
  <img src="src/public/office.svg" width="72" height="72" alt="">
</p>

<h1 align="center">Tiny Coworkers</h1>

<p align="center"><strong>Your AI agents finally have an office.</strong></p>
<p align="center">
  Watch local Codex agents take a desk, follow their work, and read their reports as they finish.<br>
  Twelve desks. Six cats. No API key.
</p>

<p align="center">
  <a href="https://tinycoworkers.pages.dev/">Website</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#around-the-office">Around the office</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#contributing">Contributing</a> ·
  <a href="LICENSE">MIT license</a>
</p>

![A day in Tiny Coworkers. Codex agents arrive, work at pixel art desks and leave reports while cats roam and the night lights come on.](docs/demo.gif)

<p align="center"><em>A day in the office, sped up. All tasks and reports in the demo are fictional.</em></p>

## Quick start

You need Git, npm, **Node.js 22 (22.15 or later) or Node.js 24+** and a local Codex installation that records [compatible session data](#compatibility). The app uses Node's built-in SQLite support and has no package dependencies.

```sh
git clone https://github.com/zlayine/tiny-coworkers.git
cd tiny-coworkers
npm run setup
```

Setup asks two questions, one at a time. You can also ask Codex to follow the [Tiny Coworkers setup skill](skills/tiny-coworkers/SKILL.md) in this checkout.

1. **Which local address would you like?** Press Enter for `office.localhost`, type `studio` for `studio.localhost`, or enter a custom name.
2. **Run in the foreground or background?** Press Enter for `foreground` and stop with Ctrl+C. Choose `background` to keep collecting reports after closing the terminal. Run `npm stop` in this folder to stop it.

Open the printed URL and start a task in Codex. A coworker should take a seat within a few seconds. If port 4182 is busy, setup picks a free loopback port and leaves the other service running. If your browser can't resolve the name, use `127.0.0.1` with the same printed port. Each checkout can run one instance at a time.

The choices apply to this run. To reuse them without prompts, run `npm run setup -- studio background` with your name and mode. The older `yes` (background) and `no` (foreground) arguments still work. Background mode doesn't restart at login. Plain `npm start` runs in the foreground and prints the selected port.

## Around the office

| Where to look | What you'll find |
| --- | --- |
| **Desks** | Each active turn gets a coworker. Cards show the latest action. Select a coworker to see up to 20 recognized actions from the current turn, newest first, with local times when available. The desk clears when the coworker leaves. Details also include the project, branch and parent thread when available. |
| **List** | See everyone at once, including agents waiting for one of the twelve desks. |
| **Finished** | Each card shows how long ago the turn ended at the top left. Hover for the exact time. Select a standing coworker for a short result and the filtered activity history for that completed or failed turn. Close the panel to keep them unread, or mark them as read across local tabs. |
| **Update** | When the current `main` or `master` branch is strictly behind its counterpart on `origin`, select **Update** to copy a prompt for your agent. Paste it into your agent to perform the update. The server fetches that branch at startup and every 15 minutes without changing your working files or sending Codex activity. |
| **Live** | Check sync status, coverage and local sunlight. |
| **Settings** | Adjust the lighting, choose a default night light or change display preferences. After sunset, select a floating light to change it for one coworker. |
| **Cats** | Click a cat or focus it and press Enter or Space to send it for a walk. The office respects reduced motion settings. |

The light outside follows your time zone. Tiny Coworkers estimates the sun's position using the local zone table and [NOAA's solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). It falls back to your UTC offset without requesting location access.

## Settings

Open the gear to adjust preferences for this browser and address.

- **Privacy mode** hides task and project names, nicknames, tickets, branches, activity and result text on screen. The local service still sends data to the browser. Check each open tab before screen sharing.
- **Default view** switches to Office or List and remembers it for future visits. The header buttons switch views temporarily.
- **Finished sidebar** opens automatically for new visible results. Turn it off to open Finished manually.
- **Agent animations** controls entrances and departures. The system reduced motion preference takes priority.
- **Project filters** lists active and unread projects. The count, desks, list and Finished results follow the selection. New projects appear by default. The browser saves names you exclude, except temporary numbered projects. Projects sharing a display name share a filter.
- **Reset to defaults** restores all projects, Office view, automatic lighting, Amber halo, automatic sidebar opening and agent animations. It asks before switching off privacy mode. Unread results stay unread.

## Privacy

**Keep the dashboard local.** It binds to `127.0.0.1` and has no login. Other processes on your computer can read it. Avoid exposing it through a public proxy or tunnel.

- The server opens Codex databases read-only. The timeline selects short English sentences from agent progress updates with a restricted technical vocabulary. It shows up to 20 entries from the latest 60 supported items in the current turn. Without suitable updates it shows recognized actions based on bounded command prefixes and file metadata. Entries show a short title and how long ago the activity happened. Hover over the elapsed time to see the full local date and time. New arrivals walk in and sit down. “Started working” appears until the first recognized activity. Raw commands, tool arguments and session IDs stay out of the browser response.
- For reports, a local filter examines up to 6,000 characters of a final answer. It keeps selected technical statements, test counts and review details. No external model or analytics service receives your data.
- Unread previews, filtered activity histories and display metadata live in `work/office-updates.json`, which Git ignores. Marking reports as read removes them from the queue and leaves Codex history untouched.
- Filters can miss sensitive text. Check project names, titles, branches and reports before sharing a screenshot or screen recording.

## Compatibility

Tested on macOS with Node.js 22.15 and 24. Tiny Coworkers reads `~/.codex/thread_history_1.sqlite` and `~/.codex/state_5.sqlite`. These are internal Codex files and their schemas can change. Cloud-only sessions and agents running on other machines are outside this view.

| Status | What to check |
| --- | --- |
| **Waiting** | Start your first task in local Codex. The dashboard keeps checking for new activity automatically. |
| **Offline** | Confirm Codex has recorded local activity and both databases exist and are readable. A different schema can also cause this state. |
| **Partial** | Select the indicator to see how many turns are stale or missing metadata. Turns with no updates for ten minutes drop off the floor. |
| **Live, empty office** | Start a longer task. A short turn can finish between polls. Reports from before the server started are skipped. |

A report summarizes what the agent said. Check the original thread before relying on a result.

## Contributing

Run `npm test` with a supported Node.js version. The tests use synthetic data and temporary databases. Please use fictional tasks in issues, screenshots and pull requests, too.

### Project structure

| Folder | Contents |
| --- | --- |
| [src/](src/) | Local server, setup, activity tracking, seating and finished reports |
| [src/public/](src/public/) | Dashboard interface, office artwork and animations |
| [tests/](tests/) | Automated tests for the dashboard, installer and landing page |
| [docs/](docs/) | Public landing page and demo |
| [skills/](skills/) | Codex installation instructions and skill metadata |
| [valet/](valet/) | Optional local proxy for `office.localhost` |

Independent community project. Released under the [MIT License](LICENSE).
