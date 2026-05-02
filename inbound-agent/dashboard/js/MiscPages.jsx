// Shared misc pages: language presets and demo link

const PRESETS = [
  {
    id: 'multilingual',
    label: 'Multilingual — Auto-detect',
    desc: 'Automatically detects Hindi, Telugu, Tamil, English and responds in the same language, always mixing English naturally.',
    sttLanguage: 'unknown', ttsLanguage: 'hi-IN', ttsVoice: 'kavya', geminiLiveLanguage: '',
    langNote: 'Auto-detect caller language. Mix in common English words naturally.',
  },
  {
    id: 'hinglish',
    label: 'Hinglish — Hindi + English',
    desc: 'Urban conversational Hindi mixed with English — the way most people in Delhi, Mumbai, Pune speak.',
    sttLanguage: 'hi-IN', ttsLanguage: 'hi-IN', ttsVoice: 'kavya', geminiLiveLanguage: '',
    langNote: 'Speak in Hindi mixed with English words naturally — the way people speak in Delhi or Mumbai. Never speak 100% pure Hindi. Use English for terms like "business", "call", "AI", "appointment", "features", "demo", etc.',
  },
  {
    id: 'english',
    label: 'English (India)',
    desc: 'Indian-accented English. Fastest, most consistent for urban and tech-savvy audiences.',
    sttLanguage: 'en-IN', ttsLanguage: 'en-IN', ttsVoice: 'dev', geminiLiveLanguage: 'en-IN',
    langNote: 'Speak in clear Indian English.',
  },
  {
    id: 'hindi',
    label: 'Hindi + English',
    desc: 'Hindi with natural English mix. Good for Tier 2 markets where people still know English words.',
    sttLanguage: 'hi-IN', ttsLanguage: 'hi-IN', ttsVoice: 'ritu', geminiLiveLanguage: '',
    langNote: 'Speak in Hindi but freely mix English words for tech terms, numbers, and common business words. Never speak 100% pure Hindi.',
  },
  {
    id: 'telugu',
    label: 'Telugu + English',
    desc: 'Telugu mixed with English — exactly how people in Hyderabad and Andhra speak daily.',
    sttLanguage: 'te-IN', ttsLanguage: 'te-IN', ttsVoice: 'kavya', geminiLiveLanguage: '',
    langNote: 'Speak in Telugu mixed with English words naturally — the way people speak in Hyderabad. Use Telugu for the base of conversation but use English for business terms, numbers, tech words, "appointment", "demo", "AI", "call", "features", etc. Never speak 100% pure Telugu.',
  },
  {
    id: 'marathi',
    label: 'Marathi + English',
    desc: 'Marathi mixed with English for Maharashtra — how Pune and Mumbai Marathis actually speak.',
    sttLanguage: 'mr-IN', ttsLanguage: 'mr-IN', ttsVoice: 'shubh', geminiLiveLanguage: '',
    langNote: 'Speak in Marathi mixed with English words naturally. Use English for tech terms, business words, and numbers.',
  },
  {
    id: 'tamil',
    label: 'Tamil + English',
    desc: 'Tamil mixed with English — Tamil Nadu urban style, especially for Chennai and Coimbatore.',
    sttLanguage: 'ta-IN', ttsLanguage: 'ta-IN', ttsVoice: 'priya', geminiLiveLanguage: '',
    langNote: 'Speak in Tamil mixed with English words naturally. Use English for business, tech, and numbers. Never speak 100% pure Tamil.',
  },
  {
    id: 'gujarati',
    label: 'Gujarati + English',
    desc: 'Gujarati with English for western India — investor and trader-friendly tone.',
    sttLanguage: 'gu-IN', ttsLanguage: 'gu-IN', ttsVoice: 'rohan', geminiLiveLanguage: '',
    langNote: 'Speak in Gujarati mixed with English words. Use English for business terms and numbers.',
  },
  {
    id: 'bengali',
    label: 'Bengali + English',
    desc: 'Bengali with English for Kolkata and east India.',
    sttLanguage: 'bn-IN', ttsLanguage: 'bn-IN', ttsVoice: 'neha', geminiLiveLanguage: '',
    langNote: 'Speak in Bengali mixed with English words naturally.',
  },
  {
    id: 'kannada',
    label: 'Kannada + English',
    desc: 'Kannada mixed with English for Bengaluru and Karnataka — the Bengaluru tech crowd style.',
    sttLanguage: 'kn-IN', ttsLanguage: 'kn-IN', ttsVoice: 'rahul', geminiLiveLanguage: '',
    langNote: 'Speak in Kannada mixed with English words naturally — especially for tech and business terms.',
  },
  {
    id: 'malayalam',
    label: 'Malayalam + English',
    desc: 'Malayalam with English for Kerala.',
    sttLanguage: 'ml-IN', ttsLanguage: 'ml-IN', ttsVoice: 'ritu', geminiLiveLanguage: '',
    langNote: 'Speak in Malayalam mixed with English words naturally.',
  },
];

function LanguagePage() {
  const [active, setActive] = React.useState('multilingual');
  const [saved, setSaved] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch('/api/config')
      .then(r => r.json())
      .then(cfg => {
        const presetId = PRESETS.some(p => p.id === cfg.lang_preset) ? cfg.lang_preset : 'multilingual';
        setActive(presetId);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    try {
      const preset = PRESETS.find(p => p.id === active) || PRESETS[0];
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang_preset: preset.id,
          stt_language: preset.sttLanguage,
          tts_language: preset.ttsLanguage,
          tts_voice: preset.ttsVoice,
          gemini_live_language: preset.geminiLiveLanguage,
          lang_note: preset.langNote,
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {}
  };

  return (
    <div>
      <C.PageHeader title="Language Preset" sub="How the agent speaks — all presets mix regional language with English naturally" />
      <div style={{ background: 'rgba(29,110,245,0.07)', border: '1px solid rgba(29,110,245,0.2)', borderRadius: 12, padding: '12px 16px', fontSize: 13, color: '#8ba8d8', marginBottom: 20, maxWidth: 640, lineHeight: 1.7 }}>
        <strong style={{ color: '#5b9bff' }}>Tip:</strong> All presets (except pure English) use Gemini's multilingual mode so it naturally mixes English words the way Indians actually speak. Choosing "Telugu + English" does NOT force 100% Telugu — it speaks the Hyderabadi way.
      </div>
      {loading ? <C.Spinner /> : (
        <div style={{ display: 'grid', gap: 10, maxWidth: 640 }}>
          {PRESETS.map(p => (
            <div key={p.id} onClick={() => setActive(p.id)}
              style={{ border: `1px solid ${active === p.id ? '#1d6ef5' : 'rgba(255,255,255,0.07)'}`, borderRadius: 12, padding: '14px 18px', cursor: 'pointer', background: active === p.id ? 'rgba(29,110,245,0.08)' : '#13161e', transition: 'all 0.15s', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${active === p.id ? '#1d6ef5' : 'rgba(255,255,255,0.2)'}`, background: active === p.id ? '#1d6ef5' : 'transparent', flexShrink: 0, marginTop: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {active === p.id && <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#fff' }} />}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: active === p.id ? '#5b9bff' : '#e8eaef' }}>{p.label}</div>
                <div style={{ fontSize: 12, color: '#7b849a', marginTop: 3, lineHeight: 1.5 }}>{p.desc}</div>
              </div>
            </div>
          ))}
          <C.Btn variant={saved ? 'success' : 'primary'} style={{ width: 'fit-content' }} onClick={handleSave}>{saved ? 'Saved' : 'Save Preset'}</C.Btn>
        </div>
      )}
    </div>
  );
}

function DemoPage() {
  const [copied, setCopied] = React.useState(false);
  const demoLink = `${window.location.origin}/demo`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(demoLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div>
      <C.PageHeader title="Test the Agent" sub="Talk to your AI voice agent live — right here in the browser" />
      <div style={{ maxWidth: 600, display: 'grid', gap: 20 }}>

        <C.Card style={{ padding: 32, textAlign: 'center' }}>
          <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg,#1d6ef5,#0a3fa8)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', overflow: 'hidden' }}>
            <img src="/dashboard-js/logo.webp" alt="DS" style={{ width: 54, height: 54, objectFit: 'contain' }} />
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#e8eaef', marginBottom: 8 }}>Live Voice Demo</div>
          <div style={{ fontSize: 13, color: '#7b849a', marginBottom: 28, lineHeight: 1.6 }}>
            Click the button below. Your browser will ask for microphone permission — allow it.<br />
            The AI agent will answer immediately and you can have a real conversation.
          </div>
          <C.Btn variant="primary" style={{ fontSize: 16, padding: '14px 32px', borderRadius: 12 }}
            onClick={() => window.open(demoLink, '_blank')}>
            📞 Start Test Call
          </C.Btn>
          <div style={{ fontSize: 12, color: '#5a6375', marginTop: 16 }}>Opens in a new tab · No phone number needed</div>
        </C.Card>

        <C.Card style={{ padding: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#7b849a', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>Share with a potential client</div>
          <div style={{ fontSize: 13, color: '#9aa0b0', marginBottom: 16, lineHeight: 1.6 }}>
            Send this link to any business. They open it in their browser, click "Start Demo Call", and immediately hear your AI agent — no app or phone needed.
          </div>
          <div style={{ background: '#1a1e28', border: '1px solid rgba(29,110,245,0.3)', borderRadius: 8, padding: '10px 14px', fontFamily: 'monospace', fontSize: 13, color: '#a0b0f0', marginBottom: 12, wordBreak: 'break-all' }}>
            {demoLink}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <C.Btn variant="primary" size="sm" onClick={handleCopy}>{copied ? '✓ Copied!' : 'Copy Link'}</C.Btn>
            <C.Btn variant="ghost" size="sm" onClick={() => window.open(demoLink, '_blank')}>Open in Tab</C.Btn>
          </div>
        </C.Card>

      </div>
    </div>
  );
}

Object.assign(window, { LanguagePage, DemoPage, PRESETS });
