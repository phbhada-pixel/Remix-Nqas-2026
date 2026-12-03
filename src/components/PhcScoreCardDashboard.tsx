import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Filter,
  Search,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DepartmentId, EvidenceFile, NqasMisalRecord } from '../data/nqasData';
import { NQAS_DEPARTMENTS, computePhcScoreCard } from '../data/departmentsData';
import { OfficerAccountSummary } from '../utils/authClient';

interface PhcScoreCardDashboardProps {
  recordsByDept: Record<DepartmentId, NqasMisalRecord[]>;
  filesByPoint: Record<string, EvidenceFile[]>;
  pointNotes: Record<string, string>;
  officers: OfficerAccountSummary[];
  onOpenDepartment: (deptId: DepartmentId) => void;
  onOpenOfficerPanel: () => void;
}

const SCORE_COLORS = ['#1d4ed8', '#0f766e', '#be123c', '#7e22ce', '#047857', '#b45309'];

export const PhcScoreCardDashboard: React.FC<PhcScoreCardDashboardProps> = ({
  recordsByDept,
  filesByPoint,
  pointNotes,
  officers,
  onOpenDepartment,
  onOpenOfficerPanel,
}) => {
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string>('ALL');
  const [standardSearch, setStandardSearch] = useState<string>('');

  const scoreCard = useMemo(
    () => computePhcScoreCard(filesByPoint, pointNotes, recordsByDept),
    [filesByPoint, pointNotes, recordsByDept]
  );

  const officerByDept = useMemo(() => {
    const map = new Map<DepartmentId, OfficerAccountSummary>();
    for (const o of officers) map.set(o.departmentId, o);
    return map;
  }, [officers]);

  const deptChartData = useMemo(
    () =>
      scoreCard.byDepartment.map((d) => ({
        name: d.shortName,
        score: d.scorePercentage,
        completed: d.completedPoints,
        total: d.totalPoints,
      })),
    [scoreCard.byDepartment]
  );

  const areaChartData = useMemo(
    () =>
      scoreCard.byArea.map((a) => ({
        name: `Area ${a.areaCode}`,
        fullTitle: a.title,
        score: a.scorePercentage,
        completed: a.completedPoints,
        total: a.totalPoints,
      })),
    [scoreCard.byArea]
  );

  const filteredStandards = useMemo(() => {
    const q = standardSearch.trim().toLowerCase();
    return scoreCard.byStandard.filter((st) => {
      if (selectedAreaFilter !== 'ALL' && st.areaCode !== selectedAreaFilter) {
        return false;
      }
      if (!q) return true;
      return (
        st.code.toLowerCase().includes(q) ||
        st.title.toLowerCase().includes(q) ||
        st.areaTitle.toLowerCase().includes(q)
      );
    });
  }, [scoreCard.byStandard, selectedAreaFilter, standardSearch]);

  const configuredOfficersCount = useMemo(
    () => officers.filter((o) => o.hasPassword && o.active).length,
    [officers]
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 md:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            PHC Toolkit Integrated Assessment · NQAS 2026
          </p>
          <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 mt-0.5 tracking-tight">
            PHC Score Card — प्राथमिक आरोग्य केंद्र भादा (सर्व ६ विभाग एकत्रित)
          </h2>
          <p className="text-xs md:text-sm text-slate-600 mt-1">
            OPD, IPD / Indoor, Labour Room, Laboratory, National Health Programme (NHP), आणि General Admin यांचा थेट एकत्रित स्कोअर.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenOfficerPanel}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
        >
          <Users className="w-4 h-4" />
          <span>विभाग अधिकारी व पासवर्ड नियंत्रण ({configuredOfficersCount}/6)</span>
        </button>
      </div>

      {/* Top 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Overall PHC Score</span>
            <Award className="w-4 h-4 text-blue-700" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {scoreCard.overallPhcScore}%
          </p>
          <p className="text-xs text-slate-600 mt-1">NQAS Target: 70%+ Certification</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Checkpoints Completed</span>
            <ClipboardCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {scoreCard.completedPoints}
            <span className="text-base font-semibold text-slate-500">
              {' '}
              / {scoreCard.totalPoints}
            </span>
          </p>
          <p className="text-xs text-slate-600 mt-1">Across all 6 PHC departments</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Evidence Files Synced</span>
            <FileText className="w-4 h-4 text-indigo-700" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {scoreCard.totalUploadedFiles}
          </p>
          <p className="text-xs text-slate-600 mt-1">PDF & Photo proofs in Drive</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Officer Logins Ready</span>
            <CheckCircle2 className="w-4 h-4 text-teal-700" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2 tabular-nums">
            {configuredOfficersCount}
            <span className="text-base font-semibold text-slate-500"> / 6</span>
          </p>
          <p className="text-xs text-slate-600 mt-1">Strictly isolated per department</p>
        </div>
      </div>

      {/* 6 Department Score Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">
            विभागनिहाय स्कोअर (6 Department Scores)
          </h3>
          <span className="text-xs text-slate-500">
            कोणत्याही विभागावर क्लिक करून त्या विभागाचे चेकलिस्ट व मिसल कव्हर पहा
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scoreCard.byDepartment.map((deptScore) => {
            const def = NQAS_DEPARTMENTS.find((d) => d.id === deptScore.departmentId)!;
            const officer = officerByDept.get(deptScore.departmentId);
            return (
              <div
                key={deptScore.departmentId}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4 hover:border-blue-300 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-slate-900">{def.name}</h4>
                      <p className="text-xs text-slate-600">{def.marathiName}</p>
                    </div>
                    <span className="text-xl font-extrabold text-blue-800 tabular-nums shrink-0">
                      {deptScore.scorePercentage}%
                    </span>
                  </div>

                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full transition-all"
                      style={{ width: `${deptScore.scorePercentage}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div>
                      <p className="text-slate-500 text-[11px]">Checkpoints</p>
                      <p className="font-bold text-slate-900 tabular-nums">
                        {deptScore.completedPoints}/{deptScore.totalPoints}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[11px]">Records</p>
                      <p className="font-bold text-slate-900 tabular-nums">
                        {deptScore.totalRecords}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-[11px]">Files</p>
                      <p className="font-bold text-slate-900 tabular-nums">
                        {deptScore.uploadedFiles}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 truncate">
                      अधिकारी: {officer?.officerName || def.defaultOfficerName}
                    </p>
                    <p className="text-[11px] font-mono text-slate-600">
                      ID: {def.id} · {officer?.hasPassword ? 'Login Active' : 'Password Pending'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDepartment(deptScore.departmentId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    <span>उघडा</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Charts: Department Comparison & Area of Concern A-H */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-extrabold text-slate-900">
            Department Wise Score Comparison (%)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            PHC Score Card — ६ विभागांची तुलनात्मक प्रगती
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#334155' }} unit="%" />
                <Tooltip
                  formatter={(value: unknown) => [`${value}%`, 'Score']}
                  contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                  {deptChartData.map((_, idx) => (
                    <Cell key={idx} fill={SCORE_COLORS[idx % SCORE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-extrabold text-slate-900">
            Area of Concern Wise Score (Area A – Area H)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            NQAS ८ प्रमुख क्षेत्रांनुसार एकत्रित स्कोअर
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaChartData} margin={{ top: 8, right: 16, left: -12, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#334155' }} unit="%" />
                <Tooltip
                  formatter={(value: unknown) => [`${value}%`, 'Area Score']}
                  contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                />
                <Bar dataKey="score" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 50 Official PHC Standards Table (Standard A1 to H4) */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Standard Wise Score Card (Standard A1 – Standard H4 · {scoreCard.byStandard.length}{' '}
              Standards)
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              PHC Toolkit नुसार सर्व {scoreCard.byStandard.length} NQAS मानकांचा एकत्रित स्कोअर
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={standardSearch}
                onChange={(e) => setStandardSearch(e.target.value)}
                placeholder="Search standard (e.g. A1, Infection)..."
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 w-56"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 border border-slate-300 rounded-lg px-2.5 py-1.5 bg-slate-50">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={selectedAreaFilter}
                onChange={(e) => setSelectedAreaFilter(e.target.value)}
                className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Areas (A–H)</option>
                {scoreCard.byArea.map((a) => (
                  <option key={a.areaCode} value={a.areaCode}>
                    Area {a.areaCode}: {a.title} ({a.scorePercentage}%)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4 w-28">Standard</th>
                <th className="py-3 px-4">Standard Statement (NQAS PHC Toolkit)</th>
                <th className="py-3 px-4 w-28">Area</th>
                <th className="py-3 px-4 w-28 text-right">Checkpoints</th>
                <th className="py-3 px-4 w-24 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredStandards.map((st) => (
                <tr key={st.code} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono font-bold text-blue-800 whitespace-nowrap">
                    Standard {st.code}
                  </td>
                  <td className="py-3 px-4 text-slate-800 leading-relaxed">{st.title}</td>
                  <td className="py-3 px-4 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                    Area {st.areaCode}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                    {st.completedPoints}/{st.totalPoints}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-extrabold tabular-nums text-slate-900">
                    {st.scorePercentage}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
