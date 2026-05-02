// Clients Page — manage per-client agent profiles

const INDUSTRY_OPTIONS = [
  'Real Estate', 'Clinic / Hospital', 'Restaurant / Food Delivery',
  'Education / Coaching', 'Salon / Beauty', 'Travel / Tourism',
  'E-commerce / Retail', 'IT Services / Software', 'Finance / Insurance',
  'Automobile / Showroom', 'Construction / Interior', 'Pharmacy / Healthcare',
  'Other',
];

const TONE_OPTIONS = [
  'Friendly & Professional', 'Warm & Empathetic', 'Confident & Direct',
  'Enthusiastic & Energetic', 'Calm & Reassuring',
];

const LANG_OPTIONS = [
  'Auto-detect (Multilingual)', 'English (Indian accent)',
  'Hinglish (Hindi + English)', 'Telugu + English',
  'Tamil + English', 'Marathi + English',
];

const EMPTY_FORM = {
  name: '', industry: '', agent_name: '', tone: 'Friendly & Professional',
  language_style: 'Auto-detect (Multilingual)', first_line: '',
  agent_instructions: '', business_hours: '', phone_number: '',
  notes: '',
  google_api_key: '', livekit_url: '', livekit_api_key: '', livekit_api_secret: '',
};

function inp(val, onChange, placeholder = '', textarea = false, rows = 3) {
  const style = {
    width: '100%', padding: '9px 12px',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 8, color: '#e8eaef',
    fontFamily: 'inherit', fontSize: 13, outline: 'none',
    resize: textarea ? 'vertical' : undefined,
    minHeight: textarea ? rows * 22 + 16 : undefined,
  };
  if (textarea) return <textarea value={val} onChange={onChange} placeholder={placeholder} style={style} rows={rows} />;
  return <input value={val} onChange={onChange} placeholder={placeholder} style={style} />;
}

function FieldRow({ label, children, hint }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: '#7b849a', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 5 }}>
        {label}
      </div>
      {children}
      {hint && <div style={{ fontSize: 11, color: '#4a5370', marginTop: 4 }}>{hint}</div>}
    </div>
  );
}

function ClientCard({ client, isActive, onSelect, selected }) {
  const active = isActive;
  const sel = selected;
  return (
    <div onClick={onSelect} style={{
      padding: '14px 16px', borderRadius: 12, cursor: 'pointer', marginBottom: 8,
      border: sel ? '1px solid rgba(29,110,245,0.5)' : '1px solid rgba(255,255,255,0.06)',
      background: sel ? 'rgba(29,110,245,0.1)' : 'rgba(255,255,255,0.02)',
      transition: 'all 0.12s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#e8eaef', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {client.name || 'Unnamed Client'}
        </div>
        {active && (
          <span style={{ fontSize: 10, fontWeight: 700, color: '#34d399', background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)', borderRadius: 99, padding: '2px 8px', flexShrink: 0 }}>
            ACTIVE
          </span>
        )}
      </div>
      <div style={{ fontSize: 11, color: '#4a5370' }}>{client.industry || 'No industry set'}</div>
      {client.agent_name && <div style={{ fontSize: 11, color: '#5b9bff', marginTop: 2 }}>Agent: {client.agent_name}</div>}
      {client.phone_number && <div style={{ fontSize: 11, color: '#6b7591', marginTop: 2 }}>📞 {client.phone_number}</div>}
    </div>
  );
}

function ClientsPage() {
  const [clients, setClients] = React.useState([]);
  const [activeClientId, setActiveClientId] = React.useState(null);
  const [selectedId, setSelectedId] = React.useState(null);
  const [form, setForm] = React.useState(EMPTY_FORM);
  const [isNew, setIsNew] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [applying, setApplying] = React.useState(false);
  const [generating, setGenerating] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const [msgType, setMsgType] = React.useState('success');
  const [showApiKeys, setShowApiKeys] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const flash = (text, type = 'success') => {
    setMsg(text); setMsgType(type);
    setTimeout(() => setMsg(''), 4000);
  };

  const loadClients = async () => {
    try {
      const [cr, cfgr] = await Promise.all([
        fetch('/api/clients').then(r => r.json()),
        fetch('/api/config').then(r => r.json()),
      ]);
      setClients(cr);
      setActiveClientId(cfgr.active_client_id || null);
    } catch (e) { flash('Failed to load clients', 'error'); }
  };

  React.useEffect(() => { loadClients(); }, []);

  const fset = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  const selectClient = (client) => {
    setSelectedId(client.id);
    setForm({ ...EMPTY_FORM, ...client });
    setIsNew(false);
    setConfirmDelete(false);
    setShowApiKeys(!!(client.google_api_key || client.livekit_url));
  };

  const startNew = () => {
    setSelectedId(null);
    setForm(EMPTY_FORM);
    setIsNew(true);
    setConfirmDelete(false);
    setShowApiKeys(false);
  };

  const save = async () => {
    if (!form.name.trim()) { flash('Business name is required', 'error'); return; }
    setSaving(true);
    try {
      const method = isNew || !selectedId ? 'POST' : 'PUT';
      const url = isNew || !selectedId ? '/api/clients' : `/api/clients/${selectedId}`;
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || data.status === 'error') throw new Error(data.message);
      await loadClients();
      if (isNew) {
        setSelectedId(data.id);
        setForm(f => ({ ...f, id: data.id }));
        setIsNew(false);
      }
      flash('Client saved!');
    } catch (e) { flash(e.message || 'Save failed', 'error'); }
    setSaving(false);
  };

  const applyClient = async () => {
    if (!selectedId) return;
    setApplying(true);
    try {
      const res = await fetch(`/api/clients/${selectedId}/apply`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok || data.status === 'error') throw new Error(data.message);
      setActiveClientId(selectedId);
      flash('Client is now active! Agent will use this configuration on next call.');
    } catch (e) { flash(e.message || 'Apply failed', 'error'); }
    setApplying(false);
  };

  const deleteClient = async () => {
    if (!selectedId) return;
    try {
      const res = await fetch(`/api/clients/${selectedId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || data.status === 'error') throw new Error(data.message);
      await loadClients();
      setSelectedId(null); setForm(EMPTY_FORM); setIsNew(false); setConfirmDelete(false);
      flash('Client deleted.');
    } catch (e) { flash(e.message || 'Delete failed', 'error'); }
  };

  const generateScript = async () => {
    if (!form.industry) { flash('Select an industry first', 'error'); return; }
    setGenerating(true);
    try {
      const res = await fetch('/api/generate-script', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          business_name: form.name, business_industry: form.industry,
          requirements: form.notes, agent_name: form.agent_name,
          tone: form.tone, language_style: form.language_style,
          business_hours: form.business_hours,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.status === 'error') throw new Error(data.message);
      setForm(f => ({ ...f, agent_instructions: data.agent_instructions, first_line: data.first_line }));
      flash(data.source === 'template' ? 'Script generated from template — review and save.' : 'AI script generated — review and save.');
    } catch (e) { flash(e.message || 'Generation failed', 'error'); }
    setGenerating(false);
  };

  const hasSelection = selectedId || isNew;
  const selectedClient = clients.find(c => c.id === selectedId);

  return (
    <div style={{ display: 'flex', gap: 24, height: 'calc(100vh - 110px)', minHeight: 0 }}>

      {/* Left — Client List */}
      <div style={{ width: 260, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <button onClick={startNew} style={{
          padding: '10px 16px', background: 'linear-gradient(135deg,#1d6ef5,#7c3aed)',
          border: 'none', borderRadius: 10, color: '#fff', fontFamily: 'inherit',
          fontSize: 13, fontWeight: 600, cursor: 'pointer', textAlign: 'left',
        }}>
          + Add New Client
        </button>
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {clients.length === 0 && !isNew && (
            <div style={{ textAlign: 'center', color: '#4a5370', fontSize: 13, padding: '40px 16px' }}>
              No clients yet.<br />Click "Add New Client" to get started.
            </div>
          )}
          {clients.map(c => (
            <ClientCard
              key={c.id} client={c}
              isActive={c.id === activeClientId}
              selected={c.id === selectedId}
              onSelect={() => selectClient(c)}
            />
          ))}
        </div>
      </div>

      {/* Right — Edit Panel */}
      {!hasSelection ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4a5370', fontSize: 14 }}>
          Select a client or add a new one to configure their agent.
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto', paddingRight: 4 }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#e8eaef' }}>
                {isNew ? 'New Client' : (form.name || 'Client Profile')}
              </div>
              {!isNew && selectedClient?.id === activeClientId && (
                <div style={{ fontSize: 12, color: '#34d399', marginTop: 2 }}>● Currently Active Agent</div>
              )}
            </div>
            {msg && (
              <div style={{ fontSize: 12, fontWeight: 600, color: msgType === 'success' ? '#34d399' : '#f87171', padding: '6px 12px', background: msgType === 'success' ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)', borderRadius: 8 }}>
                {msg}
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Left column */}
            <div>
              <FieldRow label="Business Name *">
                {inp(form.name, fset('name'), 'e.g. Apollo Clinic')}
              </FieldRow>
              <FieldRow label="Industry">
                <select value={form.industry} onChange={fset('industry')} style={{ width: '100%', padding: '9px 12px', background: '#1a1e28', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e8eaef', fontFamily: 'inherit', fontSize: 13, outline: 'none' }}>
                  <option value="">Select industry…</option>
                  {INDUSTRY_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </FieldRow>
              <FieldRow label="Agent Name">
                {inp(form.agent_name, fset('agent_name'), 'e.g. Priya')}
              </FieldRow>
              <FieldRow label="Tone">
                <select value={form.tone} onChange={fset('tone')} style={{ width: '100%', padding: '9px 12px', background: '#1a1e28', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e8eaef', fontFamily: 'inherit', fontSize: 13, outline: 'none' }}>
                  {TONE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </FieldRow>
              <FieldRow label="Language Style">
                <select value={form.language_style} onChange={fset('language_style')} style={{ width: '100%', padding: '9px 12px', background: '#1a1e28', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e8eaef', fontFamily: 'inherit', fontSize: 13, outline: 'none' }}>
                  {LANG_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                </select>
              </FieldRow>
              <FieldRow label="Business Hours">
                {inp(form.business_hours, fset('business_hours'), 'e.g. Mon-Sat 9AM-6PM')}
              </FieldRow>
              <FieldRow label="Phone Number" hint="The phone number you'll connect to this agent (add later)">
                {inp(form.phone_number, fset('phone_number'), 'e.g. +91 98765 43210')}
              </FieldRow>
              <FieldRow label="Notes / Requirements" hint="What should the agent specifically do for this client?">
                {inp(form.notes, fset('notes'), 'e.g. Book appointments, answer FAQ about services…', true, 3)}
              </FieldRow>
            </div>

            {/* Right column */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#7b849a', letterSpacing: '0.05em', textTransform: 'uppercase', flex: 1 }}>First Line (Opening)</div>
                <button onClick={generateScript} disabled={generating} style={{
                  padding: '5px 12px', background: generating ? 'rgba(255,255,255,0.06)' : 'linear-gradient(135deg,#1d6ef5,#7c3aed)',
                  border: 'none', borderRadius: 7, color: generating ? '#6b7591' : '#fff',
                  fontFamily: 'inherit', fontSize: 11, fontWeight: 600, cursor: generating ? 'not-allowed' : 'pointer',
                }}>
                  {generating ? 'Generating…' : '✨ Generate Script'}
                </button>
              </div>
              {inp(form.first_line, fset('first_line'), 'Hello! This is Priya from Apollo Clinic…', false)}
              <div style={{ marginBottom: 5, marginTop: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: '#7b849a', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 5 }}>Agent Instructions</div>
              </div>
              {inp(form.agent_instructions, fset('agent_instructions'), 'Describe what the agent should do, how to speak, key scripts…', true, 14)}

              {/* API Keys Section */}
              <div style={{ marginTop: 16 }}>
                <button onClick={() => setShowApiKeys(v => !v)} style={{
                  background: 'none', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 8, color: '#7b849a', fontFamily: 'inherit',
                  fontSize: 12, fontWeight: 600, padding: '7px 12px', cursor: 'pointer', width: '100%', textAlign: 'left',
                }}>
                  {showApiKeys ? '▾' : '▸'} Client API Keys (optional override)
                </button>
                {showApiKeys && (
                  <div style={{ marginTop: 10, padding: 14, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10 }}>
                    <div style={{ fontSize: 11, color: '#4a5370', marginBottom: 12 }}>
                      Leave blank to use your default keys. Set these if this client has their own Google/LiveKit account.
                    </div>
                    <FieldRow label="Google API Key">
                      {inp(form.google_api_key, fset('google_api_key'), 'AIza…')}
                    </FieldRow>
                    <FieldRow label="LiveKit URL">
                      {inp(form.livekit_url, fset('livekit_url'), 'wss://…')}
                    </FieldRow>
                    <FieldRow label="LiveKit API Key">
                      {inp(form.livekit_api_key, fset('livekit_api_key'), 'API…')}
                    </FieldRow>
                    <FieldRow label="LiveKit API Secret">
                      {inp(form.livekit_api_secret, fset('livekit_api_secret'), 'Secret…')}
                    </FieldRow>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 10, marginTop: 24, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <button onClick={save} disabled={saving} style={{
              padding: '10px 22px', background: 'linear-gradient(135deg,#1d6ef5,#7c3aed)',
              border: 'none', borderRadius: 10, color: '#fff', fontFamily: 'inherit',
              fontSize: 13, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1,
            }}>
              {saving ? 'Saving…' : 'Save Client'}
            </button>
            {!isNew && selectedId && (
              <button onClick={applyClient} disabled={applying || selectedId === activeClientId} style={{
                padding: '10px 22px',
                background: selectedId === activeClientId ? 'rgba(52,211,153,0.1)' : 'rgba(52,211,153,0.15)',
                border: `1px solid ${selectedId === activeClientId ? 'rgba(52,211,153,0.3)' : 'rgba(52,211,153,0.4)'}`,
                borderRadius: 10, color: selectedId === activeClientId ? '#34d399' : '#34d399',
                fontFamily: 'inherit', fontSize: 13, fontWeight: 600,
                cursor: applying || selectedId === activeClientId ? 'not-allowed' : 'pointer',
                opacity: applying ? 0.7 : 1,
              }}>
                {applying ? 'Activating…' : selectedId === activeClientId ? '✓ Active Agent' : 'Set as Active Agent'}
              </button>
            )}
            <div style={{ flex: 1 }} />
            {!isNew && selectedId && !confirmDelete && (
              <button onClick={() => setConfirmDelete(true)} style={{
                padding: '10px 18px', background: 'transparent',
                border: '1px solid rgba(248,113,113,0.3)', borderRadius: 10,
                color: '#f87171', fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer',
              }}>Delete</button>
            )}
            {confirmDelete && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#f87171' }}>Sure?</span>
                <button onClick={deleteClient} style={{ padding: '8px 14px', background: '#f87171', border: 'none', borderRadius: 8, color: '#fff', fontFamily: 'inherit', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Yes, Delete</button>
                <button onClick={() => setConfirmDelete(false)} style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 8, color: '#9aa5bd', fontFamily: 'inherit', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { ClientsPage });
