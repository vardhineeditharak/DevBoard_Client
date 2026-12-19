import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { Analytics } from '@vercel/analytics/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AppLayout } from './layouts/AppLayout';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const OnboardingPage = lazy(() =>
  import('./pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const ProjectDetailsPage = lazy(() =>
  import('./pages/ProjectDetailsPage').then((m) => ({ default: m.ProjectDetailsPage }))
);
const MyTasksPage = lazy(() =>
  import('./pages/MyTasksPage').then((m) => ({ default: m.MyTasksPage }))
);
const WorkspacesPage = lazy(() =>
  import('./pages/WorkspacesPage').then((m) => ({ default: m.WorkspacesPage }))
);
const GitHubPage = lazy(() => import('./pages/GitHubPage').then((m) => ({ default: m.GitHubPage })));
const AnalyticsPage = lazy(() =>
  import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function RouteFallback() {
  return (
    <div className="min-h-[45vh] flex items-center justify-center text-[var(--ink-muted)] text-[13px]">
      Loading view…
    </div>
  );
}

function ThemedToaster() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      toastOptions={{
        style: {
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--ink-primary)',
          fontSize: '13px',
          boxShadow: 'var(--shadow-pop)',
        },
      }}
    />
  );
}

function ProtectedRoute({
  children,
  allowIncompleteOnboarding = false,
}: {
  children: React.ReactNode;
  allowIncompleteOnboarding?: boolean;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--ink-muted)] text-[13px]">
        Loading DevBoard…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!allowIncompleteOnboarding && user.onboardingCompleted === false) {
    return <Navigate to="/onboarding" replace />;
  }
  return <>{children}</>;
}

function OnboardingGate() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--ink-muted)] text-[13px]">
        Loading DevBoard…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.onboardingCompleted !== false) return <Navigate to="/" replace />;
  return <OnboardingPage />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <WorkspaceProvider>
            <BrowserRouter>
              <Suspense
                fallback={
                  <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--ink-muted)] text-[13px]">
                    Loading DevBoard…
                  </div>
                }
              >
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    path="/onboarding"
                    element={
                      <ProtectedRoute allowIncompleteOnboarding>
                        <OnboardingGate />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/"
                    element={
                      <ProtectedRoute>
                        <AppLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route
                      index
                      element={
                        <Suspense fallback={<RouteFallback />}>
                          <DashboardPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="tasks"
                      element={
                        <Suspense fallback={<RouteFallback />}>
                          <MyTasksPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="projects"
                      element={
                        <Suspense fallback={<RouteFallback />}>
                          <ProjectsPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="projects/:id"
                      element={
                        <Suspense fallback={<RouteFallback />}>
                          <ProjectDetailsPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="workspaces"
                      element={
                        <Suspense fallback={<RouteFallback />}>
                          <WorkspacesPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="github"
                      element={
                        <Suspense fallback={<RouteFallback />}>
                          <GitHubPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="analytics"
                      element={
                        <Suspense fallback={<RouteFallback />}>
                          <AnalyticsPage />
                        </Suspense>
                      }
                    />
                    <Route
                      path="settings"
                      element={
                        <Suspense fallback={<RouteFallback />}>
                          <SettingsPage />
                        </Suspense>
                      }
                    />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </WorkspaceProvider>
          <ThemedToaster />
          <Analytics />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
