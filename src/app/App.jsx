import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { DemoProvider } from '../features/demo/DemoProvider';
import { SavedJobsProvider } from '../features/saved/SavedJobsProvider';
import { router } from './router';

export function App() {
  return (
    <AuthProvider>
      <DemoProvider>
        <SavedJobsProvider>
          <RouterProvider router={router} />
        </SavedJobsProvider>
      </DemoProvider>
    </AuthProvider>
  );
}
