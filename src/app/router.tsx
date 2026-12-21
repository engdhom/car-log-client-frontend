import { createBrowserRouter } from 'react-router-dom';
import { HomePage } from '../features/home';
import { AppLayout } from '../shared/layout/AppLayout';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [{ index: true, element: <HomePage /> }],
  },
]);
