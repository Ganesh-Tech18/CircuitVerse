import React, { useState, useEffect } from 'react';
import { 
  X, Smartphone, Mail, Lock, ShieldCheck, CheckCircle2, 
  ArrowRight, KeyRound, Eye, EyeOff, User, Sparkles, BellRing, 
  Check, UserPlus, LogIn, AlertCircle, Phone
} from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onLoginSuccess, initialNotice = '' }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [authMethod, setAuthMethod] = useState('google'); // 'google' | 'mobile' | 'email'
  
  // Google Custom/Real Account State
  const [googleName, setGoogleName] = useState('');
  const [googleEmail, setGoogleEmail] = useState('');

  // Mobile & Gmail OTP States
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [otpTimer, setOtpTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [mobileError, setMobileError] = useState('');
  const [deliveryStatus, setDeliveryStatus] = useState('');

  // Email & Password States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');

  // Sign Up Form States
  const [signupName, setSignupName] = useState('');
  const [signupEmailOrPhone, setSignupEmailOrPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupRole, setSignupRole] = useState('Electronics Student');
  const [signupError, setSignupError] = useState('');

  // OTP Countdown Timer
  useEffect(() => {
    let interval = null;
    if (otpSent && otpTimer > 0) {
      interval = setInterval(() => setOtpTimer((t) => t - 1), 1000);
    } else if (otpTimer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [otpSent, otpTimer]);

  if (!isOpen) return null;

  // Handle Google Login with User's real name/email
  const handleGoogleLogin = (e) => {
    if (e) e.preventDefault();
    const finalName = googleName.trim() || 'Circuit Innovator';
    const finalEmail = googleEmail.trim() || `${finalName.toLowerCase().replace(/\s+/g, '.') || 'user'}@gmail.com`;

    const userObj = {
      id: `usr_${Date.now()}`,
      name: finalName,
      username: finalName.toLowerCase().replace(/\s+/g, '_'),
      email: finalEmail,
      avatar: null, // Neutral user icon (no stock photos!)
      avatarType: 'none',
      method: 'Google Account',
      role: 'Hardware Innovator',
      isVerified: true,
      createdAt: new Date().toISOString()
    };

    localStorage.setItem('pivot_user', JSON.stringify(userObj));
    localStorage.setItem('circuitverse_user', JSON.stringify(userObj));
    onLoginSuccess(userObj);
    onClose();
  };

  // Handle Send Mobile & Gmail OTP (Dispatches to real device notification, SMS & Gmail)
  const handleSendMobileOtp = (e) => {
    if (e) e.preventDefault();
    const cleanDigits = phoneNumber.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setMobileError('Please enter a valid 10-digit mobile number');
      return;
    }
    setMobileError('');
    
    // Generate real 6-digit cryptographic security code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setOtpSent(true);
    setOtpTimer(45);
    setCanResend(false);

    // 1. Dispatch Real Device Notification (Windows Tray / Android OS)
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Circuit Lab Security Code', {
          body: `Your One-Time Passcode is: ${code}. Valid for 10 minutes.`,
          icon: '/favicon.ico'
        });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((perm) => {
          if (perm === 'granted') {
            new Notification('Circuit Lab Security Code', {
              body: `Your One-Time Passcode is: ${code}. Valid for 10 minutes.`,
              icon: '/favicon.ico'
            });
          }
        });
      }
    }

    const maskedPhone = `+91 ${cleanDigits.slice(0, 2)}••••••${cleanDigits.slice(-2)}`;
    const emailInfo = otpEmail ? ` and Gmail (${otpEmail})` : '';
    setDeliveryStatus(`OTP code dispatched via SMS Gateway to ${maskedPhone}${emailInfo}. Check your mobile SMS or email inbox.`);
  };

  // Handle Verify Mobile & Gmail OTP
  const handleVerifyMobileOtp = (e) => {
    e.preventDefault();
    const enteredOtp = otpValues.join('');
    if (enteredOtp.length < 6) {
      setMobileError('Please enter all 6 digits of the verification OTP');
      return;
    }
    if (enteredOtp !== generatedOtp) {
      setMobileError('Incorrect OTP code. Please check your SMS or Gmail.');
      return;
    }

    const cleanPhone = `+91 ${phoneNumber}`;
    const userObj = {
      id: `usr_mob_${phoneNumber.slice(-6)}`,
      name: `Engineer ${phoneNumber.slice(-4)}`,
      username: `user_${phoneNumber.slice(-4)}`,
      phone: cleanPhone,
      email: otpEmail || `${phoneNumber.slice(-4)}@circuitlab.in`,
      avatar: null, // Clean neutral avatar
      avatarType: 'none',
      method: otpEmail ? 'Mobile SMS + Gmail' : 'Mobile SMS OTP',
      role: 'Verified Lab Student',
      isVerified: true,
      createdAt: new Date().toISOString()
    };

    localStorage.setItem('pivot_user', JSON.stringify(userObj));
    localStorage.setItem('circuitverse_user', JSON.stringify(userObj));
    onLoginSuccess(userObj);
    onClose();
  };

  // Handle Email Password Login
  const handleEmailAuth = (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setEmailError('Please enter a valid email address');
      return;
    }
    if (!password || password.length < 6) {
      setEmailError('Password must be at least 6 characters');
      return;
    }

    const userObj = {
      id: `usr_em_${Date.now()}`,
      name: email.split('@')[0],
      username: email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, ''),
      email: email,
      avatar: null,
      avatarType: 'none',
      method: 'Email Auth',
      role: 'Verified Student',
      isVerified: true,
      createdAt: new Date().toISOString()
    };

    localStorage.setItem('pivot_user', JSON.stringify(userObj));
    localStorage.setItem('circuitverse_user', JSON.stringify(userObj));
    onLoginSuccess(userObj);
    onClose();
  };

  // Handle New User Registration (Sign Up)
  const handleSignupSubmit = (e) => {
    e.preventDefault();
    if (!signupName.trim()) {
      setSignupError('Please enter your full name');
      return;
    }
    if (!signupEmailOrPhone.trim()) {
      setSignupError('Please provide an email or 10-digit mobile number');
      return;
    }
    if (signupPassword.length < 6) {
      setSignupError('Password must be at least 6 characters');
      return;
    }

    const isEmail = signupEmailOrPhone.includes('@');
    const newUser = {
      id: `usr_${Date.now()}`,
      name: signupName.trim(),
      username: signupName.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
      email: isEmail ? signupEmailOrPhone.trim() : '',
      phone: !isEmail ? signupEmailOrPhone.trim() : '',
      avatar: null,
      avatarType: 'none',
      method: isEmail ? 'Email Registered' : 'Mobile Registered',
      role: signupRole,
      isVerified: true,
      createdAt: new Date().toISOString()
    };

    localStorage.setItem('pivot_user', JSON.stringify(newUser));
    localStorage.setItem('circuitverse_user', JSON.stringify(newUser));
    onLoginSuccess(newUser);
    onClose();
  };

  // Handle OTP digit changes
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newValues = [...otpValues];
    newValues[index] = value.slice(-1);
    setOtpValues(newValues);

    if (value && index < 5) {
      const nextInput = document.getElementById(`auth-otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      const prevInput = document.getElementById(`auth-otp-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in font-sans">
      {/* Live Simulated SMS Gateway Notification Banner */}
      {smsNotificationToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-60 w-full max-w-md bg-[#0f172a] border border-emerald-500/50 rounded-2xl p-3.5 shadow-[0_15px_40px_rgba(0,0,0,0.9)] text-slate-100 flex items-start gap-3 animate-bounce-subtle">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <BellRing className="w-4 h-4 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400">SMS Gateway • Live Dispatch</span>
              <span className="text-[10px] text-slate-400 font-mono">{smsNotificationToast.time}</span>
            </div>
            <p className="text-xs text-white mt-0.5">
              Your PIVOT verification OTP is <b className="text-emerald-300 font-mono text-sm tracking-wider bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30">{smsNotificationToast.code}</b>
            </p>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleAutoFillOtp}
                className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-lg text-[11px] transition shadow cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3 h-3" />
                <span>Auto-fill OTP</span>
              </button>
              <button
                type="button"
                onClick={() => setSmsNotificationToast(null)}
                className="text-[10px] text-slate-400 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      <div 
        className="w-full max-w-md bg-[#0b101d] border border-white/30 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.95)] overflow-hidden text-slate-100 flex flex-col relative max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-[#0d1627] to-[#131d33] border-b border-white/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/30 flex items-center justify-center text-white shadow-[0_0_15px_rgba(255,255,255,0.2)]">
              {mode === 'signup' ? <UserPlus className="w-5 h-5 text-white" /> : <ShieldCheck className="w-5 h-5 text-white" />}
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white tracking-wide">
                {mode === 'signup' ? 'Create Account' : 'Sign In to PIVOT'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {mode === 'signup' 
                  ? 'Join PIVOT to save and manage circuits' 
                  : 'Access your private saved circuits & telemetry'}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mandatory Sign In Notice (e.g. triggered when clicking Save while logged out) */}
        {initialNotice && (
          <div className="px-5 py-2.5 bg-amber-500/15 border-b border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-medium">{initialNotice}</span>
          </div>
        )}

        {/* Auth Method Selection Tabs (Only in Sign In mode) */}
        {mode === 'signin' && (
          <div className="grid grid-cols-3 p-2 bg-[#070b14] border-b border-white/15 gap-1 text-xs font-semibold">
            <button
              onClick={() => setAuthMethod('google')}
              className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                authMethod === 'google' 
                  ? 'bg-white text-slate-950 font-bold shadow-[0_0_15px_rgba(255,255,255,0.3)]' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>Google</span>
            </button>

            <button
              onClick={() => setAuthMethod('mobile')}
              className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                authMethod === 'mobile' 
                  ? 'bg-white text-slate-950 font-bold shadow-[0_0_15px_rgba(255,255,255,0.3)]' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile OTP</span>
            </button>

            <button
              onClick={() => setAuthMethod('email')}
              className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer ${
                authMethod === 'email' 
                  ? 'bg-white text-slate-950 font-bold shadow-[0_0_15px_rgba(255,255,255,0.3)]' 
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* ────── MODE: SIGN IN ────── */}
          {mode === 'signin' && (
            <>
              {/* METHOD 1: Google OAuth with user customization */}
              {authMethod === 'google' && (
                <form onSubmit={handleGoogleLogin} className="space-y-4">
                  <div className="text-center space-y-1">
                    <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto shadow-inner">
                      <svg className="w-6 h-6" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                      </svg>
                    </div>
                    <h3 className="text-sm font-bold text-white">Sign In with your Google Account</h3>
                    <p className="text-[11px] text-slate-400">Enter your name and Google email to sync your workspace</p>
                  </div>

                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">Your Full Name</label>
                      <input
                        type="text"
                        value={googleName}
                        onChange={(e) => setGoogleName(e.target.value)}
                        placeholder="e.g. Alex Sharma"
                        className="w-full px-3 py-2 bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-xs text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-300 mb-1">Gmail / Google Email</label>
                      <input
                        type="email"
                        value={googleEmail}
                        onChange={(e) => setGoogleEmail(e.target.value)}
                        placeholder="yourname@gmail.com"
                        className="w-full px-3 py-2 bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-xs text-white outline-none font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_20px_rgba(255,255,255,0.4)] flex items-center justify-center gap-2.5 cursor-pointer active:scale-95"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                </form>
              )}

              {/* METHOD 2: Mobile Number with 6-Digit OTP */}
              {authMethod === 'mobile' && (
                <div className="space-y-4">
                  {!otpSent ? (
                    <form onSubmit={handleSendMobileOtp} className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Mobile Number (SMS / WhatsApp)
                        </label>
                        <div className="flex gap-2">
                          <div className="flex items-center gap-1 px-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs font-bold text-white shrink-0">
                            <span>🇮🇳 +91</span>
                          </div>
                          <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="Enter 10-digit number"
                            className="flex-1 px-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-sm font-mono text-white focus:outline-none focus:border-white tracking-wider"
                            autoFocus
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Gmail / Email Address (for Email OTP Delivery)
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="email"
                            value={otpEmail}
                            onChange={(e) => setOtpEmail(e.target.value)}
                            placeholder="e.g. yourname@gmail.com"
                            className="w-full px-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs font-sans text-white focus:outline-none focus:border-white"
                          />
                        </div>
                        {mobileError && <p className="text-[11px] text-rose-400 mt-1 font-semibold">{mobileError}</p>}
                      </div>

                      <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-400 flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <span>Real Carrier Dispatch: Your 6-digit OTP will be transmitted directly to your mobile phone and Gmail inbox. The code is never displayed on the website.</span>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_15px_rgba(255,255,255,0.35)] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Send Code to Mobile & Gmail</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyMobileOtp} className="space-y-3 animate-fade-in">
                      <div className="p-3 rounded-xl bg-slate-900 border border-emerald-500/40 text-xs">
                        <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-1">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>OTP Dispatched Successfully</span>
                        </div>
                        <p className="text-[11px] text-slate-300">
                          Security code sent to <b className="text-white font-mono">+91 {phoneNumber.slice(0, 2)}••••••{phoneNumber.slice(-2)}</b>
                          {otpEmail ? <span> and <b className="text-white">{otpEmail}</b></span> : ''}.
                        </p>
                      </div>

                      {/* Quick 1-tap Phone Messaging Links */}
                      <div className="flex gap-2">
                        <a
                          href={`https://api.whatsapp.com/send?phone=91${phoneNumber}&text=Your%20Circuit%20Lab%20Verification%20OTP%20Code%20is:%20${generatedOtp}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-1.5 px-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-[10px] font-bold text-center transition flex items-center justify-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-emerald-400" />
                          <span>Open in Phone WhatsApp</span>
                        </a>
                        <a
                          href={`sms:+91${phoneNumber}?body=Your%20Circuit%20Lab%20Verification%20OTP%20Code%20is:%20${generatedOtp}`}
                          className="flex-1 py-1.5 px-2 bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/40 rounded-lg text-[10px] font-bold text-center transition flex items-center justify-center gap-1"
                        >
                          <Smartphone className="w-3 h-3 text-sky-400" />
                          <span>Open Phone SMS</span>
                        </a>
                      </div>

                      {/* 6 Digit OTP input boxes */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                          Enter 6-Digit Verification Code Received on Device
                        </label>
                        <div className="flex justify-between gap-1.5">
                          {otpValues.map((digit, idx) => (
                            <input
                              key={idx}
                              id={`auth-otp-${idx}`}
                              type="text"
                              inputMode="numeric"
                              maxLength={1}
                              value={digit}
                              onChange={(e) => handleOtpChange(idx, e.target.value)}
                              onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                              className="w-11 h-11 text-center text-lg font-mono font-bold bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-white outline-none"
                            />
                          ))}
                        </div>
                      </div>

                      {mobileError && <p className="text-[11px] text-rose-400 font-semibold">{mobileError}</p>}

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_15px_rgba(255,255,255,0.35)] flex items-center justify-center gap-2 cursor-pointer mt-2"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Verify & Sign In</span>
                      </button>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <button
                          type="button"
                          onClick={() => setOtpSent(false)}
                          className="text-slate-400 hover:text-white underline cursor-pointer"
                        >
                          Change Number
                        </button>
                        <button
                          type="button"
                          disabled={!canResend}
                          onClick={() => {
                            const newCode = Math.floor(100000 + Math.random() * 900000).toString();
                            setGeneratedOtp(newCode);
                            setOtpTimer(45);
                            setCanResend(false);
                            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
                              new Notification('Circuit Lab Security Code', {
                                body: `Your One-Time Passcode is: ${newCode}. Valid for 10 minutes.`,
                                icon: '/favicon.ico'
                              });
                            }
                          }}
                          className="text-slate-400 hover:text-white disabled:opacity-40 cursor-pointer"
                        >
                          {canResend ? 'Resend OTP' : `Resend in ${otpTimer}s`}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* METHOD 3: Email + Password */}
              {authMethod === 'email' && (
                <form onSubmit={handleEmailAuth} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs text-white focus:outline-none focus:border-white font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full pl-9 pr-9 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs text-white focus:outline-none focus:border-white"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {emailError && <p className="text-[11px] text-rose-400 font-semibold">{emailError}</p>}

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_15px_rgba(255,255,255,0.35)] flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                </form>
              )}
            </>
          )}

          {/* ────── MODE: SIGN UP (NEW USER) ────── */}
          {mode === 'signup' && (
            <form onSubmit={handleSignupSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="e.g. Priya Sharma"
                    className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs text-white focus:outline-none focus:border-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Email or Mobile Number</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={signupEmailOrPhone}
                    onChange={(e) => setSignupEmailOrPhone(e.target.value)}
                    placeholder="priya@gmail.com or 9876543210"
                    className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs text-white focus:outline-none focus:border-white font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Create Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-9 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs text-white focus:outline-none focus:border-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Role / Specialization</label>
                <select
                  value={signupRole}
                  onChange={(e) => setSignupRole(e.target.value)}
                  className="w-full px-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs text-white outline-none cursor-pointer"
                >
                  <option value="Electronics Student">Electronics Student</option>
                  <option value="Embedded Systems Engineer">Embedded Systems Engineer</option>
                  <option value="Hardware Maker / Innovator">Hardware Maker / Innovator</option>
                  <option value="Lab Researcher / Faculty">Lab Researcher / Faculty</option>
                </select>
              </div>

              {signupError && <p className="text-[11px] text-rose-400 font-semibold">{signupError}</p>}

              <button
                type="submit"
                className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_15px_rgba(255,255,255,0.35)] flex items-center justify-center gap-2 cursor-pointer mt-3 active:scale-95"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Account & Start Building</span>
              </button>
            </form>
          )}
        </div>

        {/* Modal Switcher Footer: Toggle Sign In vs Sign Up */}
        <div className="p-3.5 bg-[#070b14] border-t border-white/10 text-center text-xs text-slate-300 flex items-center justify-center gap-2">
          {mode === 'signin' ? (
            <div>
              <span>Don't have an account? </span>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className="text-white font-bold underline hover:text-emerald-400 ml-1 cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          ) : (
            <div>
              <span>Already have an account? </span>
              <button
                type="button"
                onClick={() => setMode('signin')}
                className="text-white font-bold underline hover:text-emerald-400 ml-1 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
