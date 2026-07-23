import { Link, Outlet } from 'react-router-dom';

export function AppShell() {
  return (
    <div style={{ display: 'flex', height: '100vh' }}>
      <aside style={{ width: 240, borderRight: '1px solid #e2e8f0', padding: 16 }}>
        <nav>
          <Link to="/" style={{ display: 'block', marginBottom: 8 }}>
            Dashboard
          </Link>
          <Link to="/planning" style={{ display: 'block', marginBottom: 8 }}>
            Planning
          </Link>
          <Link to="/siku" style={{ display: 'block', marginBottom: 8 }}>
            SIKU
          </Link>
        </nav>
      </aside>
      <main style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        <Outlet />
      </main>
    </div>
  );
}
