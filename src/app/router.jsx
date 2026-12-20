import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ApplicationsPage } from '../features/applications/ApplicationsPage';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { JobDetailsPage } from '../features/jobs/JobDetailsPage';
import { JobsPage } from '../features/jobs/JobsPage';
import { NotFoundPage } from '../features/pages/NotFoundPage';
import { SavedJobsPage } from '../features/saved/SavedJobsPage';
import { LoginRoute, SignupRoute } from './AuthRoute';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/jobs" replace /> },
      { path: 'jobs', element: <JobsPage /> },
      { path: 'jobs/:jobId', element: <JobDetailsPage /> },
      {
        path: 'saved-jobs',
        element: (
          <ProtectedRoute>
            <SavedJobsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'applications',
        element: (
          <ProtectedRoute>
            <ApplicationsPage />
          </ProtectedRoute>
        ),
      },
      { path: 'login', element: <LoginRoute /> },
      { path: 'signup', element: <SignupRoute /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
