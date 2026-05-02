// App shell

// ── Auth setup (token-based, works through Replit proxy) ──────────────────────
(function setupAuth() {
  // Accept token from URL param (fresh login) or localStorage (returning visit)
  const params = new URLSearchParams(window.location.search);
  const urlToken = params.get('t');
  if (urlToken) {
    localStorage.setItem('ds_token', urlToken);
    // Remove token from URL bar without triggering a reload
    history.replaceState(null, '', '/');
  }
  const token = urlToken || localStorage.getItem('ds_token');
  if (!token) { window.location.replace('/login'); return; }
  // Intercept all /api/ fetch calls to send the auth token as a header
  const _origFetch = window.fetch.bind(window);
  window.fetch = function(url, opts) {
    opts = opts || {};
    if (typeof url === 'string' && url.startsWith('/api/')) {
      opts = { ...opts, headers: { ...(opts.headers || {}), 'Authorization': 'Bearer ' + token } };
    }
    return _origFetch(url, opts).then(function(res) {
      if (res.status === 401) {
        localStorage.removeItem('ds_token');
        window.location.replace('/login');
      }
      return res;
    });
  };
})();

const ACCENT = '#1d6ef5';
const ACCENT_DIM = 'rgba(29,110,245,0.14)';
const ACCENT_TEXT = '#5b9bff';

const NAV = [
  { id: 'dashboard',   icon: '▦',   label: 'Dashboard' },
  { id: 'clients',     icon: '◉',   label: 'Clients' },
  { id: 'calendar',    icon: '◫',   label: 'Calendar' },
  { id: 'agent',       icon: '◈',   label: 'Agent Settings' },
  { id: 'logs',        icon: '≡',   label: 'Call Logs' },
  { id: 'automations', icon: '⟳',   label: 'Automations' },
  { id: 'language',    icon: '◎',   label: 'Language Preset' },
  { id: 'demo',        icon: '▷',   label: 'Demo Link' },
];

function DSLogo({ size = 32 }) {
  return (
    <img
      src="/dashboard-js/logo.png"
      alt="Digital Sutra AI"
      style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0 }}
    />
  );
}

function Sidebar({ page, setPage, badgeCounts }) {
  return (
    <div style={{
      width: 230, flexShrink: 0,
      background: '#080c14',
      borderRight: '1px solid rgba(29,110,245,0.12)',
      display: 'flex', flexDirection: 'column',
      height: '100vh', position: 'sticky', top: 0,
    }}>
      <div style={{ padding: '16px 14px 14px', borderBottom: '1px solid rgba(29,110,245,0.1)' }}>
        <img
          src="/dashboard-js/logo.png"
          alt="Digital Sutra AI"
          style={{ width: '100%', maxHeight: 48, objectFit: 'contain', objectPosition: 'left center' }}
        />
        <div style={{ fontSize: 10, fontWeight: 600, color: ACCENT_TEXT, letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 6, paddingLeft: 2 }}>
          Voice Agent Dashboard
        </div>
      </div>

      <nav style={{ flex: 1, overflowY: 'auto', padding: '12px 10px' }}>
        {NAV.map(item => {
          const active = page === item.id;
          const badge = badgeCounts[item.id];
          return (
            <button key={item.id} onClick={() => setPage(item.id)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '9px 12px', borderRadius: 9, border: 'none', cursor: 'pointer',
                fontFamily: 'inherit', fontSize: 13, fontWeight: active ? 600 : 400,
                background: active ? ACCENT_DIM : 'transparent',
                color: active ? ACCENT_TEXT : '#6b7591',
                transition: 'all 0.12s', marginBottom: 2,
                textAlign: 'left',
                borderLeft: active ? `2px solid ${ACCENT}` : '2px solid transparent',
              }}>
              <span style={{ fontSize: 14, opacity: active ? 1 : 0.7, flexShrink: 0, width: 18, textAlign: 'center' }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {badge > 0 && (
                <span style={{
                  background: active ? ACCENT : 'rgba(255,255,255,0.1)',
                  color: '#fff', borderRadius: 999, fontSize: 10,
                  fontWeight: 700, padding: '1px 6px', flexShrink: 0,
                }}>{badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div style={{ padding: '14px 16px', borderTop: '1px solid rgba(29,110,245,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: '50%',
            background: 'linear-gradient(135deg, #1d6ef5, #5b9bff)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontWeight: 800, color: '#fff', flexShrink: 0,
          }}>DS</div>
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#e8eaef', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Digital Sutra AI</div>
            <div style={{ fontSize: 10, color: '#4a5370' }}>Admin</div>
          </div>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#34d399', flexShrink: 0 }} />
        </div>
        <button
          onClick={async () => {
            localStorage.removeItem('ds_token');
            await fetch('/api/logout', { method: 'POST' }).catch(() => {});
            window.location.href = '/login';
          }}
          style={{
            marginTop: 10, width: '100%', padding: '7px 12px',
            background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)',
            borderRadius: 8, color: '#f87171', fontFamily: 'inherit',
            fontSize: 12, fontWeight: 600, cursor: 'pointer', textAlign: 'center',
          }}>
          Sign Out
        </button>
      </div>
    </div>
  );
}

function TopBar({ page }) {
  const item = NAV.find(n => n.id === page);
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return (
    <div style={{
      height: 54, background: '#080c14',
      borderBottom: '1px solid rgba(29,110,245,0.1)',
      display: 'flex', alignItems: 'center', padding: '0 28px',
      justifyContent: 'space-between', flexShrink: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 11, color: '#4a5370', fontWeight: 500 }}>Digital Sutra AI</span>
        <span style={{ color: '#2a3347', fontSize: 14 }}>›</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#9aa5bd' }}>{item?.label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'rgba(29,110,245,0.1)', border: '1px solid rgba(29,110,245,0.25)',
          borderRadius: 999, padding: '4px 12px',
        }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#34d399', boxShadow: '0 0 6px #34d399' }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: ACCENT_TEXT }}>Gemini 2.5 Flash Live</span>
        </div>
        <span style={{ fontSize: 12, color: '#4a5370' }}>{dateStr}</span>
      </div>
    </div>
  );
}

function App() {
  const PAGE_KEY = 'spxai_page';
  const [page, setPage] = React.useState(() => {
    try { return localStorage.getItem(PAGE_KEY) || 'dashboard'; } catch { return 'dashboard'; }
  });
  const [badgeCounts, setBadgeCounts] = React.useState({ whatsapp: 0, automations: 0 });
  const [visitedPages, setVisitedPages] = React.useState(() => new Set([page]));

  React.useEffect(() => {
    try { localStorage.setItem(PAGE_KEY, page); } catch {}
  }, [page]);

  React.useEffect(() => {
    setVisitedPages(prev => {
      if (prev.has(page)) return prev;
      const next = new Set(prev);
      next.add(page);
      return next;
    });
  }, [page]);

  const pages = {
    dashboard:   DashboardPage,
    clients:     ClientsPage,
    calendar:    CalendarPage,
    agent:       AgentSettingsPage,
    logs:        CallLogsPage,
    automations: AutomationsPage,
    language:    LanguagePage,
    demo:        DemoPage,
  };

  const renderedPages = Array.from(visitedPages).map(pageId => {
    const PageComponent = pages[pageId] || DashboardPage;
    const isActive = pageId === page;
    return (
      <div key={pageId} style={{ display: isActive ? 'block' : 'none', minHeight: '100%' }} aria-hidden={!isActive}>
        <PageComponent />
      </div>
    );
  });

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0b0f1a', fontFamily: "'Inter', sans-serif" }}>
      <Sidebar page={page} setPage={setPage} badgeCounts={badgeCounts} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <TopBar page={page} />
        <main style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
          {renderedPages}
        </main>
      </div>
    </div>
  );
}

Object.assign(window, { App });
