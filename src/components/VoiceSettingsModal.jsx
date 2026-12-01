import React, { useState } from 'react';
import { Volume2, VolumeX, Globe, X, Check, Play, Sliders } from 'lucide-react';

export const VOICE_LANGUAGE_OPTIONS = [
  { code: 'en', locale: 'en-IN', name: 'English (India / Global)', native: 'English' },
  { code: 'hi', locale: 'hi-IN', name: 'Hindi', native: 'हिन्दी' },
  { code: 'mr', locale: 'mr-IN', name: 'Marathi', native: 'मराठी' },
  { code: 'kn', locale: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'ta', locale: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
  { code: 'te', locale: 'te-IN', name: 'Telugu', native: 'తెలుగు' },
  { code: 'gu', locale: 'gu-IN', name: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'bn', locale: 'bn-IN', name: 'Bengali', native: 'বাংলা' }
];

const SAMPLE_PHRASES = {
  en: 'PIVOT Electronics Lab voice assistant is active in English.',
  hi: 'पिवट इलेक्ट्रॉनिक्स लैब वॉइस असिस्टेंट हिन्दी में सक्रिय है।',
  mr: 'पिव्हट इलेक्ट्रॉनिक्स लॅब व्हॉइस असिस्टंट मराठीत सुरू आहे.',
  kn: 'ಪಿವೊಟ್ ಎಲೆಕ್ಟ್ರಾನಿಕ್ಸ್ ಲ್ಯಾಬ್ ಧ್ವನಿ ಸಹಾಯಕ ಕನ್ನಡದಲ್ಲಿ ಸಕ್ರಿಯವಾಗಿದೆ.',
  ta: 'பிவோட் எலக்ட்ரானிக்ஸ் ஆய்வக குரல் உதவியாளர் தமிழில் செயல்படுகிறது.',
  te: 'పివోట్ ఎలక్ట్రానిక్స్ ల్యాబ్ వాయిస్ అసిస్టెంట్ తెలుగులో సిద్ధంగా ఉంది.',
  gu: 'પિવોટ ઇલેક્ટ્રોનિક્સ લેબ વૉઇસ આસિસ્ટન્ટ ગુજરાતીમાં સક્રિય છે.',
  bn: 'পিভট ইলেকট্রনিক্স ল্যাব ভয়েস অ্যাসিস্ট্যান্ট বাংলায় সক্রিয় আছে।'
};

export default function VoiceSettingsModal({
  isOpen,
  onClose,
  voiceSettings,
  onUpdateVoiceSettings
}) {
  const [testing, setTesting] = useState(false);

  if (!isOpen) return null;

  const currentLang = voiceSettings?.lang || 'en';
  const speechEnabled = voiceSettings?.speechEnabled !== false;
  const rate = voiceSettings?.rate || 1.0;

  const selectedOpt = VOICE_LANGUAGE_OPTIONS.find((l) => l.code === currentLang) || VOICE_LANGUAGE_OPTIONS[0];

  const handleTestVoice = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const text = SAMPLE_PHRASES[currentLang] || SAMPLE_PHRASES.en;
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = selectedOpt.locale;
    utt.rate = rate;
    setTesting(true);
    utt.onend = () => setTesting(false);
    utt.onerror = () => setTesting(false);
    window.speechSynthesis.speak(utt);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-lg overflow-hidden text-slate-900 font-sans">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-green-100 border border-green-300 flex items-center justify-center text-green-800">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Voice Assistant Settings</h3>
              <p className="text-[10px] text-slate-500">Language, voice mute &amp; speech speed</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 text-xs">
          {/* Voice Mute / Active Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2.5">
              {speechEnabled ? (
                <Volume2 className="w-4 h-4 text-green-700" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
              <div>
                <div className="font-bold text-slate-900">Voice Assistant Audio</div>
                <div className="text-[10px] text-slate-500">
                  {speechEnabled ? 'Speaks alerts & assistant answers aloud' : 'Muted — silent mode active'}
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                const next = !speechEnabled;
                if (!next && typeof window !== 'undefined' && window.speechSynthesis) {
                  window.speechSynthesis.cancel();
                }
                onUpdateVoiceSettings({ ...voiceSettings, speechEnabled: next });
              }}
              className={`px-3 py-1.5 rounded-lg border font-bold text-[11px] cursor-pointer ${
                speechEnabled
                  ? 'bg-green-100 text-green-900 border-green-400 hover:bg-green-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {speechEnabled ? 'Active (Mute)' : 'Muted (Unmute)'}
            </button>
          </div>

          {/* Language Selection Grid */}
          <div>
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-2">
              Voice &amp; Recognition Language
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {VOICE_LANGUAGE_OPTIONS.map((opt) => {
                const active = opt.code === currentLang;
                return (
                  <button
                    key={opt.code}
                    onClick={() =>
                      onUpdateVoiceSettings({
                        ...voiceSettings,
                        lang: opt.code,
                        locale: opt.locale
                      })
                    }
                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-left cursor-pointer ${
                      active
                        ? 'bg-green-100 text-green-900 border-green-400 font-semibold'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs truncate">{opt.native}</div>
                      <div className="text-[10px] text-slate-500 truncate">{opt.name}</div>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 text-green-800 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Speech Speed Slider */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-slate-600" />
                Speech Speed
              </span>
              <span className="font-mono font-bold text-green-900">{rate.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min="0.75"
              max="1.4"
              step="0.05"
              value={rate}
              onChange={(e) => onUpdateVoiceSettings({ ...voiceSettings, rate: Number(e.target.value) })}
              className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-green-600"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={handleTestVoice}
            disabled={!speechEnabled}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-800 border border-slate-300 text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 text-green-700" />
            <span>{testing ? 'Speaking...' : `Test ${selectedOpt.native} Voice`}</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 text-xs font-bold cursor-pointer"
          >
            Save &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
}
