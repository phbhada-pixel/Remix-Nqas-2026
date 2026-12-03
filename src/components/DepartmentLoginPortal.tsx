import React, { useState } from 'react';
import {
  Building2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { DepartmentId } from '../data/nqasData';
import { DEPARTMENT_IDS, NQAS_DEPARTMENTS } from '../data/departmentsData';
import {
  AuthStatusResponse,
  AuthUserSession,
  InitialSetupPayload,
  loginWithPassword,
  submitInitialSetup,
} from '../utils/authClient';

interface DepartmentLoginPortalProps {
  authStatus: AuthStatusResponse;
  onAuthenticated: (user: AuthUserSession) => void;
}

export const DepartmentLoginPortal: React.FC<DepartmentLoginPortalProps> = ({
  authStatus,
  onAuthenticated,
}) => {
  // Login state
  const [selectedAccount, setSelectedAccount] = useState<'admin' | DepartmentId>('admin');
  const [username, setUsername] = useState<string>('admin');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // First-run setup state
  const [adminName, setAdminName] = useState<string>('Medical Officer I/C (PHC Bhada)');
  const [adminDesignation, setAdminDesignation] = useState<string>('MO I/C · NQAS Nodal Admin');
  const [setupAdminPassword, setSetupAdminPassword] = useState<string>('');
  const [setupConfirmPassword, setSetupConfirmPassword] = useState<string>('');
  const [showSetupPasswords, setShowSetupPasswords] = useState<boolean>(false);
  const [officerDrafts, setOfficerDrafts] = useState<
    Record<DepartmentId, { officerName: string; password: string }>
  >(() => {
    const init = {} as Record<DepartmentId, { officerName: string; password: string }>;
    for (const dept of NQAS_DEPARTMENTS) {
      init[dept.id] = {
        officerName: dept.defaultOfficerName,
        password: '',
      };
    }
    return init;
  });

  const handleSelectRoleCard = (account: 'admin' | DepartmentId) => {
    setSelectedAccount(account);
    setUsername(account);
    setPassword('');
    setErrorMsg(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!username.trim() || !password) {
      setErrorMsg('कृपया युजरनेम आणि पासवर्ड प्रविष्ट करा.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await loginWithPassword(username, password);
      onAuthenticated(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (setupAdminPassword.length < 4) {
      setErrorMsg('MO I/C Admin पासवर्ड किमान 4 अक्षरांचा असावा (Min 4 characters).');
      return;
    }
    if (setupAdminPassword !== setupConfirmPassword) {
      setErrorMsg('Admin पासवर्ड आणि Confirm पासवर्ड जुळत नाहीत.');
      return;
    }

    const officersPayload: InitialSetupPayload['officers'] = {};
    for (const deptId of DEPARTMENT_IDS) {
      const draft = officerDrafts[deptId];
      if (draft.password && draft.password.length < 4) {
        setErrorMsg(
          `${deptId.toUpperCase()} विभागाचा पासवर्ड किमान 4 अक्षरांचा असावा किंवा रिकामा ठेवा.`
        );
        return;
      }
      officersPayload[deptId] = {
        officerName: draft.officerName.trim(),
        password: draft.password || undefined,
      };
    }

    setSubmitting(true);
    try {
      const res = await submitInitialSetup({
        adminName: adminName.trim(),
        adminDesignation: adminDesignation.trim(),
        adminPassword: setupAdminPassword,
        officers: officersPayload,
      });
      onAuthenticated(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (authStatus.needsSetup) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between">
        <header className="bg-white border-b border-slate-200 px-4 md:px-8 py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-base md:text-lg font-extrabold text-slate-900 tracking-tight">
                  PHC Bhada · NQAS 2026 Integrated 6-Department Portal
                </h1>
                <p className="text-xs text-slate-600">
                  प्राथमिक आरोग्य केंद्र भादा — प्रथमच प्रशासक सेटअप (First-Run Admin Setup)
                </p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-md">
              <ShieldCheck className="w-4 h-4" />
              <span>Strict Department Isolation</span>
            </span>
          </div>
        </header>

        <main className="flex-1 px-4 md:px-8 py-8">
          <form onSubmit={handleSetupSubmit} className="max-w-5xl mx-auto space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    1. MO I/C (Super Admin) पासवर्ड तयार करा
                  </h2>
                  <p className="text-xs md:text-sm text-slate-600 mt-1">
                    संपूर्ण PHC Score Card पाहण्यासाठी व ६ विभागांच्या अधिकाऱ्यांचे लॉगिन पासवर्ड व्यवस्थापित करण्यासाठी मुख्य Admin पासवर्ड सेट करा.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSetupPasswords((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-md cursor-pointer"
                >
                  {showSetupPasswords ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showSetupPasswords ? 'Hide Passwords' : 'Show Passwords'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    MO I/C Admin नाव (Officer Name)
                  </label>
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="Dr. Medical Officer I/C"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    पदनाम (Designation)
                  </label>
                  <input
                    type="text"
                    value={adminDesignation}
                    onChange={(e) => setAdminDesignation(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="MO I/C · NQAS Nodal Admin"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Admin पासवर्ड (Login ID: <span className="font-mono text-blue-700">admin</span>) *
                  </label>
                  <input
                    type={showSetupPasswords ? 'text' : 'password'}
                    required
                    minLength={4}
                    value={setupAdminPassword}
                    onChange={(e) => setSetupAdminPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="किमान 4 अक्षरे प्रविष्ट करा"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Confirm Admin पासवर्ड *
                  </label>
                  <input
                    type={showSetupPasswords ? 'text' : 'password'}
                    required
                    minLength={4}
                    value={setupConfirmPassword}
                    onChange={(e) => setSetupConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="पासवर्ड पुन्हा टाका"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div className="pb-4 border-b border-slate-200">
                <h2 className="text-lg font-extrabold text-slate-900">
                  2. ६ विभाग प्रमुखांचे स्वतंत्र पासवर्ड (Optional — तुम्ही नंतरही सेट करू शकता)
                </h2>
                <p className="text-xs md:text-sm text-slate-600 mt-1">
                  प्रत्येक विभागाचा अधिकारी फक्त स्वतःच्याच विभागातील चेकलिस्ट, मिसल कव्हर व पुराव्यांवर काम करू शकेल. इतर विभागाचा डेटा त्यांना दिसणार नाही.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
                {NQAS_DEPARTMENTS.map((dept) => (
                  <div
                    key={dept.id}
                    className="border border-slate-200 rounded-lg p-4 bg-slate-50/70 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">{dept.shortName}</p>
                        <p className="text-[11px] text-slate-600">{dept.marathiName}</p>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded">
                        ID: {dept.id}
                      </span>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        विभाग अधिकारी नाव
                      </label>
                      <input
                        type="text"
                        value={officerDrafts[dept.id].officerName}
                        onChange={(e) =>
                          setOfficerDrafts((prev) => ({
                            ...prev,
                            [dept.id]: { ...prev[dept.id], officerName: e.target.value },
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        विभाग पासवर्ड (Optional)
                      </label>
                      <input
                        type={showSetupPasswords ? 'text' : 'password'}
                        value={officerDrafts[dept.id].password}
                        onChange={(e) =>
                          setOfficerDrafts((prev) => ({
                            ...prev,
                            [dept.id]: { ...prev[dept.id], password: e.target.value },
                          }))
                        }
                        placeholder="किमान 4 अक्षरे (किंवा रिकामे)"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {errorMsg && (
                <div className="mt-5 flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
                <p className="text-xs text-slate-600">
                  सर्व पासवर्ड सर्व्हरवर सुरक्षित एन्क्रिप्टेड हॅश स्वरूपात जतन केले जातात.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {submitting ? 'सेटअप जतन होत आहे...' : 'सेटअप पूर्ण करा आणि लॉगिन करा'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>
        </main>
      </div>
    );
  }

  const selectedDeptInfo =
    selectedAccount === 'admin'
      ? null
      : NQAS_DEPARTMENTS.find((d) => d.id === selectedAccount) || null;
  const isSelectedDeptConfigured =
    selectedAccount === 'admin' ||
    authStatus.configuredDepartments.includes(selectedAccount);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 md:px-8 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base md:text-lg font-extrabold text-slate-900 tracking-tight">
                PHC Bhada · NQAS 2026 Integrated 6-Department Platform
              </h1>
              <p className="text-xs text-slate-600">
                प्राथमिक आरोग्य केंद्र भादा — स्वतंत्र विभाग नियंत्रित NQAS पोर्टल (OPD · IPD · Labour · Lab · NHP · General Admin)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-md">
            <Lock className="w-3.5 h-3.5 text-blue-700" />
            <span>Department Isolation Active</span>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 md:px-8 py-8 flex items-center justify-center">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Role & Department Selector */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 md:p-6 shadow-xs space-y-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                तुमचा विभाग किंवा प्रशासक खाते निवडा (Select Department / Role)
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                प्रत्येक विभाग अधिकाऱ्याला फक्त स्वतःच्याच विभागाचा अ‍ॅक्सेस मिळतो. इतर विभागातील डेटा किंवा फाईल्समध्ये कोणीही हस्तक्षेप करू शकत नाही.
              </p>
            </div>

            {/* MO I/C Admin Card */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Central Supervision (सर्व ६ विभाग नियंत्रण)
              </p>
              <button
                type="button"
                onClick={() => handleSelectRoleCard('admin')}
                className={`w-full text-left p-4 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  selectedAccount === 'admin'
                    ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      selectedAccount === 'admin'
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900">
                      MO I/C · Super Admin (वैद्यकीय अधिकारी प्रमुख)
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Integrated PHC Score Card, 6-Department Audit & Officer Password Control
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-blue-800 bg-white border border-blue-200 px-2.5 py-1 rounded shrink-0">
                  admin
                </span>
              </button>
            </div>

            {/* 6 Department Officer Cards */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                6 Isolated PHC Departments (विभाग अधिकारी लॉगिन)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {NQAS_DEPARTMENTS.map((dept) => {
                  const isSelected = selectedAccount === dept.id;
                  const isConfigured = authStatus.configuredDepartments.includes(dept.id);
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => handleSelectRoleCard(dept.id)}
                      className={`text-left p-3.5 rounded-lg border transition-all cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {dept.shortName}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                          {dept.id}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-700 leading-snug">
                        {dept.marathiName}
                      </p>
                      <div className="flex items-center justify-between pt-1 text-[11px]">
                        <span className="text-slate-500 truncate">{dept.defaultOfficerName}</span>
                        {isConfigured ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="text-amber-700 font-semibold shrink-0">Not Set</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Password Login Form */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900">
                  {selectedAccount === 'admin'
                    ? 'MO I/C Admin लॉगिन'
                    : `${selectedDeptInfo?.shortName} विभाग लॉगिन`}
                </h2>
                <p className="text-xs text-slate-600 truncate">
                  {selectedAccount === 'admin'
                    ? 'PHC Bhada Central NQAS Administration'
                    : selectedDeptInfo?.marathiName}
                </p>
              </div>
            </div>

            {!isSelectedDeptConfigured && (
              <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                या विभागाचा पासवर्ड अद्याप सेट केलेला नाही. कृपया <strong>MO I/C (admin)</strong> म्हणून लॉगिन करून <strong>Officer Access</strong> मधून या विभागाचा पासवर्ड सेट करा.
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="nqas-login-username"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  विभाग / युजरनेम (Username ID)
                </label>
                <input
                  id="nqas-login-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  placeholder="admin / opd / ipd / labour / laboratory / nhp / general"
                />
              </div>

              <div>
                <label
                  htmlFor="nqas-login-password"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  पासवर्ड (Password)
                </label>
                <div className="relative">
                  <input
                    id="nqas-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="तुमचा पासवर्ड प्रविष्ट करा"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>{submitting ? 'तपासणी सुरू आहे...' : 'लॉगिन करा (Sign In)'}</span>
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2 text-slate-800 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>विभाग सुरक्षितता नियम (Department Isolation)</span>
              </div>
              <p className="leading-relaxed">
                प्रत्येक अधिकाऱ्याचे सेशन सर्व्हरद्वारे प्रमाणित केले जाते. विभाग अधिकारी इतर विभागातील फाईल्स अपलोड, पाहू, संपादित किंवा डिलीट करू शकत नाहीत.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
