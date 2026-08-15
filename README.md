# Resume Editor

A local-first resume editor: fill in the form on the left, see a live **A4 preview** on the right, then export a PDF. Edits stay in this browser’s `localStorage` and are never uploaded.

Screenshots and the demo use placeholder data (not real personal information).

## Demo

Edit on the left, preview on the right. The demo also shows the **AI assistant** (right-click to optimize, review suggestions, then export PDF). PDF export is **free**, runs entirely in the browser, and does not upload your file.

![Demo](docs/screenshots/demo.gif)

Full video: [demo.mp4](docs/screenshots/demo.mp4)

## UI

The top bar can switch between local resume files. **Reset current version** restores that file’s initial content. **Export PDF** downloads the paginated preview.

![Overview: form on the left, A4 preview on the right](docs/screenshots/overview.png)

Modules stay open. Changes sync to the preview immediately—no save button. You can add or remove work, education, and project entries. Skills and experience support simple rich text.

![Profile editor](docs/screenshots/editor.png)

The right pane is a paginated paper preview. It scales with the pane width and matches the exported PDF layout.

![A4 preview](docs/screenshots/preview.png)

## Features

- **Modular editor**: profile, skills, work, education, projects, plus optional orgs, research, summary, and portfolio
- **Live A4 preview**: left-side edits appear on the right and paginate to paper height
- **Free PDF export**: one click, no account; filename uses your name and target role
- **Local persistence**: refresh keeps the last edit in `localStorage`
- **Clickable links**: websites, social profiles, and portfolio URLs stay clickable in the preview and the PDF
- **AI assistant** (optional): rewrite, translate, or proofread selected fields, then apply suggestions one by one

## AI assistant

The yellow floating button opens a chat panel. You can also select text in the left editor; a popover offers **Optimize**, **Translate**, and **Proofread**.

![AI context menu after right-clicking selected text](docs/screenshots/ai-context.png)

![AI chat panel with diff suggestions](docs/screenshots/ai-chat.png)

![Editor with AI assistant panel open](docs/screenshots/ai-agent.png)

How it works:

1. Select a field (or a snippet inside a field). The selection is attached to the next message.
2. Describe the change, or use a preset (translate to English, check spelling/grammar).
3. The assistant returns plain advice or a list of field-level suggestions with a short reason.
4. Review the diff on each card, then **apply** or **discard**. Nothing is written until you confirm.

The editor never sends your resume to a remote host by itself. Requests go to `/api/resume/*` on the same origin. In `pnpm dev`, Vite proxies that path to a **local** service at `127.0.0.1:3080`.

| Endpoint | Role |
| --- | --- |
| `POST /api/resume/ping` | Detect whether the local agent is up |
| `POST /api/resume/optimize` | Chat + rewrite, with optional field context |

If the local service is not running, the panel tells you it is unavailable. For UI-only work, mock the agent:

```bash
VITE_AI_MOCK=1 pnpm dev
```

Mock mode returns fake suggestions and does not call the backend.

## Default data (not committed)

Placeholder data lives in `src/data/exampleResume.ts`. Put your own resume in `src/data/localResume*.ts` (for example `localResume.ts` or `localResumePm.ts`). That pattern is gitignored.

```bash
cp src/data/exampleResume.ts src/data/localResume.ts
```

Each `localResume*.ts` file becomes a top-bar switch. Rules:

- Export `DEFAULT_RESUME`
- Optionally export `LABEL` (button text). If omitted, the target role is used, then the file name.

```ts
export const LABEL = "Product Manager";
export const DEFAULT_RESUME = { /* ... */ };
```

With no local files, the version buttons are hidden and the editor uses `exampleResume.ts`. **Reset current version** only restores the active local file. Each version is stored separately in the browser.

## Run

Requires [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev
```

Open the URL printed in the terminal (default `http://localhost:5173/`).

```bash
pnpm build
pnpm preview
```

Use these to check the production build.

## Tech stack

Vite + React + TypeScript. The editor uses **Tailwind CSS v4 + daisyUI 5** (default `lofi` theme). The A4 sheet uses fixed CSS so the PDF does not follow the UI theme. PDF is generated from the preview DOM with html2canvas + jsPDF. The optional agent talks to a local HTTP API through the Vite `/api` proxy.
