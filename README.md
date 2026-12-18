# DevBoard — Frontend Client

React, TypeScript, Vite, and Tailwind CSS web application for **DevBoard — Developer Productivity & Project Workspace**.

## Features

- **Dark-First SaaS Interface**: Responsive sidebar navigation, global search bar, and KPI dashboard inspired by modern developer tools.
- **Dashboard**: Total projects, completed/pending tasks, synced GitHub repos, project progress cards, Recharts `7D`/`30D`/`90D` development progress chart, recent activity feed, and upcoming deadlines.
- **Projects & Kanban Board**: Create, filter, and search projects; drag-and-drop tasks across **To Do**, **In Progress**, **Review**, and **Done** columns using `@dnd-kit/core`; inspect task details and post comments.
- **My Tasks**: Cross-project task queue with status filtering and quick completion toggles.
- **Workspaces**: Create personal/team workspaces and invite members by email.
- **GitHub Repositories**: Import public GitHub repositories by URL or username search, inspect open issues, pull requests, and recent commits, refresh repository metadata, and convert GitHub issues into DevBoard tasks.
- **Analytics & Settings**: Task throughput bar chart and user profile settings.

## Tech Stack

- **Framework**: React 19 + TypeScript + Vite
- **Styling & Icons**: Tailwind CSS v4, Lucide React
- **Routing & State**: React Router v7, TanStack Query, React Context
- **UI Utilities**: `@dnd-kit/core`, Recharts, Axios, Sonner

## Folder Structure

```text
client/
├── public/              # Static assets
├── src/
│   ├── context/         # AuthContext (JWT session state)
│   ├── layouts/         # AppLayout (sidebar, topbar, responsive drawer)
│   ├── lib/             # Axios instance with auth & 401 interceptors
│   ├── pages/           # Dashboard, Projects, ProjectDetails (Kanban), MyTasks, Workspaces, GitHub, Analytics, Settings, Login, Register
│   ├── types/           # TypeScript domain interfaces
│   ├── App.tsx          # Routes & QueryClientProvider
│   ├── index.css        # Tailwind CSS & dark theme base styles
│   └── main.tsx         # Application entry point
├── .env.example
└── package.json
```

## Setup & Running Locally

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Ensure `.env` points to the running backend API:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

4. **Build for production**
   ```bash
   npm run build
   ```
