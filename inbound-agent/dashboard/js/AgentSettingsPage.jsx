// ─── Agent Settings Page ─────────────────────────────────────────────────────

const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';

const GEMINI_LANGUAGE_OPTIONS = [
  { value: '',      label: 'Auto-detect (Multilingual)' },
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

const INDUSTRY_CHIPS = [
  { label: '🏠 Real Estate',   value: 'Real Estate' },
  { label: '🏥 Clinic',        value: 'Clinic / Hospital' },
  { label: '🍽️ Restaurant',   value: 'Restaurant / Food Delivery' },
  { label: '📚 Education',     value: 'Education / Coaching' },
  { label: '💇 Salon / Spa',   value: 'Salon / Beauty' },
  { label: '✈️ Travel',        value: 'Travel / Tourism' },
  { label: '🛒 E-commerce',    value: 'E-commerce / Retail' },
  { label: '💻 IT Services',   value: 'IT Services / Software' },
  { label: '💰 Finance',       value: 'Finance / Insurance' },
  { label: '🚗 Automobile',    value: 'Automobile / Showroom' },
  { label: '🏗️ Construction', value: 'Construction / Interior' },
  { label: '⚕️ Pharma',        value: 'Pharmacy / Healthcare' },
];

const TONE_OPTIONS = [
  { value: 'Friendly & Professional', label: 'Friendly & Professional' },
  { value: 'Warm & Empathetic',       label: 'Warm & Empathetic' },
  { value: 'Confident & Direct',      label: 'Confident & Direct' },
  { value: 'Formal & Respectful',     label: 'Formal & Respectful' },
  { value: 'Energetic & Enthusiastic',label: 'Energetic & Enthusiastic' },
];

const LANGUAGE_STYLE_OPTIONS = [
  { value: 'Auto-detect (Multilingual)', label: 'Auto-detect — mirrors caller\'s language' },
  { value: 'Hinglish (Hindi + English)', label: 'Hinglish — Hindi + English mix' },
  { value: 'English (Indian accent)',    label: 'English (Indian)' },
  { value: 'Telugu + English',           label: 'Telugu + English' },
  { value: 'Tamil + English',            label: 'Tamil + English' },
  { value: 'Marathi + English',          label: 'Marathi + English' },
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

// ── Shared styles ─────────────────────────────────────────────────────────────
const chipStyle = (active) => ({
  display: 'inline-flex', alignItems: 'center', gap: 4,
  padding: '5px 11px', borderRadius: 20, fontSize: 12, cursor: 'pointer',
  border: active ? '1.5px solid #5b9bff' : '1px solid rgba(255,255,255,0.1)',
  background: active ? 'rgba(29,110,245,0.18)' : 'rgba(255,255,255,0.04)',
  color: active ? '#7dbdff' : '#7b849a',
  transition: 'all 0.15s',
  userSelect: 'none',
});

// ── AI Script Generator ───────────────────────────────────────────────────────
function ScriptGenerator({ cfg, set, onApply }) {
  const [form, setForm] = React.useState({
    business_name:     cfg.business_name     || '',
    business_industry: cfg.business_industry || '',
    agent_name:        'Aryan',
    requirements:      '',
    tone:              'Friendly & Professional',
    language_style:    'Auto-detect (Multilingual)',
    business_hours:    cfg.business_hours    || '',
  });
  const [genState, setGenState] = React.useState('idle'); // idle | loading | done | error
  const [errorMsg, setErrorMsg] = React.useState('');
  const fset = k => v => setForm(p => ({ ...p, [k]: v }));

  // Keep business_name / hours in sync if parent changes
  React.useEffect(() => {
    setForm(p => ({
      ...p,
      business_name:  cfg.business_name  || p.business_name,
      business_hours: cfg.business_hours || p.business_hours,
    }));
  }, [cfg.business_name, cfg.business_hours]);

  const generate = async () => {
    if (!form.business_industry) {
      setErrorMsg('Please pick an industry type first.');
      setGenState('error');
      return;
    }
    setGenState('loading');
    setErrorMsg('');
    try {
      const res = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || data.status === 'error') throw new Error(data.message || 'Generation failed');
      onApply({ agent_instructions: data.agent_instructions, first_line: data.first_line, _source: data.source });
      setGenState(data.source === 'template' ? 'done_template' : 'done');
    } catch (e) {
      setErrorMsg(e.message);
      setGenState('error');
    }
  };

  const canGenerate = form.business_industry.trim().length > 0;

  return (
    <div style={{ background: 'linear-gradient(135deg, rgba(29,110,245,0.08) 0%, rgba(139,77,255,0.06) 100%)', border: '1px solid rgba(91,155,255,0.25)', borderRadius: 16, padding: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg,#1d6ef5,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>✨</div>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#e8eaef' }}>AI Script Generator</div>
          <div style={{ fontSize: 12, color: '#6b7591', marginTop: 1 }}>Describe your business — Gemini writes a production-ready agent script in seconds</div>
        </div>
      </div>

      {/* Step 1 — Industry chips */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#7b849a', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 10 }}>
          Step 1 — Select Business Type <span style={{ color: '#f87171' }}>*</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {INDUSTRY_CHIPS.map(({ label, value }) => (
            <span key={value} style={chipStyle(form.business_industry === value)}
              onClick={() => fset('business_industry')(value)}>
              {label}
            </span>
          ))}
          <input
            placeholder="Other type…"
            value={INDUSTRY_CHIPS.some(c => c.value === form.business_industry) ? '' : form.business_industry}
            onChange={e => fset('business_industry')(e.target.value)}
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, color: '#e8eaef', fontSize: 12, padding: '5px 12px', outline: 'none', width: 120 }}
          />
        </div>
      </div>

      {/* Step 2 — Grid fields */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#7b849a', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 10 }}>Step 2 — Business Details</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
          <C.Input label="Business Name" value={form.business_name} onChange={fset('business_name')}
            placeholder="e.g. Mehta Real Estate" />
          <C.Input label="Agent Name" value={form.agent_name} onChange={fset('agent_name')}
            placeholder="e.g. Aryan, Priya, Vikram" hint="First name the agent uses on calls." />
          <C.Select label="Tone" value={form.tone} onChange={fset('tone')} options={TONE_OPTIONS} />
          <C.Select label="Language Style" value={form.language_style} onChange={fset('language_style')} options={LANGUAGE_STYLE_OPTIONS} />
        </div>
        <C.Input label="Business Hours" value={form.business_hours} onChange={fset('business_hours')}
          placeholder="e.g. Mon–Sat, 10 AM – 7 PM IST" />
      </div>

      {/* Step 3 — Requirements */}
      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#7b849a', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 8 }}>Step 3 — What Should the Agent Do?</div>
        <textarea
          value={form.requirements}
          onChange={e => fset('requirements')(e.target.value)}
          placeholder="Describe what the agent should do on calls. Examples:&#10;• Greet callers, collect name and phone number, book site visits&#10;• Answer questions about pricing, availability and EMI options&#10;• If the caller wants a callback from a senior, note their requirement&#10;• Handle angry callers politely and escalate to the manager"
          style={{ width: '100%', minHeight: 96, background: '#1a1e28', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#e8eaef', fontSize: 13, padding: '10px 14px', resize: 'vertical', outline: 'none', lineHeight: 1.6, boxSizing: 'border-box' }}
        />
      </div>

      {/* Generate button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          onClick={generate}
          disabled={genState === 'loading' || !canGenerate}
          style={{
            background: canGenerate ? 'linear-gradient(135deg,#1d6ef5,#7c3aed)' : 'rgba(255,255,255,0.06)',
            border: 'none', borderRadius: 10, color: canGenerate ? '#fff' : '#5a6375',
            fontSize: 14, fontWeight: 600, padding: '11px 24px', cursor: canGenerate ? 'pointer' : 'not-allowed',
            display: 'flex', alignItems: 'center', gap: 8, transition: 'opacity 0.15s',
            opacity: genState === 'loading' ? 0.7 : 1,
          }}>
          {genState === 'loading'
            ? <><span style={{ display:'inline-block', width:14, height:14, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin 0.7s linear infinite' }} /> Generating…</>
            : '✨ Generate Script with AI'}
        </button>
        {genState === 'done' && (
          <span style={{ color: '#34d399', fontSize: 13, fontWeight: 600 }}>
            ✓ AI script generated! Review and save below.
          </span>
        )}
        {genState === 'done_template' && (
          <span style={{ color: '#fbbf24', fontSize: 13, fontWeight: 600 }}>
            ✓ Script ready (from template — AI quota resets daily). Review and save below.
          </span>
        )}
        {genState === 'error' && (
          <span style={{ color: '#f87171', fontSize: 13 }}>✗ {errorMsg}</span>
        )}
      </div>
    </div>
  );
}

// ── Business Profile Tab ──────────────────────────────────────────────────────
function BusinessProfileTab({ cfg, set }) {
  const [showScript, setShowScript] = React.useState(!!cfg.agent_instructions);
  const scriptRef = React.useRef(null);

  const handleApply = ({ agent_instructions, first_line }) => {
    set('agent_instructions')(agent_instructions);
    if (first_line) set('first_line')(first_line);
    setShowScript(true);
    setTimeout(() => scriptRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  };

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <ScriptGenerator cfg={cfg} set={set} onApply={handleApply} />

      {/* Divider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
        <span style={{ fontSize: 11, color: '#4a5265', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          Script Output — Edit & Save
        </span>
        <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.07)' }} />
      </div>

      {/* Script output fields */}
      <div ref={scriptRef} style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <C.Input label="Business Name" value={cfg.business_name || ''} onChange={set('business_name')}
            placeholder="e.g. Mehta Real Estate" hint="The agent will identify itself as calling from this business." />
          <C.Input label="Industry / Type" value={cfg.business_industry || ''} onChange={set('business_industry')}
            placeholder="e.g. Real Estate, Clinic, Education" />
        </div>
        <C.Input label="Business Hours" value={cfg.business_hours || ''} onChange={set('business_hours')}
          placeholder="e.g. Mon–Sat, 10 AM to 7 PM IST"
          hint="Used when callers ask about opening hours." />

        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#7b849a', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 6 }}>
            Opening Greeting
          </div>
          <textarea
            value={cfg.first_line || ''}
            onChange={e => set('first_line')(e.target.value)}
            rows={2}
            placeholder="The exact first sentence spoken when a call connects."
            style={{ width: '100%', background: '#1a1e28', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#e8eaef', fontSize: 13, padding: '10px 14px', resize: 'vertical', outline: 'none', lineHeight: 1.6, boxSizing: 'border-box', fontFamily: 'inherit' }}
          />
          <div style={{ fontSize: 11, color: '#5a6375', marginTop: 4 }}>Generated automatically, or write your own.</div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#7b849a', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
              Agent System Prompt
            </div>
            <span style={{ fontSize: 11, color: cfg.agent_instructions ? '#34d399' : '#5a6375' }}>
              {cfg.agent_instructions ? `${cfg.agent_instructions.split(' ').length} words` : 'Empty — generate above or write manually'}
            </span>
          </div>
          <textarea
            value={cfg.agent_instructions || ''}
            onChange={e => set('agent_instructions')(e.target.value)}
            rows={16}
            placeholder="Your agent's full personality, goals, scripts, and business knowledge live here.&#10;&#10;Generate automatically using the AI wizard above, or write your own."
            style={{ width: '100%', background: '#141720', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#cdd5e0', fontSize: 12.5, padding: '12px 14px', resize: 'vertical', outline: 'none', lineHeight: 1.75, fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace', boxSizing: 'border-box' }}
          />
        </div>
      </div>
    </div>
  );
}

// ── Voice & Model Tab ─────────────────────────────────────────────────────────
function ModelsTab({ cfg, set }) {
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ background: 'rgba(52,211,153,0.07)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: 12, padding: '14px 18px', fontSize: 13, color: '#6fcba8', lineHeight: 1.6 }}>
        Using <strong style={{ color: '#34d399' }}>Gemini 2.5 Flash Native Audio</strong> — Google's fastest live voice model. One API call handles speech recognition, AI response, and voice synthesis simultaneously.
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
        <strong style={{ color: '#fbbf24' }}>Real Phone Call Setup</strong> — To receive calls on an actual phone number, connect a LiveKit SIP trunk to Twilio. The browser demo works without this.
      </div>
      <C.SectionTitle>Step 1 — LiveKit SIP Trunk</C.SectionTitle>
      <div style={{ fontSize: 13, color: '#7b849a', lineHeight: 1.7, background: '#13161e', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '14px 18px' }}>
        <ol style={{ paddingLeft: 18, display: 'grid', gap: 6 }}>
          <li>Go to <a href="https://cloud.livekit.io" target="_blank" style={{ color: '#5b9bff' }}>LiveKit Cloud</a> → SIP → Trunks</li>
          <li>Create an <strong style={{ color: '#e8eaef' }}>Inbound Trunk</strong> and note the Trunk ID</li>
          <li>Paste the Trunk ID below</li>
        </ol>
      </div>
      <C.Input label="LiveKit SIP Trunk ID" value={cfg.sip_trunk_id || ''} onChange={set('sip_trunk_id')}
        placeholder="ST_xxxxxxxxxxxxxxxxxx" mono
        hint="Found in LiveKit Cloud → SIP → Inbound Trunks. Leave blank for browser demo." />
      <C.SectionTitle>Step 2 — Twilio Phone Number</C.SectionTitle>
      <div style={{ fontSize: 13, color: '#7b849a', lineHeight: 1.7, background: '#13161e', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '14px 18px' }}>
        <ol style={{ paddingLeft: 18, display: 'grid', gap: 6 }}>
          <li>Create a <a href="https://www.twilio.com/console" target="_blank" style={{ color: '#5b9bff' }}>Twilio account</a> and buy an Indian number (~₹150/mo)</li>
          <li>Point the number's Voice webhook to your LiveKit SIP trunk URI</li>
          <li>Paste credentials below</li>
        </ol>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <C.Input label="Inbound Phone Number" value={cfg.twilio_inbound_number || ''} onChange={set('twilio_inbound_number')}
          placeholder="+91XXXXXXXXXX" mono hint="The number clients will call." />
        <SecretInput label="Twilio Account SID" k="twilio_account_sid" placeholder="ACxxxxxxxxxxxxxxxx" />
        <SecretInput label="Twilio Auth Token" k="twilio_auth_token" />
      </div>
      <div style={{ background: 'rgba(29,110,245,0.06)', border: '1px solid rgba(29,110,245,0.15)', borderRadius: 10, padding: '12px 16px', fontSize: 12, color: '#6b7591', lineHeight: 1.7 }}>
        <strong style={{ color: '#5b9bff' }}>Cost estimate:</strong> Twilio Indian number ~₹150/mo · LiveKit SIP ~$0.002/min · Gemini Live ~free during preview. A 5-min call costs roughly ₹1–2.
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
      <SecretInput label="Google API Key" k="google_api_key" hint="Required for Gemini Live and AI Script Generation. Get one free at aistudio.google.com." />
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
function AgentSettingsPage() {
  const [tab, setTab]         = React.useState('Business Profile');
  const [cfg, setCfg]         = React.useState({ ...CFG_DEFAULTS });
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
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cfg),
      });
      if (!res.ok) throw new Error();
      setSaveState('saved');
      setTimeout(() => setSaveState('idle'), 2500);
    } catch {
      setSaveState('error');
      setTimeout(() => setSaveState('idle'), 3000);
    }
  };

  const saveLabel   = { idle: 'Save Changes', saving: 'Saving…', saved: '✓ Saved', error: '✗ Error' }[saveState];
  const saveVariant = saveState === 'saved' ? 'success' : saveState === 'error' ? 'danger' : 'primary';

  return (
    <div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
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
