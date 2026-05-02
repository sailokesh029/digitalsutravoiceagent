// ─── Agent Settings Page ─────────────────────────────────────────────────────

const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';
const GEMINI_LANGUAGE_OPTIONS = [
  { value: '', label: 'Auto-detect (Multilingual)' },
  { value: 'en-IN', label: 'English (India)' },
  { value: 'hi-IN', label: 'Hindi' },
  { value: 'mr-IN', label: 'Marathi' },
  { value: 'ta-IN', label: 'Tamil' },
  { value: 'te-IN', label: 'Telugu' },
];

const GEMINI_VOICE_OPTIONS = [
  { value: 'Puck',         label: 'Puck — Upbeat' },
  { value: 'Achird',       label: 'Achird — Friendly' },
  { value: 'Sadachbia',    label: 'Sadachbia — Lively' },
  { value: 'Charon',       label: 'Charon — Informative' },
  { value: 'Sulafat',      label: 'Sulafat — Warm' },
  { value: 'Vindemiatrix', label: 'Vindemiatrix — Gentle' },
  { value: 'Zephyr',       label: 'Zephyr — Bright' },
  { value: 'Fenrir',       label: 'Fenrir — Excitable' },
  { value: 'Aoede',        label: 'Aoede — Breezy' },
  { value: 'Kore',         label: 'Kore — Firm' },
  { value: 'Orus',         label: 'Orus — Firm' },
];

const CFG_DEFAULTS = {
  business_name: '',
  business_industry: '',
  business_hours: '',
  first_line: "Namaste! This is Aryan from Digital Sutra AI. We help businesses automate with AI. May I ask what kind of business you run?",
  agent_instructions: "",
  voice_mode: 'gemini_live',
  gemini_live_model: GEMINI_DEFAULT_MODEL,
  gemini_live_voice: 'Puck',
  gemini_live_temperature: 0.8,
  gemini_live_language: '',
  livekit_url: '',
  livekit_api_key: '',
  livekit_api_secret: '',
  google_api_key: '',
  sip_trunk_id: '',
  twilio_account_sid: '',
  twilio_auth_token: '',
  twilio_inbound_number: '',
};

// ── Business Profile Tab ──────────────────────────────────────────────────────
function BusinessProfileTab({ cfg, set }) {
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ background: 'rgba(29,110,245,0.07)', border: '1px solid rgba(29,110,245,0.2)', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#8ba8d8', lineHeight: 1.7 }}>
        <strong style={{ color: '#5b9bff' }}>Client Setup</strong> — Fill in the client's business details here. The agent will use this context to answer questions naturally and sound like a real employee of the business.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <C.Input label="Business Name" value={cfg.business_name || ''} onChange={set('business_name')}
          placeholder="e.g. Mehta Real Estate" hint="The agent will introduce itself as calling from this business." />
        <C.Input label="Industry / Type" value={cfg.business_industry || ''} onChange={set('business_industry')}
          placeholder="e.g. Real Estate, Clinic, Education" />
      </div>
      <C.Input label="Business Hours" value={cfg.business_hours || ''} onChange={set('business_hours')}
        placeholder="e.g. Mon–Sat, 10 AM to 7 PM IST"
        hint="If a caller asks when you are open, the agent will mention these hours." />
      <C.Input label="Opening Greeting" value={cfg.first_line || ''} onChange={set('first_line')} rows={3}
        hint="The exact first sentence spoken when a call connects." />
      <C.Input label="Agent Instructions / System Prompt" value={cfg.agent_instructions || ''} onChange={set('agent_instructions')} rows={12} mono
        hint="Full personality, goals, FAQs, and business knowledge for this client. The more detail here, the better the agent performs." />
    </div>
  );
}

// ── Voice & Model Tab ─────────────────────────────────────────────────────────
function ModelsTab({ cfg, set }) {
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ background: 'rgba(52,211,153,0.07)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#6fcba8', lineHeight: 1.6 }}>
        Using <strong style={{ color: '#34d399' }}>Gemini 2.5 Flash Native Audio</strong> — Google's fastest and cheapest live voice model. One API call handles speech recognition, AI response, and voice synthesis simultaneously.
      </div>
      <C.SectionTitle>Gemini 2.5 Flash Live</C.SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <C.Input label="Model ID" value={cfg.gemini_live_model || ''} onChange={set('gemini_live_model')}
          placeholder={GEMINI_DEFAULT_MODEL} mono
          hint="Leave as-is unless Google releases a newer native audio model." />
        <C.Select label="Voice" value={cfg.gemini_live_voice || 'Puck'} onChange={set('gemini_live_voice')}
          options={GEMINI_VOICE_OPTIONS}
          hint="Choose the voice character for this client." />
        <C.Select label="Language" value={cfg.gemini_live_language ?? ''} onChange={set('gemini_live_language')}
          options={GEMINI_LANGUAGE_OPTIONS}
          hint="Set to Auto-detect for multilingual Indian callers." />
        <C.Input label="Temperature" type="number" value={cfg.gemini_live_temperature ?? 0.8}
          onChange={v => set('gemini_live_temperature')(parseFloat(v))}
          hint="0.5 = focused, 1.0 = creative. 0.8 is recommended." />
      </div>
    </div>
  );
}

// ── Phone Setup Tab ───────────────────────────────────────────────────────────
function PhoneSetupTab({ cfg, set }) {
  const [show, setShow] = React.useState({});
  const toggleShow = k => setShow(p => ({ ...p, [k]: !p[k] }));

  const SecretInput = ({ label, k, hint, placeholder }) => (
    <div style={{ display: 'grid', gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: '#7b849a', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</label>
      <div style={{ display: 'flex', gap: 6 }}>
        <input type={show[k] ? 'text' : 'password'} value={cfg[k] || ''} onChange={e => set(k)(e.target.value)}
          placeholder={placeholder || ''}
          style={{ flex: 1, background: '#1a1e28', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e8eaef', fontSize: 13, padding: '9px 12px', fontFamily: 'monospace', outline: 'none' }} />
        <button onClick={() => toggleShow(k)} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#7b849a', cursor: 'pointer', padding: '0 12px', fontSize: 12 }}>
          {show[k] ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && <span style={{ fontSize: 11, color: '#5a6375' }}>{hint}</span>}
    </div>
  );

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ background: 'rgba(251,191,36,0.07)', border: '1px solid rgba(251,191,36,0.2)', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#c4a44a', lineHeight: 1.7 }}>
        <strong style={{ color: '#fbbf24' }}>Real Phone Call Setup</strong> — To receive calls on an actual phone number, you need a LiveKit SIP trunk connected to a phone provider (Twilio recommended). The browser demo works without this.
      </div>

      <C.SectionTitle>Step 1 — LiveKit SIP Trunk</C.SectionTitle>
      <div style={{ fontSize: 13, color: '#7b849a', lineHeight: 1.7, background: '#13161e', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '14px 18px' }}>
        <ol style={{ paddingLeft: 18, display: 'grid', gap: 6 }}>
          <li>Go to your <a href="https://cloud.livekit.io" target="_blank" style={{ color: '#5b9bff' }}>LiveKit Cloud dashboard</a> → SIP → Trunks</li>
          <li>Create an <strong style={{ color: '#e8eaef' }}>Inbound Trunk</strong> and note the Trunk ID</li>
          <li>Paste the Trunk ID below</li>
        </ol>
      </div>
      <C.Input label="LiveKit SIP Trunk ID" value={cfg.sip_trunk_id || ''} onChange={set('sip_trunk_id')}
        placeholder="ST_xxxxxxxxxxxxxxxxxx" mono
        hint="Found in LiveKit Cloud → SIP → Inbound Trunks. Leave blank if using browser demo only." />

      <C.SectionTitle>Step 2 — Twilio Phone Number</C.SectionTitle>
      <div style={{ fontSize: 13, color: '#7b849a', lineHeight: 1.7, background: '#13161e', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '14px 18px' }}>
        <ol style={{ paddingLeft: 18, display: 'grid', gap: 6 }}>
          <li>Create a <a href="https://www.twilio.com/console" target="_blank" style={{ color: '#5b9bff' }}>Twilio account</a> and buy an Indian phone number (~₹150/mo)</li>
          <li>Point the number's Voice webhook to your LiveKit SIP trunk URI</li>
          <li>Paste your Twilio credentials below</li>
        </ol>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <C.Input label="Inbound Phone Number" value={cfg.twilio_inbound_number || ''} onChange={set('twilio_inbound_number')}
          placeholder="+91XXXXXXXXXX" mono hint="The phone number clients will call." />
        <SecretInput label="Twilio Account SID" k="twilio_account_sid" placeholder="ACxxxxxxxxxxxxxxxx" />
        <SecretInput label="Twilio Auth Token" k="twilio_auth_token" />
      </div>

      <div style={{ background: 'rgba(29,110,245,0.06)', border: '1px solid rgba(29,110,245,0.15)', borderRadius: 10, padding: '12px 16px', fontSize: 12, color: '#6b7591', lineHeight: 1.7 }}>
        <strong style={{ color: '#5b9bff' }}>Cost estimate:</strong> Twilio Indian number ~₹150/mo · LiveKit SIP ~$0.002/min · Gemini Live ~free during preview period. A 5-minute call costs roughly ₹1–2.
      </div>
    </div>
  );
}

// ── API Credentials Tab ───────────────────────────────────────────────────────
function CredentialsTab({ cfg, set }) {
  const [show, setShow] = React.useState({});
  const toggleShow = k => setShow(p => ({ ...p, [k]: !p[k] }));
  const SecretInput = ({ label, k, hint }) => (
    <div style={{ display: 'grid', gap: 5 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: '#7b849a', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</label>
      <div style={{ display: 'flex', gap: 6 }}>
        <input type={show[k] ? 'text' : 'password'} value={cfg[k] || ''} onChange={e => set(k)(e.target.value)}
          style={{ flex: 1, background: '#1a1e28', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#e8eaef', fontSize: 13, padding: '9px 12px', fontFamily: 'monospace', outline: 'none' }} />
        <button onClick={() => toggleShow(k)} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: '#7b849a', cursor: 'pointer', padding: '0 12px', fontSize: 12 }}>
          {show[k] ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint && <span style={{ fontSize: 11, color: '#5a6375' }}>{hint}</span>}
    </div>
  );
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <C.SectionTitle>LiveKit</C.SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <C.Input label="LiveKit URL" value={cfg.livekit_url || ''} onChange={set('livekit_url')} mono placeholder="wss://your-project.livekit.cloud" />
        <SecretInput label="API Key" k="livekit_api_key" />
        <SecretInput label="API Secret" k="livekit_api_secret" />
      </div>
      <C.SectionTitle>Google Gemini</C.SectionTitle>
      <SecretInput label="Google API Key" k="google_api_key" hint="Required for Gemini Live. Get one free at aistudio.google.com." />
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
function AgentSettingsPage() {
  const [tab, setTab] = React.useState('Business Profile');
  const [cfg, setCfg] = React.useState({ ...CFG_DEFAULTS });
  const [loading, setLoading] = React.useState(true);
  const [saveState, setSaveState] = React.useState('idle');
  const tabs = ['Business Profile', 'Voice & Model', 'Phone Setup', 'API Keys'];
  const set = k => v => setCfg(p => ({ ...p, [k]: v }));

  React.useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(data => { setCfg(p => ({ ...p, ...data })); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaveState('saving');
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg),
      });
      if (!res.ok) throw new Error('Save failed');
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 2500);
    } catch {
      setSaveState('error');
      setTimeout(() => setSaveState('idle'), 3000);
    }
  };

  const saveLabel = { idle: 'Save Changes', saving: 'Saving…', saved: '✓ Saved', error: '✗ Error' }[saveState];
  const saveVariant = saveState === 'saved' ? 'success' : saveState === 'error' ? 'danger' : 'primary';

  return (
    <div>
      <C.PageHeader title="Agent Settings"
        sub="Configure your voice agent's personality, voice, and integrations"
        action={<C.Btn variant={saveVariant} onClick={handleSave} disabled={saveState === 'saving'}>{saveLabel}</C.Btn>} />
      <div style={{ marginBottom: 24 }}>
        <C.Tabs tabs={tabs} active={tab} onChange={setTab} />
      </div>
      {loading ? <C.Spinner /> : (
        <C.Card style={{ padding: 24 }}>
          {tab === 'Business Profile' && <BusinessProfileTab cfg={cfg} set={set} />}
          {tab === 'Voice & Model'    && <ModelsTab          cfg={cfg} set={set} />}
          {tab === 'Phone Setup'      && <PhoneSetupTab      cfg={cfg} set={set} />}
          {tab === 'API Keys'         && <CredentialsTab     cfg={cfg} set={set} />}
        </C.Card>
      )}
    </div>
  );
}

Object.assign(window, { AgentSettingsPage });
