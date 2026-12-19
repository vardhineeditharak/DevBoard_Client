<div align="center">
  <img src="./public/favicon.svg" alt="DevBoard Logo" width="84" height="84" />
  <h1>DevBoard — Frontend Client</h1>
  <p><strong>Developer Productivity &amp; Project Workspace</strong></p>
  <p>
    A full-stack MERN workspace unifying role-based team collaboration, drag-and-drop Kanban boards, task analytics, Better Auth social login, and read-only GitHub repository sync.
  </p>

  <p>
    <a href="https://dev-board-rho.vercel.app">
      <img src="https://img.shields.io/badge/Live_Demo-Vercel-111318?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://github.com/vardhineeditharak/DevBoard_Client">
      <img src="https://img.shields.io/badge/Client_Repo-GitHub-181717?style=for-the-badge&logo=github&logoColor=white" alt="Client Repo" />
    </a>
    <a href="https://github.com/vardhineeditharak/DevBoard_Server">
      <img src="https://img.shields.io/badge/Server_Repo-GitHub-36B5AD?style=for-the-badge&logo=github&logoColor=white" alt="Server Repo" />
    </a>
  </p>
</div>

---

## Tech Stack

<p>
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite_8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/React_Router_v7-CA4245?style=for-the-badge&logo=reactrouter&logoColor=white" alt="React Router" />
  <img src="https://img.shields.io/badge/TanStack_Query-FF4154?style=for-the-badge&logo=reactquery&logoColor=white" alt="TanStack Query" />
  <img src="https://img.shields.io/badge/Axios-5A29E4?style=for-the-badge&logo=axios&logoColor=white" alt="Axios" />
  <img src="https://img.shields.io/badge/Recharts-22B5BF?style=for-the-badge&logo=chartdotjs&logoColor=white" alt="Recharts" />
  <img src="https://img.shields.io/badge/Better_Auth-111318?style=for-the-badge&logo=auth0&logoColor=white" alt="Better Auth" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>

Additional UI libraries: `@dnd-kit/core`, `@dnd-kit/sortable`, `lucide-react`, `sonner`, `@blobatar/react`, `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-mono`, `@vercel/analytics`.

> **Looking for the backend API?** See [DevBoard_Server](https://github.com/vardhineeditharak/DevBoard_Server) (Node.js, Express 5, MongoDB / Mongoose 9, Better Auth + `@better-auth/infra`).

---

## Problem & Solution

Developers constantly jump between GitHub (issues/PRs/commits), Jira/Trello (Kanban tasks), and separate tools for progress tracking. **DevBoard** consolidates these workflows into one fast, workspace-scoped web application with real-time GitHub read-only context and one-click issue-to-task conversion.

---

## Features & Functionality

- **Authentication & Onboarding**
  - Email/password login and registration backed by `HttpOnly` cookie sessions.
  - **Continue with Google / GitHub** OAuth via Better Auth (`SocialAuthButtons`), with exact error code surfacing on `/login`.
  - Guided 3-step `/onboarding` wizard for new users.
- **Workspaces & Role-Based Access Control**
  - Create, edit, and delete isolated personal or team workspaces with 2-step confirmation modals.
  - Invite members with per-workspace roles and remove members with 2-step confirmation.
- **Projects, Kanban Board & Tasks**
  - Workspace-scoped project CRUD with search, status filtering, and completion progress.
  - Drag-and-drop Kanban board (**To Do**, **In Progress**, **Review**, **Done**) powered by `@dnd-kit/core` with optimistic updates.
  - Slide-over task drawer, labels, subtasks, due dates, assignee names beside tasks, and threaded comments.
- **My Tasks & Notifications**
  - Cross-project personal task queue with quick status toggles.
  - In-app Notification Center bell with unread badge and mark-read actions.
- **GitHub Repository Integration (Read-Only)**
  - Import public GitHub repositories by URL or username search.
  - Inspect metadata (stars, forks, language, last synced), open issues, pull requests, and recent commits.
  - Convert any GitHub issue into a DevBoard task while preserving its canonical URL and issue number.
- **Dashboard & Analytics**
  - Open-ledger KPI cards, project progress overview, activity feed, upcoming deadlines, and Recharts `7D` / `30D` / `90D` velocity and throughput charts.
- **Design System**
  - Light default **Architectural Drafting Paper** & dark **Carbon Drafting Board** theme toggle.
  - Self-hosted IBM Plex Sans & IBM Plex Mono fonts, custom DevBoard logo/favicon, Blobatar avatars, and interactive `<DotGrid />` background on `/login`.

---

## Application Architecture

```mermaid
flowchart LR
  User["Browser (User)"] --> Client["React 19 + Vite (Vercel)"]
  Client -->|"REST / Cookies (HTTPS)"| Server["Express 5 API (Render)"]
  Client -->|"OAuth / Auth"| Auth["Better Auth (/api/auth)"]
  Auth --> Server
  Server --> DB[("MongoDB Atlas")]
  Server -->|"Read-only REST Proxy"| GH["GitHub REST API"]
```

### Folder Structure

```text
client/
├── public/              # favicon.svg & static assets
├── src/
│   ├── components/      # DevBoardLogo, SocialAuthButtons, NotificationBell, DotGrid, UI
│   ├── context/         # AuthContext & ThemeContext
│   ├── layouts/         # AppLayout (sidebar, topbar, responsive drawer)
│   ├── lib/             # Axios API client, Better Auth client, URL/error helpers
│   ├── pages/           # Dashboard, Projects, ProjectDetails (Kanban), MyTasks, Workspaces, GitHub, Analytics, Settings, Onboarding, Login, Register
│   ├── types/           # TypeScript domain interfaces
│   ├── App.tsx          # Route-split app shell & providers
│   ├── index.css        # Design tokens & theme styles
│   └── main.tsx         # Entry point
├── vercel.json          # SPA rewrite & security headers
├── .env.example
└── package.json
```

---

## Setup & Running Locally

1. **Clone & install dependencies**
   ```bash
   git clone https://github.com/vardhineeditharak/DevBoard_Client.git
   cd DevBoard_Client
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
   > In production builds, `VITE_API_URL` is required and must use `https://` (no trailing slash).

3. **Start the backend API**
   Follow the setup instructions in [DevBoard_Server](https://github.com/vardhineeditharak/DevBoard_Server) so the API is running on `http://localhost:5000`.

4. **Start the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173`.

5. **Type-check, lint & build for production**
   ```bash
   npm run build
   npm run lint
   ```

---

## Screenshots / Demo

- **Live Demo**: https://dev-board-rho.vercel.app

| Dashboard | Kanban Board |
| :---: | :---: |
| ![DevBoard Dashboard](./public/screenshots/dashboard.png) | ![DevBoard Kanban Board](./public/screenshots/kanban.png) |

| GitHub Integration | Login |
| :---: | :---: |
| ![DevBoard GitHub Integration](./public/screenshots/github.png) | ![DevBoard Login](./public/screenshots/login.png) |

---

## Deployment (Vercel)

- Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api` (no trailing slash) and redeploy.
- `vercel.json` handles SPA routing (excluding `assets/`, `_vercel/`, `favicon.svg`, `icons.svg`) and sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`.

## Known Limitations

- GitHub synchronization is **read-only** (DevBoard does not create or close issues/PRs on GitHub).
- Cross-site `SameSite=None` session cookies between `vercel.app` and `onrender.com` can be blocked by strict browser privacy settings (e.g., Chrome Incognito with third-party cookies blocked).

## Future Scope

- **GitHub Issue Management (Write-Back)**: Create, close/reopen, edit, and comment on GitHub issues directly from DevBoard using per-user GitHub OAuth (`public_repo` / `repo`) scopes, including optional two-way sync when moving linked Kanban tasks to **Done**.
- **Real-Time Collaboration**: Live board and notification updates via Socket.IO.
- **Sprint Management**: Sprints, velocity tracking, and burndown charts.
