import './AppShell.css'

export function AppShell({ children }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="app-brand" href="/" aria-label="Fleet management home">
          VMG Fleet
        </a>
        <nav aria-label="Primary navigation">
          <a href="#dashboard">Dashboard</a>
          <a href="#vehicles">Vehicles</a>
          <a href="#drivers">Drivers</a>
          <a href="#maintenance">Maintenance</a>
        </nav>
      </header>
      <main className="app-content">{children}</main>
    </div>
  )
}
