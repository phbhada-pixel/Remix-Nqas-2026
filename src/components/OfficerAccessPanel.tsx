import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Save,
  ShieldCheck,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { DepartmentId } from '../data/nqasData';
import { NQAS_DEPARTMENTS } from '../data/departmentsData';
import {
  AuthUserSession,
  OfficerAccountSummary,
  changeOwnPassword,
  updateOfficerAccount,
} from '../utils/authClient';

interface OfficerAccessPanelProps {
  officers: OfficerAccountSummary[];
  onOfficerUpdated: (updated: OfficerAccountSummary) => void;
}

export const OfficerAccessPanel: React.FC<OfficerAccessPanelProps> = ({
  officers,
  onOfficerUpdated,
}) => {
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        officerName: string;
        designation: string;
        active: boolean;
        newPassword: string;
      }
    >
  >(() => {
    const map: Record<
      string,
      { officerName: string; designation: string; active: boolean; newPassword: string }
    > = {};
    for (const o of officers) {
      map[o.departmentId] = {
        officerName: o.officerName,
        designation: o.designation,
        active: o.active,
        newPassword: '',
      };
    }
    return map;
  });

  const [showPasswords, setShowPasswords] = useState<boolean>(false);
  const [savingDept, setSavingDept] = useState<DepartmentId | null>(null);
  const [statusByDept, setStatusByDept] = useState<
    Record<string, { type: 'success' | 'error'; message: string }>
  >({});

  const getDraft = (o: OfficerAccountSummary) =>
    drafts[o.departmentId] || {
      officerName: o.officerName,
      designation: o.designation,
      active: o.active,
      newPassword: '',
    };

  const handleSave = async (officer: OfficerAccountSummary) => {
    const draft = getDraft(officer);
    if (draft.newPassword && draft.newPassword.length < 4) {
      setStatusByDept((prev) => ({
        ...prev,
        [officer.departmentId]: {
          type: 'error',
          message: 'पासवर्ड किमान 4 अक्षरांचा असावा (Min 4 chars).',
        },
      }));
      return;
    }

    setSavingDept(officer.departmentId);
    setStatusByDept((prev) => {
      const next = { ...prev };
      delete next[officer.departmentId];
      return next;
    });

    try {
      const updated = await updateOfficerAccount(officer.departmentId, {
        officerName: draft.officerName.trim(),
        designation: draft.designation.trim(),
        active: draft.active,
        newPassword: draft.newPassword || undefined,
      });
      onOfficerUpdated(updated);
      setDrafts((prev) => ({
        ...prev,
        [officer.departmentId]: {
          officerName: updated.officerName,
          designation: updated.designation,
          active: updated.active,
          newPassword: '',
        },
      }));
      setStatusByDept((prev) => ({
        ...prev,
        [officer.departmentId]: {
          type: 'success',
          message: draft.newPassword
            ? 'अधिकारी माहिती व नवीन पासवर्ड सुरक्षितपणे जतन झाले.'
            : 'अधिकारी माहिती जतन झाली.',
        },
      }));
    } catch (err) {
      setStatusByDept((prev) => ({
        ...prev,
        [officer.departmentId]: {
          type: 'error',
          message: err instanceof Error ? err.message : 'Save failed.',
        },
      }));
    } finally {
      setSavingDept(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            MO I/C Access Control · Strict Department Isolation
          </p>
          <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">
            विभाग अधिकारी लॉगिन आणि पासवर्ड व्यवस्थापन (Officer Access Control)
          </h2>
          <p className="text-xs md:text-sm text-slate-600 mt-1">
            प्रत्येक विभागाच्या अधिकाऱ्यासाठी स्वतंत्र पासवर्ड सेट करा. विभाग अधिकाऱ्याला फक्त स्वतःचाच विभाग दिसतो व इतर विभागांवर कोणताही अ‍ॅक्सेस नसतो.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPasswords((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
        >
          {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          <span>{showPasswords ? 'Hide New Passwords' : 'Show New Passwords'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {officers.map((officer) => {
          const deptDef = NQAS_DEPARTMENTS.find((d) => d.id === officer.departmentId)!;
          const draft = getDraft(officer);
          const feedback = statusByDept[officer.departmentId];
          const isSaving = savingDept === officer.departmentId;

          return (
            <div
              key={officer.departmentId}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">{deptDef.name}</h3>
                    <span className="font-mono text-[11px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                      Login ID: {officer.username}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{deptDef.marathiName}</p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-md border ${
                    officer.hasPassword && officer.active
                      ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                      : !officer.active
                      ? 'text-red-800 bg-red-50 border-red-200'
                      : 'text-amber-800 bg-amber-50 border-amber-200'
                  }`}
                >
                  {officer.hasPassword && officer.active ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Active</span>
                    </>
                  ) : !officer.active ? (
                    <>
                      <UserX className="w-3.5 h-3.5" />
                      <span>Disabled</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Password Not Set</span>
                    </>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    अधिकारी नाव (Officer Name)
                  </label>
                  <input
                    type="text"
                    value={draft.officerName}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [officer.departmentId]: { ...draft, officerName: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    पदनाम (Designation)
                  </label>
                  <input
                    type="text"
                    value={draft.designation}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [officer.departmentId]: { ...draft, designation: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {officer.hasPassword
                      ? 'नवीन पासवर्ड सेट/रिसेट करा (Optional)'
                      : 'पासवर्ड सेट करा (किमान 4 अक्षरे)'}
                  </label>
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={draft.newPassword}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [officer.departmentId]: { ...draft, newPassword: e.target.value },
                      }))
                    }
                    placeholder={officer.hasPassword ? 'बदलायचा असल्यासच टाका' : 'नवीन पासवर्ड प्रविष्ट करा'}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 pb-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [officer.departmentId]: { ...draft, active: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  <span>लॉगिन सुरू ठेवा (Login Enabled)</span>
                </label>
              </div>

              {feedback && (
                <div
                  className={`flex items-center gap-2 p-2.5 rounded-lg text-xs font-semibold border ${
                    feedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500">
                  {officer.updatedAt
                    ? `Updated: ${new Date(officer.updatedAt).toLocaleDateString('en-IN')}`
                    : 'Not configured yet'}
                </span>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSave(officer)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'जतन करा (Save)'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-slate-900 text-slate-100 rounded-xl p-4 flex items-start gap-3 text-xs">
        <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          पासवर्ड बदलल्यास किंवा लॉगिन बंद (Disable) केल्यास संबंधित अधिकाऱ्याचे जुने सेशन तात्काळ रद्द केले जाते. प्रत्येक अधिकाऱ्याने लॉगिन केल्यानंतर स्वतःचा पासवर्ड <strong>Change Password</strong> मधून कधीही बदलता येतो.
        </p>
      </div>
    </div>
  );
};

interface ChangePasswordModalProps {
  isOpen: boolean;
  user: AuthUserSession;
  onClose: () => void;
  onPasswordChanged: (updatedUser: AuthUserSession) => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  isOpen,
  user,
  onClose,
  onPasswordChanged,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (newPassword.length < 4) {
      setErrorMsg('नवीन पासवर्ड किमान 4 अक्षरांचा असावा.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('नवीन पासवर्ड आणि Confirm पासवर्ड जुळत नाहीत.');
      return;
    }

    setSaving(true);
    try {
      const res = await changeOwnPassword(currentPassword, newPassword);
      onPasswordChanged(res.user);
      setSuccessMsg('तुमचा पासवर्ड यशस्वीरित्या बदलला आहे.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to change password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-blue-700" />
            <div>
              <h2 id="change-password-modal-title" className="text-sm font-extrabold text-slate-900">
                पासवर्ड बदला (Change Password)
              </h2>
              <p className="text-[11px] text-slate-600">
                {user.officerName} · ID: <span className="font-mono">{user.username}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Change Password Modal"
            className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              सध्याचा पासवर्ड (Current Password)
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              नवीन पासवर्ड (New Password)
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              minLength={4}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Confirm नवीन पासवर्ड
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              required
              minLength={4}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showPwd}
              onChange={(e) => setShowPwd(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>पासवर्ड दाखवा (Show Passwords)</span>
          </label>

          {errorMsg && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
            >
              बंद करा
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{saving ? 'Updating...' : 'पासवर्ड बदला'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
