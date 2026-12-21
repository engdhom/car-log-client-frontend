import { Outlet } from 'react-router-dom';

export function AppLayout() {
  return (
    <div className="app-layout">
      <header className="app-header">CarLog</header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
