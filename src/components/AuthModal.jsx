import React, { useState, useEffect } from 'react';
import {
  X, Smartphone, Mail, Lock, ShieldCheck, CheckCircle2,
  ArrowRight, KeyRound, Eye, EyeOff, User,
  UserPlus, AlertCircle, Phone, Settings2
} from 'lucide-react';
import {
  isValidEmail,
  normalizeEmail,
  normalizePhone,
  deriveNameFromEmail,
  makeStableUserId,
  signInAndPersistAccount,
  verifyEmailCredentials,
  registerAccount,
  listGoogleAccounts,
  getConfiguredGoogleClientId,
  saveGoogleClientId,
  requestRealGoogleOAuth,
} from '../utils/authStorage';

function GoogleLogo({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}

export default function AuthModal({ isOpen, onClose, onLoginSuccess, initialNotice = '' }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [authMethod, setAuthMethod] = useState('google'); // 'google' | 'mobile' | 'email'

  // Google OAuth States
  const [googleError, setGoogleError] = useState('');
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState(() => getConfiguredGoogleClientId());
  const [clientIdDraft, setClientIdDraft] = useState(() => getConfiguredGoogleClientId());
  const [showOAuthSetup, setShowOAuthSetup] = useState(() => !getConfiguredGoogleClientId());

  // Mobile OTP States
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [otpTimer, setOtpTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [mobileError, setMobileError] = useState('');

  // Email + Password States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailErrorCode, setEmailErrorCode] = useState('');

  // Sign Up Form States
  const [signupName, setSignupName] = useState('');
  const [signupEmailOrPhone, setSignupEmailOrPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupRole, setSignupRole] = useState('Electronics Student');
  const [signupError, setSignupError] = useState('');
  const [signupErrorCode, setSignupErrorCode] = useState('');

  const clearErrors = () => {
    setGoogleError('');
    setEmailError('');
    setEmailErrorCode('');
    setMobileError('');
    setSignupError('');
    setSignupErrorCode('');
  };

  const handleClose = () => {
    clearErrors();
    onClose();
  };

  const handleSwitchMethod = (nextMethod) => {
    clearErrors();
    setAuthMethod(nextMethod);
  };

  const handleSwitchMode = (nextMode) => {
    clearErrors();
    setMode(nextMode);
  };

  // OTP Countdown Timer
  useEffect(() => {
    if (!otpSent || otpTimer <= 0) return undefined;
    const interval = setInterval(() => {
      setOtpTimer((t) => {
        if (t <= 1) {
          setCanResend(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [otpSent, otpTimer]);

  if (!isOpen) return null;

  // Only genuinely OAuth-verified Google accounts appear in saved Google picker
  const savedGoogleAccounts = listGoogleAccounts();

  // Trigger real Google Sign-In popup via Google Identity Services
  const handleRealGoogleSignIn = async () => {
    setGoogleError('');
    const activeCid = googleClientId.trim();
    if (!activeCid) {
      setShowOAuthSetup(true);
      setGoogleError('Real Google OAuth is not connected yet. Paste your Google OAuth Web Client ID below (or sign up locally via Email).');
      return;
    }

    setIsGoogleLoading(true);
    try {
      const userObj = await requestRealGoogleOAuth(activeCid);
      onLoginSuccess(userObj);
      onClose();
    } catch (err) {
      setGoogleError(err?.message || 'Google authentication failed or was cancelled.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handlePickVerifiedGoogleAccount = (acc) => {
    if (!acc?.oauthVerified) return;
    setGoogleError('');
    const userObj = signInAndPersistAccount({
      ...acc,
      method: 'Google Account (Verified)',
      oauthVerified: true,
      isVerified: true,
    });
    onLoginSuccess(userObj);
    onClose();
  };

  const handleSaveOAuthClientId = (e) => {
    e.preventDefault();
    const cleaned = clientIdDraft.trim();
    if (cleaned && !cleaned.endsWith('.apps.googleusercontent.com')) {
      setGoogleError('Client ID must look like "...apps.googleusercontent.com".');
      return;
    }
    saveGoogleClientId(cleaned);
    setGoogleClientId(cleaned);
    setGoogleError('');
    if (cleaned) {
      setShowOAuthSetup(false);
    }
  };

  // Handle Send Mobile OTP
  const handleSendMobileOtp = (e) => {
    e.preventDefault();
    const cleanDigits = normalizePhone(phoneNumber);
    if (cleanDigits.length < 10) {
      setMobileError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (otpEmail.trim() && !isValidEmail(otpEmail)) {
      setMobileError('Please enter a valid email address or leave it blank.');
      return;
    }
    setMobileError('');

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setOtpSent(true);
    setOtpTimer(45);
    setCanResend(false);

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('PIVOT Lab Passcode', {
          body: `Your One-Time Passcode is: ${code}. Valid for 10 minutes.`,
        });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((perm) => {
          if (perm === 'granted') {
            new Notification('PIVOT Lab Passcode', {
              body: `Your One-Time Passcode is: ${code}. Valid for 10 minutes.`,
            });
          }
        });
      }
    }
  };

  // Handle Verify Mobile OTP
  const handleVerifyMobileOtp = (e) => {
    e.preventDefault();
    const enteredOtp = otpValues.join('');
    if (enteredOtp.length < 6) {
      setMobileError('Please enter all 6 digits of the passcode.');
      return;
    }
    if (enteredOtp !== generatedOtp) {
      setMobileError('Incorrect OTP code. Please check and try again.');
      return;
    }

    const cleanDigits = normalizePhone(phoneNumber);
    const cleanEmail = otpEmail.trim() ? normalizeEmail(otpEmail) : '';
    const userObj = signInAndPersistAccount({
      id: makeStableUserId('usr_mob', cleanDigits),
      phone: `+91 ${cleanDigits}`,
      email: cleanEmail,
      method: 'Local Mobile Account',
      isVerified: false,
      role: 'Electronics Student',
    });

    onLoginSuccess(userObj);
    onClose();
  };

  // Handle Email + Password Sign In
  const handleEmailAuth = (e) => {
    e.preventDefault();
    setEmailError('');
    setEmailErrorCode('');

    const result = verifyEmailCredentials(email, password);
    if (!result.ok) {
      setEmailError(result.message);
      setEmailErrorCode(result.code || '');
      return;
    }

    onLoginSuccess(result.user);
    onClose();
  };

  // Handle New User Registration (Sign Up)
  const handleSignupSubmit = (e) => {
    e.preventDefault();
    setSignupError('');
    setSignupErrorCode('');

    const result = registerAccount({
      name: signupName,
      emailOrPhone: signupEmailOrPhone,
      password: signupPassword,
      role: signupRole,
    });

    if (!result.ok) {
      setSignupError(result.message);
      setSignupErrorCode(result.code || '');
      return;
    }

    onLoginSuccess(result.user);
    onClose();
  };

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

  const switchToSignupWithEmail = () => {
    const clean = normalizeEmail(email);
    setSignupEmailOrPhone(clean);
    setSignupName((prev) => prev || (clean ? deriveNameFromEmail(clean) : ''));
    setSignupPassword(password);
    handleSwitchMode('signup');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 font-sans">
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden text-slate-900 flex flex-col relative max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700">
              {mode === 'signup' ? <UserPlus className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-wide">
                {mode === 'signup' ? 'Create Local Account' : 'Sign In to PIVOT'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {mode === 'signup'
                  ? 'Save circuits and profile locally under your credentials'
                  : 'Access your saved circuits & telemetry'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mandatory Sign In Notice */}
        {initialNotice && (
          <div className="px-5 py-2.5 bg-green-50 border-b border-green-200 text-green-900 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-green-700 shrink-0" />
            <span className="font-medium">{initialNotice}</span>
          </div>
        )}

        {/* Auth Method Selection Tabs (Only in Sign In mode) */}
        {mode === 'signin' && (
          <div className="grid grid-cols-3 p-2 bg-slate-50 border-b border-slate-200 gap-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleSwitchMethod('google')}
              className={`py-2 rounded-lg border flex items-center justify-center gap-1.5 cursor-pointer ${
                authMethod === 'google'
                  ? 'bg-green-100 text-green-900 border-green-400 font-bold'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
              }`}
            >
              <span>Google</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchMethod('mobile')}
              className={`py-2 rounded-lg border flex items-center justify-center gap-1.5 cursor-pointer ${
                authMethod === 'mobile'
                  ? 'bg-green-100 text-green-900 border-green-400 font-bold'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Mobile OTP</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchMethod('email')}
              className={`py-2 rounded-lg border flex items-center justify-center gap-1.5 cursor-pointer ${
                authMethod === 'email'
                  ? 'bg-green-100 text-green-900 border-green-400 font-bold'
                  : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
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
              {/* METHOD 1: Real Google OAuth Only (no unverified typed-email bypass) */}
              {authMethod === 'google' && (
                <div className="space-y-4">
                  <div className="text-center space-y-1">
                    <div className="w-11 h-11 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto">
                      <GoogleLogo className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">Sign In with Google</h3>
                    <p className="text-[11px] text-slate-500">
                      Authenticates strictly against your real Google account via Google OAuth
                    </p>
                  </div>

                  {/* Verified Google Accounts List */}
                  {savedGoogleAccounts.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-600">Verified Google Accounts</div>
                      {savedGoogleAccounts.map((acc) => (
                        <button
                          key={acc.email}
                          type="button"
                          onClick={() => handlePickVerifiedGoogleAccount(acc)}
                          className="w-full p-2.5 rounded-lg bg-white hover:bg-green-50 border border-slate-200 hover:border-green-400 flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {acc.avatar ? (
                              <img src={acc.avatar} alt={acc.name} className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-green-100 border border-green-300 text-green-900 font-bold text-xs flex items-center justify-center shrink-0">
                                {(acc.name || acc.email)[0].toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">{acc.name}</div>
                              <div className="text-[11px] text-slate-500 font-mono truncate">{acc.email}</div>
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-green-800 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isGoogleLoading}
                    onClick={handleRealGoogleSignIn}
                    className="w-full py-2.5 bg-green-100 hover:bg-green-200 disabled:opacity-50 text-green-900 border border-green-400 font-bold rounded-lg text-xs flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <GoogleLogo className="w-4 h-4" />
                    <span>{isGoogleLoading ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
                  </button>

                  {googleError && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] font-semibold flex items-start gap-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{googleError}</span>
                    </div>
                  )}

                  {/* Google OAuth Web Client ID Configuration */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowOAuthSetup(!showOAuthSetup)}
                      className="text-[11px] text-slate-600 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer font-medium"
                    >
                      <Settings2 className="w-3.5 h-3.5" />
                      <span>
                        {googleClientId
                          ? 'Google OAuth Client ID connected (change)'
                          : 'Configure Google OAuth Client ID (required for Google popup)'}
                      </span>
                    </button>

                    {showOAuthSetup && (
                      <form onSubmit={handleSaveOAuthClientId} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          To verify real Gmail / Google accounts cleanly without accepting fake addresses, Google requires a <b>Google Cloud OAuth 2.0 Web Client ID</b> with <code className="font-mono bg-white px-1 border border-slate-200 rounded">{window.location.origin}</code> added to Authorized JavaScript Origins.
                        </p>
                        <input
                          type="text"
                          value={clientIdDraft}
                          onChange={(e) => {
                            setClientIdDraft(e.target.value);
                            if (googleError) setGoogleError('');
                          }}
                          placeholder="123456789-abc.apps.googleusercontent.com"
                          className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded text-[11px] font-mono text-slate-900 outline-none focus:border-green-500"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="submit"
                            className="px-3 py-1.5 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 rounded text-[11px] font-semibold cursor-pointer"
                          >
                            Save Client ID
                          </button>
                          {googleClientId && (
                            <button
                              type="button"
                              onClick={() => {
                                setClientIdDraft('');
                                saveGoogleClientId('');
                                setGoogleClientId('');
                              }}
                              className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-300 rounded text-[11px] cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {/* METHOD 2: Mobile Number OTP */}
              {authMethod === 'mobile' && (
                <div className="space-y-4">
                  {!otpSent ? (
                    <form onSubmit={handleSendMobileOtp} className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Mobile Number
                        </label>
                        <div className="flex gap-2">
                          <div className="flex items-center gap-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 shrink-0">
                            <span>+91</span>
                          </div>
                          <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="Enter 10-digit number"
                            className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:outline-none focus:border-green-500 tracking-wider"
                            autoFocus
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Email Address <span className="text-slate-400 font-normal">(optional)</span>
                        </label>
                        <input
                          type="email"
                          value={otpEmail}
                          onChange={(e) => setOtpEmail(e.target.value)}
                          placeholder="e.g. yourname@gmail.com"
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-sans text-slate-900 focus:outline-none focus:border-green-500"
                        />
                        {mobileError && <p className="text-[11px] text-red-600 mt-1 font-semibold">{mobileError}</p>}
                      </div>

                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                        <ShieldCheck className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                        <span>Local demo OTP login for this device. No external SMS carrier verification is performed.</span>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Generate OTP</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyMobileOtp} className="space-y-3">
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-900 font-bold mb-1">
                          <CheckCircle2 className="w-4 h-4 text-green-700" />
                          <span>OTP Prepared</span>
                        </div>
                        <p className="text-[11px] text-slate-700">
                          Prepared for <b className="text-slate-900 font-mono">+91 {phoneNumber.slice(0, 2)}••••••{phoneNumber.slice(-2)}</b>
                          {otpEmail ? <span> (<b className="text-slate-900">{otpEmail}</b>)</span> : ''}.
                        </p>
                      </div>

                      <div className="flex gap-2">
                        <a
                          href={`https://api.whatsapp.com/send?phone=91${phoneNumber}&text=Your%20PIVOT%20Lab%20OTP%20Code%20is:%20${generatedOtp}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-1.5 px-2 bg-green-100 hover:bg-green-200 text-green-900 border border-green-300 rounded-lg text-[10px] font-bold text-center flex items-center justify-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-green-800" />
                          <span>Open in WhatsApp</span>
                        </a>
                        <a
                          href={`sms:+91${phoneNumber}?body=Your%20PIVOT%20Lab%20OTP%20Code%20is:%20${generatedOtp}`}
                          className="flex-1 py-1.5 px-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-lg text-[10px] font-bold text-center flex items-center justify-center gap-1"
                        >
                          <Smartphone className="w-3 h-3 text-slate-600" />
                          <span>Open Phone SMS</span>
                        </a>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Enter 6-Digit Code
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
                              className="w-11 h-11 text-center text-lg font-mono font-bold bg-white border border-slate-300 focus:border-green-500 rounded-lg text-slate-900 outline-none"
                            />
                          ))}
                        </div>
                      </div>

                      {mobileError && <p className="text-[11px] text-red-600 font-semibold">{mobileError}</p>}

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer mt-2"
                      >
                        <CheckCircle2 className="w-4 h-4 text-green-800" />
                        <span>Sign In</span>
                      </button>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <button
                          type="button"
                          onClick={() => setOtpSent(false)}
                          className="text-slate-600 hover:text-slate-900 underline cursor-pointer"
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
                              new Notification('PIVOT Lab Passcode', {
                                body: `Your One-Time Passcode is: ${newCode}. Valid for 10 minutes.`,
                              });
                            }
                          }}
                          className="text-slate-600 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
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
                <form onSubmit={handleEmailAuth} noValidate className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (emailError) setEmailError('');
                        }}
                        placeholder="you@domain.com"
                        className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-green-500 font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (emailError) setEmailError('');
                        }}
                        placeholder="Enter password"
                        className="w-full pl-9 pr-9 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-green-500"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {emailError && (
                    <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] space-y-1.5">
                      <div className="font-semibold flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{emailError}</span>
                      </div>
                      {emailErrorCode === 'NOT_FOUND' && (
                        <button
                          type="button"
                          onClick={switchToSignupWithEmail}
                          className="text-green-900 font-bold underline cursor-pointer"
                        >
                          Create local account with {normalizeEmail(email)} →
                        </button>
                      )}
                      {emailErrorCode === 'GOOGLE_ONLY' && (
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleSwitchMethod('google')}
                            className="text-green-900 font-bold underline cursor-pointer"
                          >
                            Go to Google Sign-In →
                          </button>
                          <button
                            type="button"
                            onClick={switchToSignupWithEmail}
                            className="text-slate-700 font-semibold underline cursor-pointer"
                          >
                            Set a password
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Sign In with Email</span>
                  </button>
                </form>
              )}
            </>
          )}

          {/* ────── MODE: SIGN UP (LOCAL USER) ────── */}
          {mode === 'signup' && (
            <form onSubmit={handleSignupSubmit} noValidate className="space-y-3">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
                Accounts created here are stored locally in this browser (no external email inbox verification is sent).
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={signupName}
                    onChange={(e) => {
                      setSignupName(e.target.value);
                      if (signupError) setSignupError('');
                    }}
                    placeholder="e.g. Priya Sharma"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-green-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email or Mobile Number</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={signupEmailOrPhone}
                    onChange={(e) => {
                      setSignupEmailOrPhone(e.target.value);
                      if (signupError) setSignupError('');
                    }}
                    placeholder="priya@gmail.com or 9876543210"
                    className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-green-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Create Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={signupPassword}
                    onChange={(e) => {
                      setSignupPassword(e.target.value);
                      if (signupError) setSignupError('');
                    }}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-9 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-green-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role / Specialization</label>
                <select
                  value={signupRole}
                  onChange={(e) => setSignupRole(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 outline-none cursor-pointer"
                >
                  <option value="Electronics Student">Electronics Student</option>
                  <option value="Embedded Systems Engineer">Embedded Systems Engineer</option>
                  <option value="Hardware Maker / Innovator">Hardware Maker / Innovator</option>
                  <option value="Lab Researcher / Faculty">Lab Researcher / Faculty</option>
                </select>
              </div>

              {signupError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] space-y-1.5">
                  <div className="font-semibold flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{signupError}</span>
                  </div>
                  {signupErrorCode === 'ACCOUNT_EXISTS' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(normalizeEmail(signupEmailOrPhone));
                        handleSwitchMethod('email');
                        handleSwitchMode('signin');
                      }}
                      className="text-green-900 font-bold underline cursor-pointer"
                    >
                      Go to Email Sign In →
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer mt-3"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Account &amp; Start Building</span>
              </button>
            </form>
          )}
        </div>

        {/* Modal Switcher Footer */}
        <div className="p-3.5 bg-slate-50 border-t border-slate-200 text-center text-xs text-slate-600 flex items-center justify-center gap-2">
          {mode === 'signin' ? (
            <div>
              <span>Don't have an account? </span>
              <button
                type="button"
                onClick={() => handleSwitchMode('signup')}
                className="text-green-800 font-bold underline hover:text-green-950 ml-1 cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          ) : (
            <div>
              <span>Already have an account? </span>
              <button
                type="button"
                onClick={() => handleSwitchMode('signin')}
                className="text-green-800 font-bold underline hover:text-green-950 ml-1 cursor-pointer"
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
