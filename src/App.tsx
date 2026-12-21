import { RouterProvider } from 'react-router-dom';
import { ToastProvider } from '@carlog/ui-package';
import { router } from './app/router';

export function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  );
}
