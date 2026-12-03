import {
  AREAS_OF_CONCERN,
  type DepartmentId,
  type EvidenceFile,
  NQAS_RECORDS_2026,
  type NqasMisalRecord,
  type NqasReferencePoint,
} from './nqasData.ts';
import { formatMarathiAssessmentMethod } from './nqasToolkitMarathiData.ts';

export interface DepartmentDefinition {
  id: DepartmentId;
  code: string;
  shortName: string;
  name: string;
  marathiName: string;
  branchName: string;
  officerUsername: string;
  defaultOfficerName: string;
  defaultDesignation: string;
  marathiDesignation: string;
  summary: string;
}

export const NQAS_DEPARTMENTS: DepartmentDefinition[] = [
  {
    id: 'opd',
    code: 'OPD',
    shortName: 'OPD',
    name: 'Out Patient Department (OPD)',
    marathiName: 'बाह्यरुग्ण विभाग (OPD)',
    branchName: 'बाह्यरुग्ण विभाग (OPD)',
    officerUsername: 'opd',
    defaultOfficerName: 'OPD Nodal Officer',
    defaultDesignation: 'Medical Officer / OPD In-Charge',
    marathiDesignation: 'वैद्यकीय अधिकारी (OPD प्रमुख)',
    summary: 'Registration, consultation, pharmacy dispensing, ANC/PNC clinic, NCD & triage services',
  },
  {
    id: 'ipd',
    code: 'IPD',
    shortName: 'IPD / Indoor',
    name: 'In-Patient Department (IPD / Indoor)',
    marathiName: 'आंतररुग्ण / इनडोअर विभाग (IPD)',
    branchName: 'आंतररुग्ण विभाग (IPD / Indoor)',
    officerUsername: 'ipd',
    defaultOfficerName: 'IPD / Indoor Nodal Officer',
    defaultDesignation: 'Staff Nurse / Indoor Ward In-Charge',
    marathiDesignation: 'परिचारिका / आंतररुग्ण विभाग प्रमुख',
    summary: 'Indoor admissions, ward nursing care, bed occupancy, patient diet, linen & discharge protocols',
  },
  {
    id: 'labour',
    code: 'LR',
    shortName: 'Labour Room',
    name: 'Labour Room & Newborn Care',
    marathiName: 'प्रसूती कक्ष (Labour Room)',
    branchName: 'प्रसूती कक्ष (Labour Room)',
    officerUsername: 'labour',
    defaultOfficerName: 'Labour Room Nodal Officer',
    defaultDesignation: 'LHVs / Staff Nurse (Labour Room I/C)',
    marathiDesignation: 'प्रसूती कक्ष प्रमुख (Labour Room I/C)',
    summary: 'Intranatal care, partograph, AMTSL, NBCC newborn resuscitation, PNC & infection control',
  },
  {
    id: 'laboratory',
    code: 'LAB',
    shortName: 'Laboratory',
    name: 'Laboratory & Diagnostic Services',
    marathiName: 'प्रयोगशाळा विभाग (Laboratory)',
    branchName: 'प्रयोगशाळा विभाग (Laboratory)',
    officerUsername: 'laboratory',
    defaultOfficerName: 'Laboratory Nodal Officer',
    defaultDesignation: 'Laboratory Technician (Lab I/C)',
    marathiDesignation: 'प्रयोगशाळा तंत्रज्ञ (Lab प्रमुख)',
    summary: 'Essential PHC tests, sample collection, EQAS/IQC quality control, calibration & BMW safety',
  },
  {
    id: 'nhp',
    code: 'NHP',
    shortName: 'National Health Program',
    name: 'National Health Programmes (NHP)',
    marathiName: 'राष्ट्रीय आरोग्य कार्यक्रम (NHP)',
    branchName: 'राष्ट्रीय आरोग्य कार्यक्रम (NHP)',
    officerUsername: 'nhp',
    defaultOfficerName: 'NHP Nodal Officer',
    defaultDesignation: 'Health Supervisor / NHP In-Charge',
    marathiDesignation: 'आरोग्य पर्यवेक्षक (NHP प्रमुख)',
    summary: 'NVBDCP, RNTCP/NTEP, NLEP, NACP, NPCB, NMHP, NPHCE, IDSP, RBSK, UIP & NTCP checklists',
  },
  {
    id: 'general',
    code: 'GEN',
    shortName: 'General Admin',
    name: 'General Administration',
    marathiName: 'सामान्य प्रशासन विभाग (General Admin)',
    branchName: 'सामान्य प्रशासन विभाग (General Admin)',
    officerUsername: 'general',
    defaultOfficerName: 'General Admin Nodal Officer',
    defaultDesignation: 'Administrative / Quality Nodal Officer',
    marathiDesignation: 'प्रशासकीय व गुणवत्ता विभाग प्रमुख',
    summary: 'Infrastructure, fire safety, HR & rosters, RKS/VHSNC, finance, statutory licenses & QMS',
  },
];

export const DEPARTMENT_IDS: DepartmentId[] = NQAS_DEPARTMENTS.map((d) => d.id);

export function isValidDepartmentId(val: unknown): val is DepartmentId {
  return typeof val === 'string' && (DEPARTMENT_IDS as string[]).includes(val);
}

export function getDepartmentDefinition(deptId: DepartmentId): DepartmentDefinition {
  return NQAS_DEPARTMENTS.find((d) => d.id === deptId) || NQAS_DEPARTMENTS[4];
}

export interface PhcStandardDefinition {
  code: string; // e.g. 'A1'
  areaCode: string; // 'A'..'H'
  areaTitle: string;
  title: string;
}

/**
 * Official 46 NQAS Standards for PHC (Areas A–H) from the attached PHC_Toolkit_19March20 Score Card.
 */
export const PHC_STANDARDS_A_TO_H: PhcStandardDefinition[] = [
  // Area A
  { code: 'A1', areaCode: 'A', areaTitle: 'Area of Concern - A: Service Provision', title: 'Facility provides primary level curative services' },
  { code: 'A2', areaCode: 'A', areaTitle: 'Area of Concern - A: Service Provision', title: 'The facility provides RMNCHA Services' },
  { code: 'A3', areaCode: 'A', areaTitle: 'Area of Concern - A: Service Provision', title: 'The Facility provides Diagnostic Services, Para-clinical & support services.' },
  { code: 'A4', areaCode: 'A', areaTitle: 'Area of Concern - A: Service Provision', title: 'The facility provides services as mandated in the National Health Programmes /State scheme(s).' },
  // Area B
  { code: 'B1', areaCode: 'B', areaTitle: "Area of Concern - B: Patients' Rights", title: 'The facility provides the information to care seekers, attendants & community about the available services and their modalities' },
  { code: 'B2', areaCode: 'B', areaTitle: "Area of Concern - B: Patients' Rights", title: 'Services are delivered in a manner that is sensitive to gender, religious and cultural needs, and there are no barrier on account of physical, economic, cultural or social status.' },
  { code: 'B3', areaCode: 'B', areaTitle: "Area of Concern - B: Patients' Rights", title: 'The facility maintains privacy, confidentiality & dignity of patient, and has a system for guarding patient related information.' },
  { code: 'B4', areaCode: 'B', areaTitle: "Area of Concern - B: Patients' Rights", title: 'The facility ensures that there are no financial barrier to access, and that there is financial protection given from the cost of hospital services.' },
  // Area C
  { code: 'C1', areaCode: 'C', areaTitle: 'Area of Concern - C: Inputs', title: 'The facility has infrastructure for delivery of assured services, and available infrastructure meets the prevalent norms' },
  { code: 'C2', areaCode: 'C', areaTitle: 'Area of Concern - C: Inputs', title: 'The facility ensures the physical safety including fire safety of the infrastructure.' },
  { code: 'C3', areaCode: 'C', areaTitle: 'Area of Concern - C: Inputs', title: 'The facility has adequate qualified and trained staff, required for providing the assured services to the current case load' },
  { code: 'C4', areaCode: 'C', areaTitle: 'Area of Concern - C: Inputs', title: 'The facility provides drugs and consumables required for assured services.' },
  { code: 'C5', areaCode: 'C', areaTitle: 'Area of Concern - C: Inputs', title: 'The facility has equipment & instruments required for assured list of services.' },
  // Area D
  { code: 'D1', areaCode: 'D', areaTitle: 'Area of Concern - D: Support Services', title: 'The facility has a established Facility Management Program for Maintenance & Upkeep of Equipment & Infrastructure to provide safe & Secure environment to staff & Users' },
  { code: 'D2', areaCode: 'D', areaTitle: 'Area of Concern - D: Support Services', title: 'The facility has defined procedures for storage, inventory management and dispensing of drugs in pharmacy and patient care areas' },
  { code: 'D3', areaCode: 'D', areaTitle: 'Area of Concern - D: Support Services', title: 'The facility ensures availability of diet, linen, water and power backup as per requirement of service delivery & support services norms' },
  { code: 'D4', areaCode: 'D', areaTitle: 'Area of Concern - D: Support Services', title: 'The facility has defined and established procedures for promoting public participation in management of hospital transparency and accountability.' },
  { code: 'D5', areaCode: 'D', areaTitle: 'Area of Concern - D: Support Services', title: 'Hospital has defined and established procedures for Financial Management & monitoring of quality of outsourced services.' },
  { code: 'D6', areaCode: 'D', areaTitle: 'Area of Concern - D: Support Services', title: 'The facility is compliant with all statutory and regulatory requirement imposed by local, state or central government' },
  { code: 'D7', areaCode: 'D', areaTitle: 'Area of Concern - D: Support Services', title: 'Roles & Responsibilities of administrative and clinical staff are determined as per govt. regulations and standards operating procedures.' },
  { code: 'D8', areaCode: 'D', areaTitle: 'Area of Concern - D: Support Services', title: 'Hospital has defined and established procedure for monitoring & reporting of National Health Program as per state specifications' },
  // Area E
  { code: 'E1', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has defined procedures for registration, consultation and admission of patients.' },
  { code: 'E2', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has procedures for continuity of care of patient.' },
  { code: 'E3', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has defined and established procedures for nursing care' },
  { code: 'E4', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has defined & follows procedure for drug administration, and standard treatment guidelines, as defined by the government' },
  { code: 'E5', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: "The facility has defined and established procedures for maintaining, updating of patients' clinical records and their storage" },
  { code: 'E6', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has defined and established procedures for discharge of patient.' },
  { code: 'E7', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has defined and established procedures for Emergency Services and Disaster Management' },
  { code: 'E8', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has defined and established procedures for diagnostic services' },
  { code: 'E9', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has established procedures for Antenatal care as per guidelines' },
  { code: 'E10', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has established procedures for Intranatal care as per guidelines' },
  { code: 'E11', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has established procedures for postnatal care as per guidelines' },
  { code: 'E12', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has established procedures for care of new born, infant and child as per guidelines' },
  { code: 'E13', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility has established procedures for abortion and family planning as per government guidelines and law' },
  { code: 'E14', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility provides Adolescent Reproductive and Sexual Health services as per guidelines' },
  { code: 'E15', areaCode: 'E', areaTitle: 'Area of Concern - E: Clinical Services', title: 'The facility provides National health Programme as per operational/Clinical Guidelines' },
  // Area F
  { code: 'F1', areaCode: 'F', areaTitle: 'Area of Concern - F: Infection Control', title: 'The facility has infection control Programme and procedures in place for prevention and measurement of hospital associated infection' },
  { code: 'F2', areaCode: 'F', areaTitle: 'Area of Concern - F: Infection Control', title: 'The facility has defined and Implemented procedures for ensuring hand hygiene practices and antisepsis' },
  { code: 'F3', areaCode: 'F', areaTitle: 'Area of Concern - F: Infection Control', title: 'The facility ensures availability of material for personal protection, and facility staff follow standard precaution for personal protection.' },
  { code: 'F4', areaCode: 'F', areaTitle: 'Area of Concern - F: Infection Control', title: 'The facility has standard procedures for decontamination, disinfection & sterilization of equipment and instruments' },
  { code: 'F5', areaCode: 'F', areaTitle: 'Area of Concern - F: Infection Control', title: 'Physical layout and environmental control of the patient care areas ensures infection prevention' },
  { code: 'F6', areaCode: 'F', areaTitle: 'Area of Concern - F: Infection Control', title: 'The facility has defined and established procedures for segregation, collection, treatment and disposal of Bio Medical and hazardous Waste.' },
  // Area G
  { code: 'G1', areaCode: 'G', areaTitle: 'Area of Concern - G: Quality Management', title: 'The facility has defined and established organizational framework & Quality policy for Quality Assurance' },
  { code: 'G2', areaCode: 'G', areaTitle: 'Area of Concern - G: Quality Management', title: 'The facility has established system for patient and employee satisfaction' },
  { code: 'G3', areaCode: 'G', areaTitle: 'Area of Concern - G: Quality Management', title: 'The facility have established system for assuring and improving quality of Clinical & support services by internal & external program.' },
  { code: 'G4', areaCode: 'G', areaTitle: 'Area of Concern - G: Quality Management', title: 'The facility has established, documented implemented and maintained Standard Operating Procedures for all key processes and support services.' },
  // Area H
  { code: 'H1', areaCode: 'H', areaTitle: 'Area of Concern - H: Outcomes', title: 'The facility measures Productivity Indicators and ensures compliance with State/National benchmarks' },
  { code: 'H2', areaCode: 'H', areaTitle: 'Area of Concern - H: Outcomes', title: 'The facility measures Efficiency Indicators and ensure to reach State/National Benchmark' },
  { code: 'H3', areaCode: 'H', areaTitle: 'Area of Concern - H: Outcomes', title: 'The facility measures Clinical Care & Safety Indicators and tries to reach State/National benchmark' },
  { code: 'H4', areaCode: 'H', areaTitle: 'Area of Concern - H: Outcomes', title: 'The facility measures Service Quality Indicators and endeavours to reach State/National benchmark' },
];

interface DeptPointSeed {
  description: string;
  marathiCheckpoint: string;
  assessmentMethod: string;
  meansOfVerification: string;
  marathiMeansOfVerification: string;
}

interface DeptRecordSeed {
  meCode: string; // e.g. 'ME A1.1'
  standardCode: string; // e.g. 'A1'
  areaCode: string; // 'A'..'H'
  measurableElement: string;
  marathiMeasurableElement: string;
  points: DeptPointSeed[];
}

function getAreaTitle(areaCode: string): string {
  return (
    AREAS_OF_CONCERN.find((a) => a.code === areaCode)?.title ||
    `Area of Concern - ${areaCode}`
  );
}

function buildDepartmentRecords(
  deptId: DepartmentId,
  seeds: DeptRecordSeed[]
): NqasMisalRecord[] {
  const deptDef = getDepartmentDefinition(deptId);
  let rrCounter = 1;

  return seeds.map((seed, idx) => {
    const recordNo = `${deptDef.code} ${seed.meCode}`;
    const sanitizedRec = recordNo.replace(/\s+/g, '_');
    const areaTitle = getAreaTitle(seed.areaCode);
    const pageNo = idx + 1;

    const points: NqasReferencePoint[] = seed.points.map((pt, ptIdx) => {
      const srNo = ptIdx + 1;
      const rrNo = `${deptDef.code}-${String(rrCounter++).padStart(3, '0')}`;
      return {
        id: `${sanitizedRec}_${srNo}`,
        departmentId: deptId,
        standardCode: seed.standardCode,
        recordNo,
        areaCode: seed.areaCode,
        areaOfConcern: areaTitle,
        measurableElement: seed.measurableElement,
        marathiMeasurableElement: seed.marathiMeasurableElement,
        srNo,
        description: pt.description,
        marathiCheckpoint: pt.marathiCheckpoint,
        assessmentMethod: pt.assessmentMethod,
        marathiAssessmentMethod: formatMarathiAssessmentMethod(pt.assessmentMethod),
        meansOfVerification: pt.meansOfVerification,
        marathiMeansOfVerification: pt.marathiMeansOfVerification,
        rrNo,
        pageNo,
      };
    });

    return {
      recordNo,
      departmentId: deptId,
      standardCode: seed.standardCode,
      areaCode: seed.areaCode,
      subject: areaTitle,
      measurableElement: seed.measurableElement,
      marathiMeasurableElement: seed.marathiMeasurableElement,
      officeName: 'प्राथमिक आरोग्य केंद्र भादा',
      branchName: deptDef.branchName,
      year: '2026',
      department: `${deptDef.marathiName} (PHC Bhada)`,
      fileNo: `NQAS-${deptDef.code}-2026/${String(idx + 1).padStart(2, '0')}`,
      startDate: '01/04/2026',
      endDate: '31/03/2027',
      pageNumbers: [pageNo],
      points,
    };
  });
}

// ============================================================================
// 1. OPD (Out Patient Department) — Official NQAS PHC Checklist (Areas A–H)
// ============================================================================
const OPD_SEEDS: DeptRecordSeed[] = [
  {
    meCode: 'ME A1.1',
    standardCode: 'A1',
    areaCode: 'A',
    measurableElement: 'Facility provides General OPD consultation & primary curative services',
    marathiMeasurableElement: 'बाह्यरुग्ण विभागामार्फत प्राथमिक उपचारात्मक सेवांची उपलब्धता',
    points: [
      {
        description: 'Availability of general OPD consultation for acute & chronic illnesses during defined hours',
        marathiCheckpoint: 'निर्धारित वेळेत सामान्य बाह्यरुग्ण तपासणी व प्राथमिक उपचार सेवा उपलब्ध आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'OPD Register, MO Attendance & Consultation timing board',
        marathiMeansOfVerification: 'OPD नोंदवही, वैद्यकीय अधिकारी हजेरी व बाह्यरुग्ण वेळेचा फलक',
      },
      {
        description: 'Availability of Dressing, Injection and Minor Surgical procedures in OPD',
        marathiCheckpoint: 'बाह्यरुग्ण विभागात ड्रेसिंग, इंजेक्शन व किरकोळ शस्त्रक्रिया सेवा उपलब्ध आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Dressing & Injection Register, Minor OT procedure log',
        marathiMeansOfVerification: 'ड्रेसिंग व इंजेक्शन रजिस्टर, किरकोळ शस्त्रक्रिया नोंदवही',
      },
      {
        description: 'Availability of Emergency & First-Aid triage services during OPD hours',
        marathiCheckpoint: 'OPD दरम्यान तात्काळ प्रथमोपचार व ट्रायज सेवा उपलब्ध आहे का?',
        assessmentMethod: 'OB/SI',
        meansOfVerification: 'Emergency tray availability, OPD Emergency Register',
        marathiMeansOfVerification: 'इमर्जन्सी ट्रे उपलब्धता व तात्काळ रुग्ण नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME A2.1',
    standardCode: 'A2',
    areaCode: 'A',
    measurableElement: 'Facility provides Antenatal, Postnatal, Immunization & Family Planning clinics in OPD',
    marathiMeasurableElement: 'OPD मध्ये गर्भवती तपासणी (ANC), प्रसूतीपश्चात (PNC), लसीकरण व कुटुंब नियोजन सेवा',
    points: [
      {
        description: 'Fixed day ANC clinic (PMSMA / routine ANC) with high-risk pregnancy screening',
        marathiCheckpoint: 'नियमित ANC व PMSMA क्लिनिकद्वारे जोखमीच्या गर्भवती महिलांची तपासणी केली जाते का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'ANC Register, MCP Cards, High-Risk Pregnancy Line List',
        marathiMeansOfVerification: 'ANC रजिस्टर, माता-बाल संरक्षण (MCP) कार्ड व हाय-रिस्क गर्भवती यादी',
      },
      {
        description: 'Availability of Immunization clinic & Child Health (IMNCI) consultation in OPD',
        marathiCheckpoint: 'लसीकरण क्लिनिक व बाल आरोग्य (IMNCI) तपासणी सेवा OPD मध्ये उपलब्ध आहे का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Immunization Register, Cold Chain temperature log, Pediatric OPD entries',
        marathiMeansOfVerification: 'लसीकरण रजिस्टर, कोल्ड चेन तापमान नोंदवही व बालरोग OPD नोंदी',
      },
      {
        description: 'Family planning counselling, IUCD, Antara/Chhaya & oral contraceptives availability',
        marathiCheckpoint: 'कुटुंब नियोजन समुपदेशन व गर्भनिरोधक साधने (IUCD, अंतरा, छाया) उपलब्ध आहेत का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'Family Planning Register, Contraceptive stock register',
        marathiMeansOfVerification: 'कुटुंब नियोजन रजिस्टर व गर्भनिरोधक साठा नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME B1.1',
    standardCode: 'B1',
    areaCode: 'B',
    measurableElement: 'Information about OPD services, timings, user charges & Citizen Charter displayed',
    marathiMeasurableElement: 'OPD सेवा, वेळापत्रक, नागरिक सनद व दिशादर्शक फलकांचे प्रदर्शन',
    points: [
      {
        description: 'Display of bilingual Citizen Charter, OPD timings and available services at registration area',
        marathiCheckpoint: 'नोंदणी कक्षाजवळ मराठी/इंग्रजी नागरिक सनद, OPD वेळापत्रक व सेवांची यादी प्रदर्शित आहे का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'Photo of Citizen Charter, Service List & Directional Signages in Marathi',
        marathiMeansOfVerification: 'नागरिक सनद, उपलब्ध सेवा यादी व मराठी दिशादर्शक फलकांचा फोटो',
      },
      {
        description: 'Display of Essential Drug List (EDL) and free services notice at Pharmacy counter',
        marathiCheckpoint: 'औषध वाटप कक्षाजवळ अत्यावश्यक औषध यादी (EDL) व मोफत सेवा फलक लावला आहे का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'Displayed EDL board & Free Medicine notice at OPD Pharmacy',
        marathiMeansOfVerification: 'औषध कक्षावरील EDL यादी व मोफत औषध फलक',
      },
    ],
  },
  {
    meCode: 'ME B2.1',
    standardCode: 'B2',
    areaCode: 'B',
    measurableElement: 'Barrier-free access, wheelchair/ramp & separate queues for elderly, pregnant & disabled',
    marathiMeasurableElement: 'दिव्यांग, ज्येष्ठ नागरिक व गर्भवती महिलांसाठी अडथळामुक्त प्रवेश व स्वतंत्र रांग',
    points: [
      {
        description: 'Availability of ramp with railings, wheelchair & stretcher at OPD entrance',
        marathiCheckpoint: 'OPD प्रवेशद्वारावर रेलिंगसह रॅम्प, व्हीलचेअर व स्ट्रेचर उपलब्ध आहे का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'Physical verification of ramp, functional wheelchair & stretcher',
        marathiMeansOfVerification: 'रॅम्प, कार्यरत व्हीलचेअर व स्ट्रेचरची प्रत्यक्ष तपासणी व फोटो',
      },
      {
        description: 'Separate queue / priority consultation for senior citizens, pregnant women & differently-abled',
        marathiCheckpoint: 'ज्येष्ठ नागरिक, गर्भवती महिला व दिव्यांग रुग्णांसाठी स्वतंत्र रांग / प्राधान्य सेवा आहे का?',
        assessmentMethod: 'OB/PI',
        meansOfVerification: 'Queue management signage & Patient interview confirmation',
        marathiMeansOfVerification: 'स्वतंत्र रांग सूचना फलक व रुग्ण अभिप्राय नोंद',
      },
    ],
  },
  {
    meCode: 'ME B3.1',
    standardCode: 'B3',
    areaCode: 'B',
    measurableElement: 'Visual & auditory privacy maintained during OPD examination and ANC checkup',
    marathiMeasurableElement: 'OPD व ANC तपासणी दरम्यान रुग्णांची गोपनीयता व सन्मान राखणे',
    points: [
      {
        description: 'Curtains/screens around examination table and presence of female attendant during female examination',
        marathiCheckpoint: 'तपासणी टेबलाभोवती पडदे (स्क्रीन) व महिला तपासणीवेळी महिला कर्मचारी उपस्थित असते का?',
        assessmentMethod: 'OB/PI',
        meansOfVerification: 'Examination screen/curtain in MO room & ANC room, female attendant roster',
        marathiMeansOfVerification: 'तपासणी कक्षातील पडदे व महिला परिचारिका उपस्थिती',
      },
    ],
  },
  {
    meCode: 'ME B4.1',
    standardCode: 'B4',
    areaCode: 'B',
    measurableElement: 'No financial barrier — Free OPD consultation, essential drugs & diagnostics',
    marathiMeasurableElement: 'आर्थिक अडथळा नसणे — मोफत OPD तपासणी, औषधे व निदान सेवा',
    points: [
      {
        description: 'Zero out-of-pocket expenditure for OPD consultation and EDL medicines',
        marathiCheckpoint: 'OPD तपासणी व अत्यावश्यक औषधांसाठी रुग्णांकडून कोणतेही अतिरिक्त शुल्क घेतले जात नाही का?',
        assessmentMethod: 'PI/RR',
        meansOfVerification: 'Prescription audit for outside drug prescription & patient interviews',
        marathiMeansOfVerification: 'प्रिस्क्रिप्शन ऑडिट (बाहेरील औषधे न लिहिणे) व रुग्ण मुलाखत',
      },
    ],
  },
  {
    meCode: 'ME C1.1',
    standardCode: 'C1',
    areaCode: 'C',
    measurableElement: 'Adequate OPD waiting area, seating, drinking water & clean patient toilets',
    marathiMeasurableElement: 'OPD प्रतीक्षालय, आसन व्यवस्था, पिण्याचे पाणी व स्वच्छ शौचालय सुविधा',
    points: [
      {
        description: 'Adequate shaded waiting space with seating, fans, safe drinking water & clean separate toilets',
        marathiCheckpoint: 'पुरेसे प्रतीक्षालय, बसण्याची सोय, पंखे, शुद्ध पिण्याचे पाणी व स्वतंत्र स्वच्छ शौचालये आहेत का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'OPD Waiting area inspection, water purifier check & toilet cleaning log',
        marathiMeansOfVerification: 'प्रतीक्षालय तपासणी, फिल्टर पाणी सुविधा व शौचालय स्वच्छता वेळापत्रक',
      },
    ],
  },
  {
    meCode: 'ME C3.1',
    standardCode: 'C3',
    areaCode: 'C',
    measurableElement: 'Adequate trained Medical Officer, Pharmacist, Staff Nurse & ANM posted in OPD',
    marathiMeasurableElement: 'OPD मध्ये प्रशिक्षित वैद्यकीय अधिकारी, औषध निर्माता व परिचारिकांची उपलब्धता',
    points: [
      {
        description: 'Duty roster & training records of OPD Medical Officer, Pharmacist & Paramedical staff',
        marathiCheckpoint: 'OPD वैद्यकीय अधिकारी, फार्मासिस्ट व कर्मचाऱ्यांचे ड्युटी रोस्टर व प्रशिक्षण नोंदी आहेत का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'Monthly Duty Roster, Training certificates (STG, NCD, Immunization, BMW)',
        marathiMeansOfVerification: 'मासिक ड्युटी रोस्टर व प्रशिक्षण प्रमाणपत्र फाईल',
      },
    ],
  },
  {
    meCode: 'ME C4.1',
    standardCode: 'C4',
    areaCode: 'C',
    measurableElement: 'Availability of Essential Drugs (EDL) & OPD consumables without stock-out',
    marathiMeasurableElement: 'अत्यावश्यक औषध यादीनुसार (EDL) औषधे व उपभोग्य वस्तूंचा पुरेसा साठा',
    points: [
      {
        description: 'Availability of essential OPD drugs as per State EDL & zero stock-out of critical medicines',
        marathiCheckpoint: 'राज्य EDL नुसार सर्व अत्यावश्यक OPD औषधे व ORS, IFA, अँटिबायोटिक्स उपलब्ध आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Pharmacy Stock Register, e-Aushadhi / Drug Store indent & expiry check log',
        marathiMeansOfVerification: 'औषध साठा नोंदवही, ई-औषधी इंडेंट व कालबाह्य (Expiry) तपासणी रजिस्टर',
      },
      {
        description: 'Availability of emergency drugs (Adrenaline, Hydrocortisone, Deriphyllin, IV fluids, Anti-Snake Venom / ARV)',
        marathiCheckpoint: 'तात्काळ औषधे (Adrenaline, Hydrocortisone, ASV, ARV इ.) इमर्जन्सी ट्रेमध्ये उपलब्ध आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'OPD Emergency Drug Tray checklist & daily verification register',
        marathiMeansOfVerification: 'इमर्जन्सी ड्रग ट्रे चेकलिस्ट व दैनंदिन तपासणी नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME C5.1',
    standardCode: 'C5',
    areaCode: 'C',
    measurableElement: 'Functional diagnostic & examination equipment available in OPD',
    marathiMeasurableElement: 'OPD मध्ये कार्यरत तपासणी उपकरणे व साधनांची उपलब्धता',
    points: [
      {
        description: 'Functional BP apparatus, Stethoscope, Thermometer, Weighing scale, Height scale, Torch, Glucometer & Otoscope',
        marathiCheckpoint: 'BP मशीन, स्टेथोस्कोप, थर्मामीटर, वजन/उंची काटा, ग्लुकोमीटर व टॉर्च कार्यरत स्थितीत आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'OPD Equipment Inventory Register & Calibration status sticker',
        marathiMeansOfVerification: 'OPD उपकरण नोंदवही व कॅलिब्रेशन प्रमाणपत्र',
      },
    ],
  },
  {
    meCode: 'ME D2.1',
    standardCode: 'D2',
    areaCode: 'D',
    measurableElement: 'Proper pharmacy storage, FEFO/FIFO dispensing & patient counselling on dosage',
    marathiMeasurableElement: 'औषध साठवणूक, FEFO/FIFO पद्धत व रुग्णांना औषध सेवनाचे समुपदेशन',
    points: [
      {
        description: 'Drugs stored properly off floor, temperature monitored, FEFO/FIFO followed & near-expiry drugs segregated',
        marathiCheckpoint: 'औषधे रॅकवर व्यवस्थित साठवून FEFO/FIFO पद्धत व तापमान नोंद पाळली जाते का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Pharmacy Temperature Register, Near-expiry list & Bin Cards',
        marathiMeansOfVerification: 'फार्मसी तापमान नोंदवही, नियर-एक्सपायरी यादी व बिन कार्ड्स',
      },
      {
        description: 'Clear dosage instructions written/explained on dispensed medicine packets to patients',
        marathiCheckpoint: 'औषध वाटप करताना रुग्णांना औषध घेण्याची वेळ व मात्रा स्पष्ट समजावून सांगितली जाते का?',
        assessmentMethod: 'OB/PI',
        meansOfVerification: 'Direct observation at pharmacy window & patient exit interview',
        marathiMeansOfVerification: 'औषध खिडकीवरील प्रत्यक्ष निरीक्षण व रुग्ण मुलाखत',
      },
    ],
  },
  {
    meCode: 'ME E1.1',
    standardCode: 'E1',
    areaCode: 'E',
    measurableElement: 'Standardized OPD Registration, Unique ID & Complete Prescription Writing',
    marathiMeasurableElement: 'प्रमाणित OPD नोंदणी, युनिक क्रमांक व पूर्ण प्रिस्क्रिप्शन लेखन',
    points: [
      {
        description: 'All OPD patients registered with unique OPD number, demographics & diagnosis recorded',
        marathiCheckpoint: 'सर्व बाह्यरुग्णांची युनिक OPD क्रमांक, पत्ता, वय व आजारासह नोंदणी केली जाते का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'OPD Registration Register / HMIS / ABHA digital registration log',
        marathiMeansOfVerification: 'OPD नोंदणी रजिस्टर / HMIS / ABHA नोंदी',
      },
      {
        description: 'Prescription includes chief complaints, vitals, provisional diagnosis, generic drug names, dose & follow-up advice',
        marathiCheckpoint: 'OPD केस पेपरवर लक्षणे, रक्तदाब/तापमान, निदान, जेनेरिक औषधे, मात्रा व फॉलो-अप सल्ला लिहिला जातो का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Random sample audit of 10 OPD Case Papers / Prescription audit sheet',
        marathiMeansOfVerification: '१० OPD केस पेपरचे नमुना ऑडिट व प्रिस्क्रिप्शन तपासणी पत्रक',
      },
    ],
  },
  {
    meCode: 'ME E4.1',
    standardCode: 'E4',
    areaCode: 'E',
    measurableElement: 'Adherence to Standard Treatment Guidelines (STG) & Rational Drug Use in OPD',
    marathiMeasurableElement: 'मानक उपचार मार्गदर्शक तत्त्वे (STG) व तर्कसंगत औषध वापर',
    points: [
      {
        description: 'Standard Treatment Guidelines (STG) displayed/available at MO desk & followed for common illnesses',
        marathiCheckpoint: 'वैद्यकीय अधिकाऱ्यांच्या टेबलावर मानक उपचार मार्गदर्शिका (STG) उपलब्ध असून तिचे पालन होते का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'STG Manual / Pocket book in OPD & Prescription Audit report',
        marathiMeansOfVerification: 'OPD मधील STG पुस्तिका व प्रिस्क्रिप्शन ऑडिट अहवाल',
      },
    ],
  },
  {
    meCode: 'ME E7.1',
    standardCode: 'E7',
    areaCode: 'E',
    measurableElement: 'Emergency stabilization, Referral-out slip & 108 Ambulance linkage from OPD',
    marathiMeasurableElement: 'तात्काळ रुग्ण स्थिरीकरण, रेफरल स्लिप व १०८ रुग्णवाहिका समन्वय',
    points: [
      {
        description: 'Standardized referral-out register & referral slip with clinical summary and prior stabilization',
        marathiCheckpoint: 'गंभीर रुग्णांना प्राथमिक स्थिरीकरण करून प्रमाणित रेफरल स्लिप व १०८ रुग्णवाहिकेद्वारे पाठवले जाते का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'Referral-Out Register, carbon copies of Referral Slips, 108 Ambulance call log',
        marathiMeansOfVerification: 'रेफरल-आउट रजिस्टर, रेफरल स्लिप कार्बन कॉपी व १०८ रुग्णवाहिका नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME E14.1',
    standardCode: 'E14',
    areaCode: 'E',
    measurableElement: 'Adolescent Health (ARSH / RKSK) & NCD Screening (BP, Sugar, Oral/Breast/Cervical Cancer)',
    marathiMeasurableElement: 'किशोरवयीन आरोग्य (RKSK/ARSH) व असंसर्गजन्य रोग (NCD) तपासणी सेवा',
    points: [
      {
        description: 'Routine NCD screening for >30 years (Hypertension, Diabetes, Cancer) with CBAC & NCD portal entry',
        marathiCheckpoint: '३० वर्षांवरील रुग्णांची रक्तदाब, मधुमेह व कर्करोग तपासणी व NCD पोर्टलवर नोंद केली जाते का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'NCD Screening Register, Glucometer strips & NCD Portal summary',
        marathiMeansOfVerification: 'NCD तपासणी रजिस्टर व NCD पोर्टल अहवाल',
      },
      {
        description: 'Adolescent friendly health clinic (AFHC/ARSH) counselling & WIFS/IFA distribution',
        marathiCheckpoint: 'किशोरवयीन आरोग्य समुपदेशन (ARSH) व लोह-फॉलिक ॲसिड गोळ्यांचे वाटप केले जाते का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'ARSH / Adolescent Clinic Register & IEC material',
        marathiMeansOfVerification: 'किशोरवयीन आरोग्य (ARSH) रजिस्टर व समुपदेशन साहित्य',
      },
    ],
  },
  {
    meCode: 'ME F2.1',
    standardCode: 'F2',
    areaCode: 'F',
    measurableElement: 'Hand Hygiene, PPE, Injection Safety & Biomedical Waste Segregation in OPD',
    marathiMeasurableElement: 'OPD मध्ये हात स्वच्छता, सुरक्षित इंजेक्शन व जैव-वैद्यकीय कचरा वर्गीकरण',
    points: [
      {
        description: 'Functional handwashing station with running water, soap/ABHR & 6-step handwashing poster',
        marathiCheckpoint: 'OPD व ड्रेसिंग कक्षात वाहते पाणी, साबण/सॅनिटायझर व हात धुण्याचे ६ टप्पे पोस्टर उपलब्ध आहे का?',
        assessmentMethod: 'OB/SI',
        meansOfVerification: 'Physical check of washbasin, ABHR dispenser & staff demonstration',
        marathiMeansOfVerification: 'वॉशबेसिन, हँड रब तपासणी व कर्मचाऱ्यांचे प्रात्यक्षिक',
      },
      {
        description: 'Color-coded BMW bins (Yellow, Red, White puncture-proof, Blue) with hub cutter at Injection/Dressing room',
        marathiCheckpoint: 'इंजेक्शन व ड्रेसिंग कक्षात रंगीत BMW डबे (पिवळा, लाल, पांढरा, निळा) व हब कटर वापरला जातो का?',
        assessmentMethod: 'OB/SI',
        meansOfVerification: 'BMW bins inspection, BMW poster & Injection safety needle-stick SOP',
        marathiMeansOfVerification: 'रंगीत BMW डबे, हब कटर व कचरा वर्गीकरण फलक तपासणी',
      },
    ],
  },
  {
    meCode: 'ME G2.1',
    standardCode: 'G2',
    areaCode: 'G',
    measurableElement: 'OPD Patient Satisfaction Survey (Mera Aspataal / Feedback Box) & SOP availability',
    marathiMeasurableElement: 'OPD रुग्ण समाधान सर्वेक्षण, तक्रार पेटी व SOP ची उपलब्धता',
    points: [
      {
        description: 'Monthly OPD Patient Satisfaction Survey conducted, analyzed & corrective action documented',
        marathiCheckpoint: 'दरमहा OPD रुग्ण समाधान सर्वेक्षण करून त्याचे विश्लेषण व सुधारणात्मक कार्यवाही नोंदवली जाते का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'OPD PSS Forms, Monthly PSS Score register & Complaint Box register',
        marathiMeansOfVerification: 'OPD रुग्ण समाधान फॉर्म, मासिक PSS अहवाल व तक्रार पेटी रजिस्टर',
      },
      {
        description: 'Departmental OPD & Pharmacy SOPs available and staff aware of their roles',
        marathiCheckpoint: 'OPD व फार्मसी विभागाची प्रमाणित कार्यपद्धती (SOP) उपलब्ध असून कर्मचाऱ्यांना माहिती आहे का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'Controlled copy of OPD SOP manual & Staff interview',
        marathiMeansOfVerification: 'OPD SOP फाईल व कर्मचारी मुलाखत',
      },
    ],
  },
  {
    meCode: 'ME H1.1',
    standardCode: 'H1',
    areaCode: 'H',
    measurableElement: 'OPD Productivity, Waiting Time & Prescription Audit Outcome Indicators',
    marathiMeasurableElement: 'OPD उत्पादकता, प्रतीक्षा वेळ व प्रिस्क्रिप्शन ऑडिट निर्देशांक',
    points: [
      {
        description: 'Monthly tracking of Total OPD attendance, Average OPD waiting time (<30 min) & PSS score (>80%)',
        marathiCheckpoint: 'मासिक एकूण OPD रुग्णसंख्या, सरासरी प्रतीक्षा वेळ व रुग्ण समाधान गुण (%) मोजले जातात का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Monthly OPD KPI Dashboard / HMIS Monthly Report & Waiting Time Study',
        marathiMeansOfVerification: 'मासिक OPD KPI रजिस्टर, HMIS अहवाल व प्रतीक्षा वेळ अभ्यास नोंद',
      },
      {
        description: 'Monthly Prescription Audit score (generic drugs %, antibiotic usage %, completeness)',
        marathiCheckpoint: 'दरमहा प्रिस्क्रिप्शन ऑडिट करून जेनेरिक औषध टक्केवारी व अँटिबायोटिक वापराचे परीक्षण केले जाते का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Monthly Prescription Audit Report signed by MO I/C',
        marathiMeansOfVerification: 'मासिक प्रिस्क्रिप्शन ऑडिट अहवाल (वैद्यकीय अधिकारी स्वाक्षरीसह)',
      },
    ],
  },
];

// ============================================================================
// 2. IPD / INDOOR (In-Patient Department) — Official NQAS PHC Checklist (Areas A–H)
// ============================================================================
const IPD_SEEDS: DeptRecordSeed[] = [
  {
    meCode: 'ME A1.2',
    standardCode: 'A1',
    areaCode: 'A',
    measurableElement: '24x7 Indoor / IPD ward admission services for medical, maternity & observation cases',
    marathiMeasurableElement: '२४x७ आंतररुग्ण (IPD / Indoor) भरती व निरीक्षण सेवांची उपलब्धता',
    points: [
      {
        description: 'Availability of 24x7 indoor beds (minimum 4–6 beds) with separate male & female wards',
        marathiCheckpoint: 'पुरुष व महिला रुग्णांसाठी स्वतंत्र २४x७ आंतररुग्ण (IPD) खाटांची सोय उपलब्ध आहे का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'IPD Admission Register, Ward bed census & physical verification',
        marathiMeansOfVerification: 'IPD प्रवेश रजिस्टर, वॉर्ड खाटांची संख्या व प्रत्यक्ष तपासणी',
      },
      {
        description: 'Availability of 24x7 Stabilization & Observation for fever, dehydration, snakebite, poisoning & ANC/PNC',
        marathiCheckpoint: 'ताप, अतिसार, सर्पदंश, विषबाधा व प्रसूतीपश्चात रुग्णांसाठी २४x७ निरीक्षण सेवा आहे का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'IPD Case Sheets & Observation/Stabilization Register',
        marathiMeansOfVerification: 'IPD केस पेपर्स व २४ तास निरीक्षण नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME B1.2',
    standardCode: 'B1',
    areaCode: 'B',
    measurableElement: 'Patient Rights, Visiting Hours, Diet entitlement & Free IPD services displayed in Ward',
    marathiMeasurableElement: 'वॉर्डमध्ये रुग्णांचे हक्क, भेटीच्या वेळा, आहार व मोफत सेवांचे फलक',
    points: [
      {
        description: 'Display of Patient Rights & Responsibilities, Visiting Hours and Free Diet / JSSK entitlements in IPD ward',
        marathiCheckpoint: 'आंतररुग्ण कक्षात रुग्णांचे हक्क, भेटीची वेळ व मोफत आहार/JSSK सुविधांचे फलक लावले आहेत का?',
        assessmentMethod: 'OB/PI',
        meansOfVerification: 'IPD Wall signage photos & patient awareness check',
        marathiMeansOfVerification: 'वॉर्डमधील माहिती फलकांचे फोटो व रुग्ण मुलाखत',
      },
    ],
  },
  {
    meCode: 'ME B3.2',
    standardCode: 'B3',
    areaCode: 'B',
    measurableElement: 'Privacy curtains between beds, confidentiality of indoor records & informed consent',
    marathiMeasurableElement: 'खाटांमधील पडदे, वैद्यकीय नोंदींची गोपनीयता व रुग्णाची संमती',
    points: [
      {
        description: 'Bed-side privacy screens/curtains available & used during nursing procedures and doctor rounds',
        marathiCheckpoint: 'प्रत्येक खाटेजवळ गोपनीयतेसाठी पडदे (स्क्रीन) उपलब्ध असून उपचारावेळी वापरले जातात का?',
        assessmentMethod: 'OB/PI',
        meansOfVerification: 'Physical check of curtains/screens between IPD beds',
        marathiMeansOfVerification: 'IPD खाटांमधील पडदे/स्क्रीनची प्रत्यक्ष पडताळणी',
      },
      {
        description: 'Written Informed Consent obtained in local language before admission & invasive procedures',
        marathiCheckpoint: 'रुग्ण भरती करताना व विशेष उपचारांपूर्वी मराठीतून लेखी संमतीपत्र घेतले जाते का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Signed Informed Consent forms inside IPD Case Sheets',
        marathiMeansOfVerification: 'IPD केस पेपरमधील स्वाक्षरीयुक्त संमतीपत्र',
      },
    ],
  },
  {
    meCode: 'ME C1.2',
    standardCode: 'C1',
    areaCode: 'C',
    measurableElement: 'IPD Ward infrastructure, bed spacing, ventilation, lighting & call bell / nursing station',
    marathiMeasurableElement: 'IPD वॉर्ड इमारत, खाटांमधील अंतर, प्रकाश, हवा व नर्सिंग स्टेशन व्यवस्था',
    points: [
      {
        description: 'Minimum 1.5m distance between beds, clean mattresses with mackintosh, mosquito nets & bedside lockers',
        marathiCheckpoint: 'खाटांमधील योग्य अंतर, स्वच्छ गाद्या, मॅकिंटॉश, मच्छरदाणी व बेडसाईड लॉकर उपलब्ध आहेत का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'IPD Ward inspection & Linen/Bed inventory',
        marathiMeansOfVerification: 'IPD वॉर्ड प्रत्यक्ष तपासणी व साहित्य यादी',
      },
      {
        description: 'Functional Nursing Station with clear visibility of ward, emergency lighting & clean ward toilets',
        marathiCheckpoint: 'नर्सिंग स्टेशन, आपत्कालीन प्रकाश व्यवस्था व स्वच्छ वॉर्ड शौचालये उपलब्ध आहेत का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'Nursing station inspection, inverter/generator backup & toilet cleaning checklist',
        marathiMeansOfVerification: 'नर्सिंग स्टेशन, वीज बॅकअप व शौचालय स्वच्छता नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME C4.2',
    standardCode: 'C4',
    areaCode: 'C',
    measurableElement: 'IPD Ward Crash Cart / Emergency Drugs, IV Fluids & Oxygen availability',
    marathiMeasurableElement: 'IPD वॉर्डमध्ये इमर्जन्सी ड्रग ट्रे, सलाईन (IV Fluids) व ऑक्सिजन उपलब्धता',
    points: [
      {
        description: 'Fully stocked IPD Emergency Drug Tray / Crash Cart with daily expiry & stock check',
        marathiCheckpoint: 'IPD मध्ये इमर्जन्सी ड्रग ट्रे / क्रॅश कार्ट पूर्ण भरलेला असून दैनंदिन एक्सपायरी तपासली जाते का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'IPD Emergency Tray checklist & Ward Drug Indent Register',
        marathiMeansOfVerification: 'IPD इमर्जन्सी ट्रे चेकलिस्ट व वॉर्ड औषध इंडेंट रजिस्टर',
      },
      {
        description: 'Functional Oxygen Cylinder / Concentrator with flowmeter, humidifier & masks at bedside',
        marathiCheckpoint: 'वॉर्डमध्ये कार्यरत ऑक्सिजन सिलेंडर / कॉन्सन्ट्रेटर, फ्लोमीटर व मास्क उपलब्ध आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Oxygen pressure check log & Nebulizer / Suction apparatus check',
        marathiMeansOfVerification: 'ऑक्सिजन दाब तपासणी नोंदवही व नेब्युलायझर/सक्शन मशीन तपासणी',
      },
    ],
  },
  {
    meCode: 'ME D3.1',
    standardCode: 'D3',
    areaCode: 'D',
    measurableElement: 'IPD Patient Diet (JSSK/General), Color-coded Clean Linen, Water & Power Backup',
    marathiMeasurableElement: 'आंतररुग्ण आहार, दिवसनिहाय रंगीत चादरी (Linen), पाणी व वीज बॅकअप',
    points: [
      {
        description: 'Nutritious free diet provided to indoor & JSSK maternity patients as per state norms',
        marathiCheckpoint: 'आंतररुग्ण व JSSK मातांना शासनाच्या निकषांनुसार मोफत सकस आहार दिला जातो का?',
        assessmentMethod: 'RR/PI',
        meansOfVerification: 'Diet Distribution Register, JSSK diet vouchers & patient feedback',
        marathiMeansOfVerification: 'आहार वाटप रजिस्टर, JSSK आहार व्हाउचर व रुग्ण अभिप्राय',
      },
      {
        description: 'Day-wise color-coded clean bedsheets changed daily & after every discharge; proper soiled linen washing',
        marathiCheckpoint: 'दिवसानुसार रंगीत स्वच्छ चादरी दररोज व प्रत्येक डिस्चार्ज नंतर बदलल्या जातात का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Linen Issue & Washing Register, 6-color bedsheet chart in IPD',
        marathiMeansOfVerification: 'लिनन व धुलाई रजिस्टर, वॉर्डमधील रंगीत चादरींचे वेळापत्रक',
      },
    ],
  },
  {
    meCode: 'ME E3.1',
    standardCode: 'E3',
    areaCode: 'E',
    measurableElement: 'Standardized Nursing Care, Vital Monitoring, Medication Chart & Handover',
    marathiMeasurableElement: 'प्रमाणित परिचर्या सेवा, व्हायटल्स नोंद, औषध चार्ट व शिफ्ट हँडओव्हर',
    points: [
      {
        description: 'Patient identification, regular TPR/BP vital charting & Nursing Care Plan maintained on every IPD sheet',
        marathiCheckpoint: 'प्रत्येक IPD रुग्णाची ओळख, नियमित TPR/BP नोंद व नर्सिंग केअर प्लॅन भरला जातो का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'Active & closed IPD Case Sheets (TPR Chart, Nursing Notes)',
        marathiMeansOfVerification: 'IPD केस पेपर्समधील TPR चार्ट व नर्सिंग नोंदी',
      },
      {
        description: 'Medication administration follows 5 Rights with time, dose & nurse signature on Drug Chart',
        marathiCheckpoint: 'औषधोपचार देताना ५ नियम पाळून वेळ, मात्रा व परिचारिकेची स्वाक्षरी ड्रग चार्टवर केली जाते का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'IPD Medication Administration Chart & IV cannula date labelling',
        marathiMeansOfVerification: 'IPD औषध चार्ट व IV कॅन्युला दिनांक नोंद',
      },
      {
        description: 'Documented shift-to-shift Nursing Handover Register maintained at Nursing Station',
        marathiCheckpoint: 'शिफ्ट बदलताना परिचारिकांमधील लेखी हँडओव्हर रजिस्टर नियमित भरले जाते का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'Nursing Shift Handover Register with signatures of outgoing & incoming nurse',
        marathiMeansOfVerification: 'नर्सिंग शिफ्ट हँडओव्हर रजिस्टर (स्वाक्षरीसह)',
      },
    ],
  },
  {
    meCode: 'ME E5.1',
    standardCode: 'E5',
    areaCode: 'E',
    measurableElement: 'Complete IPD Clinical Records, Daily MO Rounds & Secure Record Storage',
    marathiMeasurableElement: 'पूर्ण IPD वैद्यकीय नोंदी, दैनंदिन डॉक्टर व्हिजिट व सुरक्षित दप्तर जतन',
    points: [
      {
        description: 'Daily Doctor progress notes, clinical findings & investigation reports filed chronologically in IPD case sheet',
        marathiCheckpoint: 'दररोज वैद्यकीय अधिकाऱ्यांची तपासणी नोंद व लॅब रिपोर्ट्स केस पेपरमध्ये क्रमवार जोडले जातात का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'IPD Case Sheet completeness audit & Medical Record Storage rack',
        marathiMeansOfVerification: 'IPD केस पेपर तपासणी व दप्तर जतन नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME E6.1',
    standardCode: 'E6',
    areaCode: 'E',
    measurableElement: 'Standardized Discharge Summary, LAMA/Absconded protocol & Post-Discharge Counselling',
    marathiMeasurableElement: 'प्रमाणित डिस्चार्ज कार्ड, LAMA प्रोटोकॉल व घरी गेल्यानंतरचा सल्ला',
    points: [
      {
        description: 'Detailed Discharge Card issued with diagnosis, treatment given, danger signs & follow-up date',
        marathiCheckpoint: 'डिस्चार्ज वेळी निदान, दिलेले उपचार, धोक्याची लक्षणे व पुढील तपासणीच्या तारखेसह डिस्चार्ज कार्ड दिले जाते का?',
        assessmentMethod: 'RR/PI',
        meansOfVerification: 'Discharge Summary carbon copies, IPD Discharge Register & LAMA records',
        marathiMeansOfVerification: 'डिस्चार्ज कार्ड कार्बन कॉपी, IPD डिस्चार्ज रजिस्टर व LAMA नोंदी',
      },
    ],
  },
  {
    meCode: 'ME E11.1',
    standardCode: 'E11',
    areaCode: 'E',
    measurableElement: 'Postnatal Care (PNC) in Indoor Ward — 48-hour mandatory stay & danger sign monitoring',
    marathiMeasurableElement: 'आंतररुग्ण कक्षात प्रसूतीपश्चात ४८ तास मुक्काम व माता-नवजात देखभाल',
    points: [
      {
        description: 'Minimum 48-hour postnatal stay ensured with monitoring of vitals, bleeding, breastfeeding & newborn warmth',
        marathiCheckpoint: 'प्रसूतीनंतर किमान ४८ तास मुक्काम, रक्तस्राव तपासणी, स्तनपान व नवजात बाळाची काळजी घेतली जाते का?',
        assessmentMethod: 'RR/PI',
        meansOfVerification: 'PNC Ward Register, Postnatal Monitoring Chart & JSSK stay record',
        marathiMeansOfVerification: 'PNC वॉर्ड रजिस्टर, प्रसूतीपश्चात तपासणी चार्ट व ४८ तास मुक्काम नोंद',
      },
    ],
  },
  {
    meCode: 'ME F1.2',
    standardCode: 'F1',
    areaCode: 'F',
    measurableElement: 'Ward Infection Control, Three-Bucket Mopping, Decontamination & BMW Management',
    marathiMeasurableElement: 'IPD वॉर्ड संसर्ग नियंत्रण, तीन-बादली स्वच्छता व जैव-वैद्यकीय कचरा व्यवस्थापन',
    points: [
      {
        description: 'Three-bucket floor mopping with 1% Sodium Hypochlorite & daily cleaning checklist displayed in ward',
        marathiCheckpoint: 'वॉर्डमध्ये तीन-बादली पद्धतीने स्वच्छता व दैनंदिन सफाई चेकलिस्ट पाळली जाते का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Ward Cleaning Checklist, 1% Hypochlorite preparation log & mopping buckets',
        marathiMeansOfVerification: 'वॉर्ड स्वच्छता चेकलिस्ट व हायपोक्लोराईट द्रावण नोंदवही',
      },
      {
        description: 'Segregation of Biomedical Waste at point of generation & needle-stick injury PEP protocol known to ward nurses',
        marathiCheckpoint: 'वॉर्डमध्ये जागेवरच BMW वर्गीकरण व सुई टोचल्यास (PEP) घ्यायच्या उपचारांची माहिती आहे का?',
        assessmentMethod: 'OB/SI',
        meansOfVerification: 'Color-coded BMW bins in ward, BMW handover log & staff interview',
        marathiMeansOfVerification: 'वॉर्डमधील BMW डबे, कचरा सुपूर्द नोंदवही व कर्मचारी मुलाखत',
      },
    ],
  },
  {
    meCode: 'ME G2.2',
    standardCode: 'G2',
    areaCode: 'G',
    measurableElement: 'IPD Patient Satisfaction Survey, Internal Assessment & Nursing SOPs',
    marathiMeasurableElement: 'IPD रुग्ण समाधान सर्वेक्षण, अंतर्गत मूल्यांकन व नर्सिंग SOP',
    points: [
      {
        description: 'Monthly IPD Patient Satisfaction Survey (PSS) & internal audit of indoor case sheets',
        marathiCheckpoint: 'दरमहा IPD रुग्ण समाधान सर्वेक्षण व इनडोअर केस पेपरचे अंतर्गत ऑडिट केले जाते का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'IPD PSS Register, Medical Audit report & Ward SOP manual',
        marathiMeansOfVerification: 'IPD PSS रजिस्टर, मेडिकल ऑडिट अहवाल व वॉर्ड SOP फाईल',
      },
    ],
  },
  {
    meCode: 'ME H2.1',
    standardCode: 'H2',
    areaCode: 'H',
    measurableElement: 'IPD Outcomes — Bed Occupancy Rate (BOR), Average Length of Stay (ALOS) & LAMA Rate',
    marathiMeasurableElement: 'IPD निष्पत्ती निर्देशांक — खाटांचा वापर दर (BOR), सरासरी मुक्काम व LAMA दर',
    points: [
      {
        description: 'Monthly calculation of Bed Occupancy Rate (BOR), ALOS, 48-hour PNC stay % & LAMA/Referral rate',
        marathiCheckpoint: 'मासिक Bed Occupancy Rate (BOR), सरासरी मुक्काम कालावधी व ४८ तास PNC टक्केवारी नोंदवली जाते का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Monthly IPD Outcome Indicator Register & HMIS IPD report',
        marathiMeansOfVerification: 'मासिक IPD निष्पत्ती निर्देशांक रजिस्टर व HMIS अहवाल',
      },
    ],
  },
];

// ============================================================================
// 3. LABOUR ROOM — Official NQAS PHC Checklist (Areas A–H)
// ============================================================================
const LABOUR_SEEDS: DeptRecordSeed[] = [
  {
    meCode: 'ME A2.2',
    standardCode: 'A2',
    areaCode: 'A',
    measurableElement: '24x7 Normal Delivery, Assisted Delivery & Newborn Care Corner (NBCC) Services',
    marathiMeasurableElement: '२४x७ नैसर्गिक प्रसूती व नवजात शिशु काळजी कक्ष (NBCC) सेवा',
    points: [
      {
        description: 'Availability of 24x7 skilled birth attendance for normal deliveries & emergency obstetric stabilization',
        marathiCheckpoint: '२४x७ प्रशिक्षित कर्मचाऱ्यांमार्फत नैसर्गिक प्रसूती व आपत्कालीन प्रसूती स्थिरीकरण सेवा उपलब्ध आहे का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'Labour Room Delivery Register & 24x7 Staff Duty Roster',
        marathiMeansOfVerification: 'प्रसूती नोंदवही (Delivery Register) व २४x७ ड्युटी रोस्टर',
      },
      {
        description: 'Functional Newborn Care Corner (NBCC) inside Labour Room for essential newborn care & resuscitation',
        marathiCheckpoint: 'प्रसूती कक्षात नवजात शिशु काळजी कक्ष (NBCC) व पुनरुज्जीवन सुविधा कार्यरत आहे का?',
        assessmentMethod: 'OB/SI',
        meansOfVerification: 'Radiant warmer, Ambu bag (0 & 1 mask), suction, Vit K & NBCC register',
        marathiMeansOfVerification: 'रेडियंट वॉर्मर, अँबू बॅग, सक्शन मशीन, व्हिटॅमिन K व NBCC नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME B2.2',
    standardCode: 'B2',
    areaCode: 'B',
    measurableElement: 'Respectful Maternity Care (RMC), Birth Companion & Complete Privacy in Labour Room',
    marathiMeasurableElement: 'सन्मानजनक मातृत्व सेवा (RMC), प्रसूती सोबती (Birth Companion) व पूर्ण गोपनीयता',
    points: [
      {
        description: 'Respectful Maternity Care practiced — Birth companion allowed & zero verbal/physical abuse',
        marathiCheckpoint: 'प्रसूती दरम्यान सन्मानजनक वागणूक दिली जाते व महिला सोबतीला (Birth Companion) परवानगी आहे का?',
        assessmentMethod: 'PI/OB',
        meansOfVerification: 'RMC & Birth Companion signage, Postnatal mother interview',
        marathiMeansOfVerification: 'RMC फलक व प्रसूतीपश्चात मातेची मुलाखत',
      },
      {
        description: 'Complete visual privacy with frosted glass, closed doors & curtains between labour tables',
        marathiCheckpoint: 'प्रसूती कक्षात काचेवर फ्रॉस्टेड फिल्म, बंद दरवाजे व टेबलांमधील पडद्यांद्वारे पूर्ण गोपनीयता आहे का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'Physical verification of Labour Room privacy partitions & screens',
        marathiMeansOfVerification: 'प्रसूती कक्ष पडदे व गोपनीयता व्यवस्थेची तपासणी',
      },
    ],
  },
  {
    meCode: 'ME C1.3',
    standardCode: 'C1',
    areaCode: 'C',
    measurableElement: 'Labour Room Infrastructure — 25–28°C temperature, Labour Table, Attached Toilet & Scrub area',
    marathiMeasurableElement: 'प्रसूती कक्ष पायाभूत सुविधा — तापमान (२५–२८°C), प्रसूती टेबल व स्क्रब क्षेत्र',
    points: [
      {
        description: 'Labour room temperature maintained (25–28°C) with wall thermometer, adequate light & clean attached toilet',
        marathiCheckpoint: 'प्रसूती कक्षाचे तापमान २५–२८°C राखण्यासाठी भिंतीवरील थर्मामीटर, प्रकाश व संलग्न स्वच्छतागृह आहे का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Labour Room Temperature Register, functional AC/Heater & lighting check',
        marathiMeansOfVerification: 'प्रसूती कक्ष तापमान नोंदवही व प्रत्यक्ष तपासणी',
      },
    ],
  },
  {
    meCode: 'ME C3.3',
    standardCode: 'C3',
    areaCode: 'C',
    measurableElement: 'SBA / Dakshata / NSSK Trained Staff posted 24x7 in Labour Room',
    marathiMeasurableElement: 'प्रसूती कक्षात SBA, दक्षता व NSSK प्रशिक्षित परिचारिकांची २४x७ नियुक्ती',
    points: [
      {
        description: 'All Labour Room nurses & MOs trained in SBA, Dakshata & NSSK (Newborn Resuscitation)',
        marathiCheckpoint: 'प्रसूती कक्षातील सर्व डॉक्टर व परिचारिका SBA, दक्षता व NSSK प्रशिक्षित आहेत का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'SBA / Dakshata / NSSK training certificates & skill assessment',
        marathiMeansOfVerification: 'SBA / दक्षता / NSSK प्रशिक्षण प्रमाणपत्रे व कौशल्य पडताळणी',
      },
    ],
  },
  {
    meCode: 'ME C4.3',
    standardCode: 'C4',
    areaCode: 'C',
    measurableElement: '7 Standardized Labour Room Trays, Emergency Obstetric Drugs & Newborn Supplies',
    marathiMeasurableElement: 'प्रसूती कक्षातील ७ मानक ट्रे, आपत्कालीन प्रसूती औषधे व नवजात साहित्य',
    points: [
      {
        description: 'All 7 standardized trays ready: Delivery, Episiotomy, Baby, Emergency Drug, Eclampsia (MgSO4), PPH & MVA',
        marathiCheckpoint: 'सर्व ७ मानक ट्रे (प्रसूती, एपिझिओटॉमी, बेबी, इमर्जन्सी, MgSO4, PPH व MVA ट्रे) सज्ज आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: '7-Tray Daily Checklist Register & physical inspection of each tray',
        marathiMeansOfVerification: '७ ट्रे दैनंदिन चेकलिस्ट रजिस्टर व प्रत्यक्ष तपासणी',
      },
      {
        description: 'Availability of Oxytocin (cold chain 2–8°C), Misoprostol, MgSO4, Calcium Gluconate, Vit K1 & Zero-dose vaccines',
        marathiCheckpoint: 'ऑक्सिटोसिन (२–८°C कोल्ड चेनमध्ये), MgSO4, कॅल्शियम ग्लुकोनेट, व्हिटॅमिन K1 व झिरो-डोस लसी उपलब्ध आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Labour Room Drug Stock & Fridge Temperature Log (2–8°C)',
        marathiMeansOfVerification: 'प्रसूती कक्ष औषध साठा व फ्रिज तापमान नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME C5.3',
    standardCode: 'C5',
    areaCode: 'C',
    measurableElement: 'Functional Labour Room & NBCC Equipment (Radiant Warmer, Suction, Fetoscope, Hub Cutter)',
    marathiMeasurableElement: 'कार्यरत रेडियंट वॉर्मर, सक्शन, डिजिटल वजन काटा, डॉप्लर व प्रसूती साहित्य',
    points: [
      {
        description: 'Functional Radiant Warmer (pre-warmed), Fetal Doppler, Digital Baby Weighing Scale, BP apparatus & Suction',
        marathiCheckpoint: 'रेडियंट वॉर्मर, फिटल डॉप्लर, डिजिटल बेबी वजन काटा, सक्शन मशीन व ऑक्सिजन कार्यरत आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Labour Room Equipment Log, Calibration tags & Preventive maintenance record',
        marathiMeansOfVerification: 'उपकरण कार्यशीलता नोंदवही व कॅलिब्रेशन प्रमाणपत्र',
      },
    ],
  },
  {
    meCode: 'ME E10.1',
    standardCode: 'E10',
    areaCode: 'E',
    measurableElement: 'Intranatal Care — Safe Childbirth Checklist (SCC), Partograph & AMTSL Protocol',
    marathiMeasurableElement: 'प्रसूतीकालीन सेवा — सेफ चाइल्डबर्थ चेकलिस्ट (SCC), पार्टोग्राफ व AMTSL',
    points: [
      {
        description: 'WHO/GoI Safe Childbirth Checklist (SCC) filled across all 4 pause points for every delivery',
        marathiCheckpoint: 'प्रत्येक प्रसूतीसाठी सेफ चाइल्डबर्थ चेकलिस्ट (SCC) चे सर्व ४ टप्पे भरले जातात का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Audit of filled Safe Childbirth Checklists in Delivery Case Sheets',
        marathiMeansOfVerification: 'प्रसूती केस पेपरमधील पूर्ण भरलेल्या SCC चेकलिस्टची तपासणी',
      },
      {
        description: 'Simplified Partograph plotted real-time during active labour & fetal heart rate monitored',
        marathiCheckpoint: 'प्रसूतीच्या सक्रिय टप्प्यात पार्टोग्राफ (Partograph) अचूक व वेळेवर भरला जातो का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'Completed Partographs attached to Maternal Case Sheets',
        marathiMeansOfVerification: 'केस पेपरला जोडलेले पूर्ण भरलेले पार्टोग्राफ',
      },
      {
        description: 'Active Management of Third Stage of Labour (AMTSL) — Inj. Oxytocin 10 IU IM within 1 min, CCT & uterine massage',
        marathiCheckpoint: 'AMTSL प्रोटोकॉल (१ मिनिटात ऑक्सिटोसिन १० IU, नियंत्रित नाळ काढणे व गर्भाशय मालिश) पाळला जातो का?',
        assessmentMethod: 'SI/RR',
        meansOfVerification: 'Delivery notes verification & Staff demonstration on AMTSL steps',
        marathiMeansOfVerification: 'प्रसूती नोंदी व कर्मचाऱ्यांचे AMTSL प्रात्यक्षिक',
      },
      {
        description: 'Management protocols for PPH, Pre-eclampsia/Eclampsia (MgSO4 Pritchard regimen) & Obstetric Referral displayed',
        marathiCheckpoint: 'PPH व एक्लॅम्पसिया (MgSO4 प्रोटोकॉल) चे चार्ट प्रदर्शित असून कर्मचाऱ्यांना अचूक माहिती आहे का?',
        assessmentMethod: 'OB/SI',
        meansOfVerification: 'Displayed Clinical Protocols in Labour Room & Staff interview',
        marathiMeansOfVerification: 'प्रसूती कक्षातील PPH/एक्लॅम्पसिया प्रोटोकॉल पोस्टर व कर्मचारी मुलाखत',
      },
    ],
  },
  {
    meCode: 'ME E12.1',
    standardCode: 'E12',
    areaCode: 'E',
    measurableElement: 'Essential Newborn Care, Delayed Cord Clamping, Skin-to-Skin, Vit K & Zero-Dose Immunization',
    marathiMeasurableElement: 'नवजात शिशु काळजी — उशिरा नाळ कापणे, स्तनपान, व्हिटॅमिन K व झिरो-डोस लसीकरण',
    points: [
      {
        description: 'Immediate drying, delayed cord clamping (1–3 min), skin-to-skin contact & early initiation of breastfeeding (<1 hr)',
        marathiCheckpoint: 'बाळाला त्वरित कोरडे करणे, १–३ मिनिटांनी नाळ कापणे व १ तासाच्या आत स्तनपान सुरू केले जाते का?',
        assessmentMethod: 'OB/PI/RR',
        meansOfVerification: 'Delivery Case Sheet newborn section & Mother interview',
        marathiMeansOfVerification: 'नवजात नोंदवही, केस पेपर व मातेची मुलाखत',
      },
      {
        description: 'Birth weight recorded, Inj. Vitamin K1 given & Zero-dose vaccines (BCG, OPV-0, Hep-B) administered before discharge',
        marathiCheckpoint: 'जन्माचे वजन, इंजेक्शन व्हिटॅमिन K1 व झिरो-डोस लसी (BCG, OPV-0, Hep-B) दिल्या जातात का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Delivery Register, Immunization Register & MCP Card entries',
        marathiMeansOfVerification: 'प्रसूती रजिस्टर, लसीकरण रजिस्टर व MCP कार्ड नोंदी',
      },
    ],
  },
  {
    meCode: 'ME E13.1',
    standardCode: 'E13',
    areaCode: 'E',
    measurableElement: 'Post-Partum Family Planning (PPIUCD) & Safe Abortion (MTP / MVA) Protocol Compliance',
    marathiMeasurableElement: 'प्रसूतीपश्चात कुटुंब नियोजन (PPIUCD) व सुरक्षित गर्भपात कायदा पालन',
    points: [
      {
        description: 'PPIUCD counselling, informed consent & insertion register maintained with trained staff',
        marathiCheckpoint: 'PPIUCD समुपदेशन, संमतीपत्र व बसवल्याची नोंदणी केली जाते का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'PPIUCD Register, Kelly forceps availability & consent forms',
        marathiMeansOfVerification: 'PPIUCD रजिस्टर, केली फोरसेप्स व संमतीपत्रे',
      },
    ],
  },
  {
    meCode: 'ME F4.1',
    standardCode: 'F4',
    areaCode: 'F',
    measurableElement: 'Labour Room Asepsis, 0.5% Chlorine Decontamination, Autoclaving & Placenta BMW Disposal',
    marathiMeasurableElement: 'प्रसूती कक्ष निर्जंतुकीकरण, ०.५% क्लोरीन द्रावण, ऑटोक्लेव्हिंग व नाळ/कचरा विल्हेवाट',
    points: [
      {
        description: 'Instrument processing: 0.5% Chlorine decontamination (10 min), cleaning & Autoclaving with indicator strip/log',
        marathiCheckpoint: 'उपकरणे ०.५% क्लोरीनमध्ये १० मिनिटे भिजवून, धुवून ऑटोक्लेव्ह (इंडिकेटर पट्टीसह) केली जातात का?',
        assessmentMethod: 'OB/RR/SI',
        meansOfVerification: 'Autoclave Register with chemical indicator strips & Chlorine preparation log',
        marathiMeansOfVerification: 'ऑटोक्लेव्ह रजिस्टर (इंडिकेटर पट्टीसह) व क्लोरीन द्रावण नोंदवही',
      },
      {
        description: 'Proper PPE usage (Apron, Gloves, Mask, Cap, Gumboots) & Anatomical waste (Placenta) disposal in Yellow bag/Deep burial',
        marathiCheckpoint: 'प्रसूतीवेळी पूर्ण PPE किटचा वापर व नाळ (Placenta) पिवळ्या पिशवीत योग्य विल्हेवाट लावली जाते का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'PPE stock check, Yellow BMW bag / CBWTF handover register',
        marathiMeansOfVerification: 'PPE साहित्य तपासणी व पिवळा BMW कचरा नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME G3.1',
    standardCode: 'G3',
    areaCode: 'G',
    measurableElement: 'LaQshya / Dakshata Audits, Maternal/Neonatal Complication Review & SOPs',
    marathiMeasurableElement: 'दक्षता/लक्ष्य अंतर्गत ऑडिट, गुंतागुंत आढावा व प्रसूती कक्ष SOP',
    points: [
      {
        description: 'Monthly Labour Room Quality Audit (Partograph %, SCC %, PPH/Eclampsia review) & SOP compliance',
        marathiCheckpoint: 'दरमहा प्रसूती कक्षाचे गुणवत्ता ऑडिट (पार्टोग्राफ %, SCC %) व SOP पालन केले जाते का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Monthly Dakshata/NQAS Audit sheet & Labour Room SOP manual',
        marathiMeansOfVerification: 'मासिक दक्षता ऑडिट अहवाल व प्रसूती कक्ष SOP फाईल',
      },
    ],
  },
  {
    meCode: 'ME H3.1',
    standardCode: 'H3',
    areaCode: 'H',
    measurableElement: 'Labour Room Outcomes — Institutional Deliveries, Stillbirth, PPH & Maternal/Newborn Referral',
    marathiMeasurableElement: 'प्रसूती कक्ष निष्पत्ती — संस्थात्मक प्रसूती, मृतजन्म दर, PPH व रेफरल निर्देशांक',
    points: [
      {
        description: 'Monthly tracking of Total Deliveries, Live births, Stillbirth rate, LBW %, PPH cases & Obstetric Referrals',
        marathiCheckpoint: 'मासिक एकूण प्रसूती, जिवंत जन्म, मृतजन्म, कमी वजनाची बाळे (LBW) व रेफरलचे प्रमाण नोंदवले जाते का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Monthly Labour Room Outcome Register & HMIS Maternal-Newborn Report',
        marathiMeansOfVerification: 'मासिक प्रसूती निष्पत्ती रजिस्टर व HMIS मातृ-बाल अहवाल',
      },
    ],
  },
];

// ============================================================================
// 4. LABORATORY — Official NQAS PHC Checklist (Areas A–H)
// ============================================================================
const LABORATORY_SEEDS: DeptRecordSeed[] = [
  {
    meCode: 'ME A3.1',
    standardCode: 'A3',
    areaCode: 'A',
    measurableElement: 'Availability of Assured PHC Essential Diagnostic Tests (Hb, Urine, Blood Sugar, Malaria, Sputum, HIV, Syphilis)',
    marathiMeasurableElement: 'PHC मधील सर्व अत्यावश्यक प्रयोगशाळा चाचण्यांची (Hb, लघवी, शुगर, मलेरिया, बेडका, HIV) उपलब्धता',
    points: [
      {
        description: 'Availability of Hematology & Biochemistry tests (Hemoglobin, Blood Grouping, Blood Sugar, Urine Albumin/Sugar, Pregnancy Test)',
        marathiCheckpoint: 'हिमोग्लोबिन, रक्तगट, रक्तातील साखर, लघवी तपासणी व गर्भधारणा चाचणी नियमित उपलब्ध आहे का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Laboratory Test Register & Assured Test Menu displayed outside Lab',
        marathiMeansOfVerification: 'प्रयोगशाळा चाचणी रजिस्टर व उपलब्ध चाचण्यांचा फलक',
      },
      {
        description: 'Availability of Infectious disease tests (Malaria RDK/Smear, AFB Sputum, HIV rapid, Syphilis RPR, Hepatitis B, Dengue/Widal)',
        marathiCheckpoint: 'मलेरिया स्लाईड/RDK, क्षयरोग बेडका (AFB), HIV, सिफिलिस (RPR), हिपॅटायटीस B चाचण्या उपलब्ध आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Microscopy Register, ICTC/RPR Register & RDK kit stock',
        marathiMeansOfVerification: 'सूक्ष्मदर्शक नोंदवही, ICTC/RPR रजिस्टर व रॅपिड किट साठा',
      },
    ],
  },
  {
    meCode: 'ME B1.3',
    standardCode: 'B1',
    areaCode: 'B',
    measurableElement: 'Display of Lab Test Menu, Timings, Turnaround Time (TAT) & Free Diagnostic Notice',
    marathiMeasurableElement: 'चाचण्यांची यादी, वेळापत्रक, अहवाल वेळ (TAT) व मोफत निदान फलक',
    points: [
      {
        description: 'Display of Lab test menu, sample collection hours, report turnaround time (TAT) & Free Diagnostic Initiative notice',
        marathiCheckpoint: 'प्रयोगशाळेबाहेर उपलब्ध चाचण्या, नमुना संकलन वेळ, रिपोर्ट देण्याची वेळ (TAT) व मोफत सेवा फलक आहे का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'Displayed Lab Charter & TAT board at sample collection counter',
        marathiMeansOfVerification: 'प्रयोगशाळा माहिती व TAT फलकाचा फोटो',
      },
    ],
  },
  {
    meCode: 'ME B3.3',
    standardCode: 'B3',
    areaCode: 'B',
    measurableElement: 'Confidentiality of HIV/STI/Lab Reports & Patient Privacy during Sample Collection',
    marathiMeasurableElement: 'HIV/लॅब अहवालांची गोपनीयता व नमुना संकलनादरम्यान खाजगीपणा',
    points: [
      {
        description: 'Strict confidentiality maintained for HIV/Syphilis/TB test results; reports handed only to patient or authorized staff',
        marathiCheckpoint: 'HIV/सिफिलिस/क्षयरोग अहवालांची पूर्ण गोपनीयता राखून रिपोर्ट केवळ रुग्ण किंवा डॉक्टरांकडेच दिला जातो का?',
        assessmentMethod: 'SI/OB',
        meansOfVerification: 'Locked Lab Report register, sealed HIV report protocol & staff interview',
        marathiMeansOfVerification: 'लॅब अहवाल जतन व्यवस्था व गोपनीयता प्रोटोकॉल',
      },
    ],
  },
  {
    meCode: 'ME C1.4',
    standardCode: 'C1',
    areaCode: 'C',
    measurableElement: 'Laboratory Infrastructure — Granite Workbench, Sputum Collection Area, Ventilation & Eye Wash',
    marathiMeasurableElement: 'प्रयोगशाळा पायाभूत सुविधा — कामाचा प्लॅटफॉर्म, बेडका संकलन कक्ष व आय-वॉश सुविधा',
    points: [
      {
        description: 'Dedicated sample collection counter, impervious granite workbench, separate ventilated sputum collection area & eye wash',
        marathiCheckpoint: 'स्वतंत्र नमुना संकलन जागा, ग्रॅनाईट वर्कबेंच, हवेशीर बेडका संकलन जागा व आय-वॉश सुविधा आहे का?',
        assessmentMethod: 'OB',
        meansOfVerification: 'Physical verification of Lab layout, signage & eyewash bottle',
        marathiMeansOfVerification: 'प्रयोगशाळा रचना, बेडका संकलन कक्ष व आय-वॉश तपासणी',
      },
    ],
  },
  {
    meCode: 'ME C4.4',
    standardCode: 'C4',
    areaCode: 'C',
    measurableElement: 'Reagents, Diagnostic Kits, Cold Chain Storage & Consumables without Stock-out',
    marathiMeasurableElement: 'रसायने (Reagents), डायग्नोस्टिक किट्स, कोल्ड चेन व उपभोग्य साहित्याचा साठा',
    points: [
      {
        description: 'All diagnostic kits & reagents labelled with opening/expiry dates, stored at 2–8°C in lab refrigerator with temp log',
        marathiCheckpoint: 'सर्व किट्स व रसायनांवर उघडण्याची/एक्सपायरी तारीख असून लॅब फ्रिजचे तापमान (२–८°C) दररोज नोंदवले जाते का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Lab Stock Register, Reagent Expiry Log & Lab Fridge Temperature Chart',
        marathiMeansOfVerification: 'लॅब साठा रजिस्टर, एक्सपायरी नोंदवही व फ्रिज तापमान चार्ट',
      },
    ],
  },
  {
    meCode: 'ME C5.4',
    standardCode: 'C5',
    areaCode: 'C',
    measurableElement: 'Functional & Calibrated Lab Equipment (Binocular Microscope, Centrifuge, Hemoglobinometer, Glucometer)',
    marathiMeasurableElement: 'कार्यरत व कॅलिब्रेटेड लॅब उपकरणे (सूक्ष्मदर्शक, सेंट्रीफ्यूज, हिमोग्लोबिनोमीटर)',
    points: [
      {
        description: 'Functional Binocular Microscope, Centrifuge, Digital Hemoglobinometer, Colorimeter/Analyzer with calibration & AMC logs',
        marathiCheckpoint: 'बायनॉक्युलर मायक्रोस्कोप, सेंट्रीफ्यूज, डिजिटल Hb मीटर कार्यरत असून त्यांचे कॅलिब्रेशन व देखभाल नोंदी आहेत का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Lab Equipment Inventory, Annual Calibration Certificates & Maintenance Log',
        marathiMeansOfVerification: 'लॅब उपकरण नोंदवही, कॅलिब्रेशन प्रमाणपत्रे व दुरुस्ती नोंद',
      },
    ],
  },
  {
    meCode: 'ME E8.1',
    standardCode: 'E8',
    areaCode: 'E',
    measurableElement: 'Standardized Pre-Analytical, Analytical & Post-Analytical Laboratory Procedures',
    marathiMeasurableElement: 'नमुना संकलन, तपासणी व अहवाल सादरीकरणाची प्रमाणित कार्यपद्धती',
    points: [
      {
        description: 'Unique lab ID labelling on every sample container, sample rejection register & safe transport protocol',
        marathiCheckpoint: 'प्रत्येक नमुन्यावर युनिक लॅब क्रमांक/लेबल लावून नमुना नाकारण्याची (Rejection) नोंदवही ठेवली जाते का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Sample Collection Register, Sample Rejection Register & Hub-Spoke transport log',
        marathiMeansOfVerification: 'नमुना संकलन व रिजेक्शन रजिस्टर, हब-स्पोक वाहतूक नोंदवही',
      },
      {
        description: 'Standardized Lab Report format with Biological Reference Ranges, Critical Value Alert & Authorized Signatory',
        marathiCheckpoint: 'लॅब अहवालावर सामान्य संदर्भ श्रेणी (Reference Range), क्रिटिकल व्हॅल्यू अलर्ट व तंत्रज्ञ/डॉक्टर स्वाक्षरी असते का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Sample printed/written Lab Reports & Critical Value Notification Register',
        marathiMeansOfVerification: 'लॅब रिपोर्ट नमुने व क्रिटिकल व्हॅल्यू सूचना रजिस्टर',
      },
    ],
  },
  {
    meCode: 'ME F3.1',
    standardCode: 'F3',
    areaCode: 'F',
    measurableElement: 'Lab Biosafety, PPE, Spill Management Kit & Pre-treatment of Microbiology/Lab Waste',
    marathiMeasurableElement: 'प्रयोगशाळा जैवसुरक्षा, PPE, स्पिल किट व लॅब कचरा निर्जंतुकीकरण',
    points: [
      {
        description: 'Lab staff wears lab coat, gloves & mask; Blood/Chemical Spill Kit available with displayed spill SOP',
        marathiCheckpoint: 'लॅब कर्मचारी ॲप्रन, हातमोजे व मास्क वापरतात आणि रक्त/रसायन स्पिल किट व SOP उपलब्ध आहे का?',
        assessmentMethod: 'OB/SI',
        meansOfVerification: 'Spill Kit verification, Lab Safety poster & staff demonstration',
        marathiMeansOfVerification: 'स्पिल किट तपासणी, लॅब सुरक्षा फलक व कर्मचारी प्रात्यक्षिक',
      },
      {
        description: 'Sputum cups, slides & blood samples disinfected in 1%–5% Hypochlorite / Autoclave prior to BMW disposal',
        marathiCheckpoint: 'बेडका कप, स्लाईड्स व रक्त नमुने BMW मध्ये टाकण्यापूर्वी हायपोक्लोराईट/ऑटोक्लेव्हने निर्जंतुक केले जातात का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Lab Disinfection & Autoclave Log, Color-coded BMW bins',
        marathiMeansOfVerification: 'लॅब निर्जंतुकीकरण व ऑटोक्लेव्ह नोंदवही, रंगीत BMW डबे',
      },
    ],
  },
  {
    meCode: 'ME G3.2',
    standardCode: 'G3',
    areaCode: 'G',
    measurableElement: 'Internal Quality Control (IQC), External Quality Assurance (EQAS) & Lab SOPs',
    marathiMeasurableElement: 'अंतर्गत गुणवत्ता नियंत्रण (IQC), बाह्य गुणवत्ता तपासणी (EQAS) व लॅब SOP',
    points: [
      {
        description: 'Daily Internal Quality Control (IQC) & External Quality Assurance (EQAS / RBRC for TB & Malaria cross-checking) records',
        marathiCheckpoint: 'दैनंदिन IQC व क्षयरोग/मलेरिया स्लाईड्सची बाह्य गुणवत्ता तपासणी (EQAS/RBRC) नोंदी ठेवल्या जातात का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'IQC Register, EQAS/RBRC feedback reports & Lab SOP manual',
        marathiMeansOfVerification: 'IQC रजिस्टर, EQAS/RBRC अभिप्राय अहवाल व लॅब SOP फाईल',
      },
    ],
  },
  {
    meCode: 'ME H2.2',
    standardCode: 'H2',
    areaCode: 'H',
    measurableElement: 'Laboratory Outcome Indicators — Test Load, TAT Compliance & Sample Rejection Rate',
    marathiMeasurableElement: 'प्रयोगशाळा निष्पत्ती — एकूण चाचण्या, अहवाल वेळ (TAT) व नमुना नाकारण्याचा दर',
    points: [
      {
        description: 'Monthly tracking of Total Lab Tests performed, Turnaround Time (TAT) adherence % & Sample Rejection Rate',
        marathiCheckpoint: 'मासिक एकूण लॅब चाचण्या, वेळेत अहवाल देण्याचे प्रमाण (TAT %) व रिजेक्शन दर मोजला जातो का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Monthly Lab KPI Summary & HMIS Diagnostic Report',
        marathiMeansOfVerification: 'मासिक लॅब KPI रजिस्टर व HMIS निदान अहवाल',
      },
    ],
  },
];

// ============================================================================
// 5. GENERAL ADMIN (General Administration) — Official NQAS PHC Checklist (Areas A–H)
// ============================================================================
const GENERAL_SEEDS: DeptRecordSeed[] = [
  {
    meCode: 'ME A1.3',
    standardCode: 'A1',
    areaCode: 'A',
    measurableElement: 'Overall PHC Service Charter, Sub-Centre Supervision & Outreach / Referral Linkages',
    marathiMeasurableElement: 'PHC समग्र सेवा सनद, उपकेंद्र पर्यवेक्षण व संदर्भ सेवा समन्वय',
    points: [
      {
        description: 'Updated PHC facility profile, catchment population map, Sub-Centre supervision plan & referral linkages',
        marathiCheckpoint: 'PHC प्रोफाईल, कार्यक्षेत्र नकाशा, उपकेंद्र भेटीचे वेळापत्रक व रेफरल रुग्णालय समन्वय अद्ययावत आहे का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'PHC Profile Board, Sub-Centre Supervision Register & Catchment Map',
        marathiMeansOfVerification: 'PHC माहिती फलक, उपकेंद्र भेट रजिस्टर व कार्यक्षेत्र नकाशा',
      },
    ],
  },
  {
    meCode: 'ME B1.4',
    standardCode: 'B1',
    areaCode: 'B',
    measurableElement: 'Campus Signages, Grievance Redressal Mechanism & Community Information',
    marathiMeasurableElement: 'परिसर दिशादर्शक फलक, तक्रार निवारण यंत्रणा व नागरिक माहिती',
    points: [
      {
        description: 'Main PHC name board, bilingual directional signages across campus & functional Grievance Redressal Committee',
        marathiCheckpoint: 'PHC मुख्य नामफलक, सर्व विभागांचे दिशादर्शक फलक व तक्रार निवारण समिती कार्यरत आहे का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Campus signage photos, Grievance Register & Action Taken Reports',
        marathiMeansOfVerification: 'परिसर फलक फोटो, तक्रार निवारण रजिस्टर व कार्यवाही अहवाल',
      },
    ],
  },
  {
    meCode: 'ME C1.5',
    standardCode: 'C1',
    areaCode: 'C',
    measurableElement: 'PHC Building Upkeep, Boundary Wall, Herbal Garden, Parking & Clean Premises',
    marathiMeasurableElement: 'PHC इमारत देखभाल, संरक्षण भिंत, औषधी उद्यान, पार्किंग व स्वच्छ परिसर',
    points: [
      {
        description: 'Well-maintained PHC building without seepage/cracks, boundary wall, clean campus, Kayakalp landscaping & parking',
        marathiCheckpoint: 'PHC इमारत दुरुस्ती, संरक्षण भिंत, स्वच्छ परिसर, कायाकल्प बाग व वाहनतळ सुस्थितीत आहे का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Building Maintenance Register, Kayakalp Assessment score & campus photos',
        marathiMeansOfVerification: 'इमारत देखभाल नोंदवही, कायाकल्प मूल्यांकन गुण व परिसर फोटो',
      },
    ],
  },
  {
    meCode: 'ME C2.1',
    standardCode: 'C2',
    areaCode: 'C',
    measurableElement: 'Physical Safety, Fire Safety Extinguishers, Electrical Audit & Disaster Plan',
    marathiMeasurableElement: 'भौतिक सुरक्षा, अग्निसुरक्षा (Fire Extinguisher), विद्युत ऑडिट व आपत्ती व्यवस्थापन आराखडा',
    points: [
      {
        description: 'Functional ABC/CO2 Fire Extinguishers refilled within validity, fire exit map & staff mock-drill records',
        marathiCheckpoint: 'वैध तारखेचे अग्निशमन यंत्रे (Fire Extinguishers), बाहेर पडण्याचा नकाशा व कर्मचाऱ्यांची मॉक ड्रिल नोंद आहे का?',
        assessmentMethod: 'OB/RR/SI',
        meansOfVerification: 'Fire Extinguisher refilling tags, Fire Safety Audit & Mock-Drill Register',
        marathiMeansOfVerification: 'अग्निशमन यंत्र तपासणी टॅग, अग्निसुरक्षा ऑडिट व मॉक ड्रिल रजिस्टर',
      },
      {
        description: 'Electrical safety audit, covered wiring, earthing, seismic/structural safety & Disaster Management Plan',
        marathiCheckpoint: 'विद्युत सुरक्षा ऑडिट, सुरक्षित वायरिंग, अर्थिंग व आपत्ती व्यवस्थापन आराखडा अद्ययावत आहे का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Electrical Safety Certificate & PHC Disaster Management Plan',
        marathiMeansOfVerification: 'विद्युत सुरक्षा प्रमाणपत्र व आपत्ती व्यवस्थापन आराखडा',
      },
    ],
  },
  {
    meCode: 'ME C3.4',
    standardCode: 'C3',
    areaCode: 'C',
    measurableElement: 'Human Resource Management, Staff Qualification Files, Training Calendar & Credentialing',
    marathiMeasurableElement: 'मनुष्यबळ व्यवस्थापन, कर्मचारी सेवापुस्तिका, प्रशिक्षण वेळापत्रक व नोंदणी नूतनीकरण',
    points: [
      {
        description: 'Updated Personal Files of all regular/contractual staff with degree, registration renewal, JD & training record',
        marathiCheckpoint: 'सर्व नियमित व कंत्राटी कर्मचाऱ्यांच्या वैयक्तिक फाईल्स, नोंदणी प्रमाणपत्र, कार्यविवरण (JD) व प्रशिक्षण नोंदी आहेत का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'HR Personal Files, MMC/MNC/Pharmacy Council registration copies & Training Calendar',
        marathiMeansOfVerification: 'कर्मचारी वैयक्तिक फाईल, कौन्सिल नोंदणी प्रती व वार्षिक प्रशिक्षण वेळापत्रक',
      },
    ],
  },
  {
    meCode: 'ME D1.1',
    standardCode: 'D1',
    areaCode: 'D',
    measurableElement: 'Facility Management Program — Preventive Maintenance, AMC/CMC & Condemnation',
    marathiMeasurableElement: 'सुविधा व्यवस्थापन — उपकरणांची नियमित देखभाल (AMC/CMC) व निर्लेखन (Condemnation)',
    points: [
      {
        description: 'Master Equipment Inventory, Preventive Maintenance Schedule, Breakdown log & Condemnation register',
        marathiCheckpoint: 'मुख्य उपकरण यादी, प्रतिबंधात्मक देखभाल वेळापत्रक, दुरुस्ती नोंदवही व निर्लेखन (Condemnation) प्रक्रिया आहे का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'Dead Stock Register, AMC/CMC file, Equipment Breakdown & Condemnation file',
        marathiMeansOfVerification: 'डेड स्टॉक रजिस्टर, AMC/CMC फाईल व निर्लेखन नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME D3.2',
    standardCode: 'D3',
    areaCode: 'D',
    measurableElement: '24x7 Safe Water Supply, Overhead Tank Cleaning & Power Backup (Generator / Solar)',
    marathiMeasurableElement: '२४x७ शुद्ध पाणीपुरवठा, पाण्याची टाकी स्वच्छता व वीज बॅकअप (जनरेटर / सोलर)',
    points: [
      {
        description: '24x7 water supply with quarterly overhead tank cleaning log & monthly water quality (OT/bacteriological) testing',
        marathiCheckpoint: '२४x७ पाणीपुरवठा, त्रैमासिक टाकी स्वच्छता नोंद व मासिक पाणी नमुना तपासणी केली जाते का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'Water Tank Cleaning Register & Public Health Lab Water Quality Reports',
        marathiMeansOfVerification: 'पाणी टाकी स्वच्छता रजिस्टर व पाणी गुणवत्ता तपासणी अहवाल',
      },
      {
        description: 'Functional Power Backup (DG Set / Solar / Inverter) with fuel log & daily run register',
        marathiCheckpoint: 'जनरेटर / सोलर / इन्व्हर्टर कार्यरत असून दैनंदिन चालू स्थिती व इंधन नोंदवही ठेवली जाते का?',
        assessmentMethod: 'OB/RR',
        meansOfVerification: 'Generator / Solar Maintenance & Log Book',
        marathiMeansOfVerification: 'जनरेटर / सोलर लॉगबुक व देखभाल नोंदवही',
      },
    ],
  },
  {
    meCode: 'ME D4.1',
    standardCode: 'D4',
    areaCode: 'D',
    measurableElement: 'Rogi Kalyan Samiti (RKS) Meetings, VHSNC Coordination & Public Transparency',
    marathiMeasurableElement: 'रुग्ण कल्याण समिती (RKS) सभा, ग्राम आरोग्य पोषण समिती व पारदर्शकता',
    points: [
      {
        description: 'Regular quarterly RKS meetings conducted, minutes documented & utilization displayed publicly',
        marathiCheckpoint: 'रुग्ण कल्याण समितीच्या (RKS) नियमित बैठका, इतिवृत्त व निधी खर्चाचा तपशील प्रदर्शित केला जातो का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'RKS Meeting Minutes Register, Composition board & Annual RKS Action Plan',
        marathiMeansOfVerification: 'RKS इतिवृत्त रजिस्टर, समिती सदस्य फलक व वार्षिक कृती आराखडा',
      },
    ],
  },
  {
    meCode: 'ME D5.1',
    standardCode: 'D5',
    areaCode: 'D',
    measurableElement: 'Financial Management, Cash Book, PFMS/SNA, Audit Compliance & Outsourced Monitoring',
    marathiMeasurableElement: 'आर्थिक व्यवस्थापन, रोखवही (Cash Book), PFMS/ऑडिट व कंत्राटी सेवांचे सनियंत्रण',
    points: [
      {
        description: 'Updated Cash Book, Ledger, PFMS/RKS Utilization Certificates, Annual Audit & JSY/JSSK timely payments',
        marathiCheckpoint: 'रोखवही, खातेवही, PFMS निधी वापर प्रमाणपत्र (UC), वार्षिक लेखापरीक्षण व JSY/JSSK पेमेंट वेळेवर होतात का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Cash Book, Bank Reconciliation, PFMS/UC file & JSY/JSSK payment register',
        marathiMeansOfVerification: 'रोखवही, बँक मेळ, वार्षिक ऑडिट व JSY/JSSK पेमेंट रजिस्टर',
      },
    ],
  },
  {
    meCode: 'ME D6.1',
    standardCode: 'D6',
    areaCode: 'D',
    measurableElement: 'Statutory & Regulatory Compliances (BMW Authorization, Fire NOC, MTP, PNDT, Birth/Death)',
    marathiMeasurableElement: 'वैधानिक परवाने व कायदेपालन (MPCB BMW परवाना, अग्निसुरक्षा, जन्म-मृत्यू नोंदणी)',
    points: [
      {
        description: 'Valid MPCB Biomedical Waste Authorization, CBWTF agreement, Pollution NOC & Annual BMW Report submitted',
        marathiCheckpoint: 'वैध MPCB जैव-वैद्यकीय कचरा परवाना, CBWTF करार व वार्षिक BMW अहवाल सादर केला आहे का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'MPCB BMW Authorization copy, CBWTF contract & Form IV Annual Report',
        marathiMeansOfVerification: 'MPCB BMW परवाना प्रत, CBWTF करार व वार्षिक अहवाल',
      },
      {
        description: 'Timely Birth & Death Registration reporting, COTPA Tobacco-Free signage & Sexual Harassment (POSH) compliance',
        marathiCheckpoint: 'वेळेवर जन्म-मृत्यू नोंदणी, तंबाखूमुक्त परिसर (COTPA) फलक व कार्यस्थळी सुरक्षितता समिती कार्यरत आहे का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'CRS Birth-Death Register, COTPA signage & Internal Committee order',
        marathiMeansOfVerification: 'CRS जन्म-मृत्यू नोंदवही, COTPA फलक व समिती आदेश',
      },
    ],
  },
  {
    meCode: 'ME D7.1',
    standardCode: 'D7',
    areaCode: 'D',
    measurableElement: 'Defined Roles & Responsibilities (Job Descriptions) & Organogram for All Staff',
    marathiMeasurableElement: 'सर्व कर्मचाऱ्यांची कार्यविवरणे (Job Descriptions) व संस्थेचा रचनात्मक तक्ता (Organogram)',
    points: [
      {
        description: 'Displayed PHC Organogram & signed Job Descriptions (JDs) handed over to all clinical and administrative staff',
        marathiCheckpoint: 'PHC चा संस्थात्मक तक्ता (Organogram) प्रदर्शित असून सर्व कर्मचाऱ्यांना स्वाक्षरीयुक्त कार्यविवरण (JD) दिले आहे का?',
        assessmentMethod: 'OB/RR/SI',
        meansOfVerification: 'Displayed Organogram & Signed Job Description acknowledgements',
        marathiMeansOfVerification: 'ऑर्गनोग्राम फलक व कर्मचारी स्वाक्षरीयुक्त कार्यविवरण फाईल',
      },
    ],
  },
  {
    meCode: 'ME F1.3',
    standardCode: 'F1',
    areaCode: 'F',
    measurableElement: 'Facility-Wide Infection Control Committee, Staff Immunization (Hep-B) & BMW Central Storage',
    marathiMeasurableElement: 'संस्थात्मक संसर्ग नियंत्रण समिती, कर्मचारी लसीकरण (Hep-B) व मुख्य BMW कक्ष',
    points: [
      {
        description: 'Functional Infection Control Committee, Hepatitis-B vaccination record for all staff & locked BMW storage room',
        marathiCheckpoint: 'संसर्ग नियंत्रण समितीच्या बैठका, सर्व कर्मचाऱ्यांचे हिपॅटायटीस-B लसीकरण व बंदिस्त BMW कक्ष आहे का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'ICC Meeting Minutes, Staff Hep-B Vaccination Register & BMW Storage inspection',
        marathiMeansOfVerification: 'संसर्ग नियंत्रण समिती इतिवृत्त, कर्मचारी Hep-B नोंदवही व BMW कक्ष फोटो',
      },
    ],
  },
  {
    meCode: 'ME G1.1',
    standardCode: 'G1',
    areaCode: 'G',
    measurableElement: 'Quality Team (QAT), Quality Policy, Departmental Quality Objectives & Internal Assessment',
    marathiMeasurableElement: 'गुणवत्ता आश्वासन पथक (QAT), गुणवत्ता धोरण, उद्दिष्टे व अंतर्गत मूल्यांकन',
    points: [
      {
        description: 'Constituted Quality Team (QAT) meeting monthly, displayed Quality Policy & Quality Objectives across departments',
        marathiCheckpoint: 'गुणवत्ता पथक (QAT) स्थापन असून मासिक बैठका, गुणवत्ता धोरण व विभागनिहाय उद्दिष्टे प्रदर्शित आहेत का?',
        assessmentMethod: 'RR/OB',
        meansOfVerification: 'QAT Office Order, Monthly QAT Minutes & Quality Policy frame',
        marathiMeansOfVerification: 'QAT स्थापना आदेश, मासिक बैठक इतिवृत्त व गुणवत्ता धोरण फलक',
      },
      {
        description: 'Periodic NQAS Internal Assessment conducted across all 6 departments with Gap Closure Action Plan',
        marathiCheckpoint: 'सर्व ६ विभागांचे नियमित NQAS अंतर्गत मूल्यांकन करून त्रुटी निवारण कृती आराखडा (Gap Closure) राबवला जातो का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'Internal Assessment Score Card & CAPA / Gap Closure Tracker',
        marathiMeansOfVerification: 'अंतर्गत मूल्यांकन स्कोअर कार्ड व त्रुटी निवारण कृती आराखडा',
      },
    ],
  },
  {
    meCode: 'ME G2.3',
    standardCode: 'G2',
    areaCode: 'G',
    measurableElement: 'Employee Satisfaction Survey (ESS) & Staff Welfare Measures',
    marathiMeasurableElement: 'कर्मचारी समाधान सर्वेक्षण (ESS) व कर्मचारी कल्याण उपक्रम',
    points: [
      {
        description: 'Bi-annual Employee Satisfaction Survey (ESS) conducted, analyzed & improvement actions documented',
        marathiCheckpoint: 'दर ६ महिन्यांनी कर्मचारी समाधान सर्वेक्षण (ESS) करून विश्लेषण व सुधारणा कार्यवाही केली जाते का?',
        assessmentMethod: 'RR/SI',
        meansOfVerification: 'Employee Satisfaction Survey forms, Score Analysis & Action Plan',
        marathiMeansOfVerification: 'कर्मचारी समाधान सर्वेक्षण अहवाल व कार्यवाही नोंद',
      },
    ],
  },
  {
    meCode: 'ME H4.1',
    standardCode: 'H4',
    areaCode: 'H',
    measurableElement: 'Facility-Wide Service Quality Indicators — Overall PSS, ESS, Staff Attendance & RKS Utilization',
    marathiMeasurableElement: 'संस्थात्मक सेवा गुणवत्ता निर्देशांक — एकूण PSS, ESS, कर्मचारी उपस्थिती व निधी विनियोग',
    points: [
      {
        description: 'Monthly dashboard of Overall PHC Score, Department Scores, PSS/ESS Scores, Equipment Uptime & Budget Utilization',
        marathiCheckpoint: 'मासिक एकूण PHC स्कोअर, विभागनिहाय प्रगती, PSS/ESS गुण व निधी विनियोग निर्देशांक मोजले जातात का?',
        assessmentMethod: 'RR',
        meansOfVerification: 'PHC Monthly Quality Dashboard & QAT Review Minutes',
        marathiMeansOfVerification: 'मासिक PHC गुणवत्ता डॅशबोर्ड व QAT आढावा इतिवृत्त',
      },
    ],
  },
];

// Build records for each of the 6 departments
export const OPD_RECORDS_2026: NqasMisalRecord[] = buildDepartmentRecords('opd', OPD_SEEDS);
export const IPD_RECORDS_2026: NqasMisalRecord[] = buildDepartmentRecords('ipd', IPD_SEEDS);
export const LABOUR_RECORDS_2026: NqasMisalRecord[] = buildDepartmentRecords('labour', LABOUR_SEEDS);
export const LABORATORY_RECORDS_2026: NqasMisalRecord[] = buildDepartmentRecords('laboratory', LABORATORY_SEEDS);
export const GENERAL_RECORDS_2026: NqasMisalRecord[] = buildDepartmentRecords('general', GENERAL_SEEDS);

export const DEPARTMENT_RECORDS_MAP: Record<DepartmentId, NqasMisalRecord[]> = {
  opd: OPD_RECORDS_2026,
  ipd: IPD_RECORDS_2026,
  labour: LABOUR_RECORDS_2026,
  laboratory: LABORATORY_RECORDS_2026,
  nhp: NQAS_RECORDS_2026,
  general: GENERAL_RECORDS_2026,
};

export const ALL_PHC_RECORDS_2026: NqasMisalRecord[] = [
  ...OPD_RECORDS_2026,
  ...IPD_RECORDS_2026,
  ...LABOUR_RECORDS_2026,
  ...LABORATORY_RECORDS_2026,
  ...NQAS_RECORDS_2026,
  ...GENERAL_RECORDS_2026,
];

export const ALL_PHC_POINTS_2026: NqasReferencePoint[] = ALL_PHC_RECORDS_2026.flatMap(
  (r) => r.points
);

// Fast authoritative O(1) lookup tables for strict server-side & client-side department isolation
const POINT_ID_TO_DEPT = new Map<string, DepartmentId>();
const RECORD_NO_TO_DEPT = new Map<string, DepartmentId>();

for (const deptId of DEPARTMENT_IDS) {
  for (const rec of DEPARTMENT_RECORDS_MAP[deptId]) {
    RECORD_NO_TO_DEPT.set(rec.recordNo, deptId);
    for (const pt of rec.points) {
      POINT_ID_TO_DEPT.set(pt.id, deptId);
    }
  }
}

export function getRecordsForDepartment(deptId: DepartmentId): NqasMisalRecord[] {
  return DEPARTMENT_RECORDS_MAP[deptId] || [];
}

export function getPointsForDepartment(deptId: DepartmentId): NqasReferencePoint[] {
  return getRecordsForDepartment(deptId).flatMap((r) => r.points);
}

export function resolveDepartmentForPointId(pointId: string): DepartmentId | null {
  if (!pointId) return null;
  const direct = POINT_ID_TO_DEPT.get(pointId);
  if (direct) return direct;
  if (pointId.startsWith('OPD_')) return 'opd';
  if (pointId.startsWith('IPD_')) return 'ipd';
  if (pointId.startsWith('LR_')) return 'labour';
  if (pointId.startsWith('LAB_')) return 'laboratory';
  if (pointId.startsWith('GEN_')) return 'general';
  if (pointId.startsWith('ME_')) return 'nhp';
  return null;
}

export function resolveDepartmentForRecordNo(recordNo: string): DepartmentId | null {
  if (!recordNo) return null;
  const direct = RECORD_NO_TO_DEPT.get(recordNo);
  if (direct) return direct;
  if (recordNo.startsWith('OPD ')) return 'opd';
  if (recordNo.startsWith('IPD ')) return 'ipd';
  if (recordNo.startsWith('LR ')) return 'labour';
  if (recordNo.startsWith('LAB ')) return 'laboratory';
  if (recordNo.startsWith('GEN ')) return 'general';
  if (recordNo.startsWith('ME ')) return 'nhp';
  return null;
}

export interface DepartmentScoreSummary {
  departmentId: DepartmentId;
  code: string;
  name: string;
  shortName: string;
  marathiName: string;
  totalRecords: number;
  totalPoints: number;
  completedPoints: number;
  pendingPoints: number;
  scorePercentage: number;
  uploadedFiles: number;
}

export interface StandardScoreSummary {
  code: string;
  areaCode: string;
  areaTitle: string;
  title: string;
  totalPoints: number;
  completedPoints: number;
  scorePercentage: number;
}

export interface AreaScoreSummary {
  areaCode: string;
  title: string;
  marathiTitle: string;
  totalPoints: number;
  completedPoints: number;
  pendingPoints: number;
  scorePercentage: number;
}

export interface PhcScoreCardSummary {
  overallPhcScore: number;
  totalDepartments: number;
  totalRecords: number;
  totalPoints: number;
  completedPoints: number;
  pendingPoints: number;
  totalUploadedFiles: number;
  byDepartment: DepartmentScoreSummary[];
  byArea: AreaScoreSummary[];
  byStandard: StandardScoreSummary[];
}

function isPointDone(
  pointId: string,
  filesByPoint: Record<string, EvidenceFile[]>,
  pointNotes?: Record<string, string>
): boolean {
  const files = filesByPoint[pointId];
  const hasFile = Array.isArray(files) && files.length > 0;
  const hasNote = Boolean(pointNotes && pointNotes[pointId] && pointNotes[pointId].trim().length > 0);
  return hasFile || hasNote;
}

/**
 * Computes the complete Integrated PHC Score Card mirroring PHC_Toolkit_19March20:
 * - Overall PHC Score
 * - All 6 Department Scores (OPD, IPD, Labour Room, Laboratory, NHP, General Admin)
 * - Area of Concern A–H Scores
 * - All 46 Standards (A1–H4) Scores
 */
export function computePhcScoreCard(
  filesByPoint: Record<string, EvidenceFile[]>,
  pointNotes?: Record<string, string>,
  recordsByDept: Record<DepartmentId, NqasMisalRecord[]> = DEPARTMENT_RECORDS_MAP
): PhcScoreCardSummary {
  const byDepartment: DepartmentScoreSummary[] = NQAS_DEPARTMENTS.map((dept) => {
    const recs = recordsByDept[dept.id] || [];
    const pts = recs.flatMap((r) => r.points);
    let completed = 0;
    let uploadedFiles = 0;
    for (const pt of pts) {
      uploadedFiles += (filesByPoint[pt.id] || []).length;
      if (isPointDone(pt.id, filesByPoint, pointNotes)) {
        completed += 1;
      }
    }
    const total = pts.length;
    return {
      departmentId: dept.id,
      code: dept.code,
      name: dept.name,
      shortName: dept.shortName,
      marathiName: dept.marathiName,
      totalRecords: recs.length,
      totalPoints: total,
      completedPoints: completed,
      pendingPoints: total - completed,
      scorePercentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      uploadedFiles,
    };
  });

  const allRecs = NQAS_DEPARTMENTS.flatMap((d) => recordsByDept[d.id] || []);
  const allPts = allRecs.flatMap((r) => r.points);

  const totalPoints = allPts.length;
  const completedPoints = byDepartment.reduce((s, d) => s + d.completedPoints, 0);
  const pendingPoints = totalPoints - completedPoints;
  const totalUploadedFiles = byDepartment.reduce((s, d) => s + d.uploadedFiles, 0);
  const overallPhcScore =
    byDepartment.length > 0
      ? Math.round(
          byDepartment.reduce((s, d) => s + d.scorePercentage, 0) / byDepartment.length
        )
      : 0;

  const byArea: AreaScoreSummary[] = AREAS_OF_CONCERN.map((area) => {
    const areaPts = allPts.filter((p) => p.areaCode === area.code);
    const done = areaPts.filter((p) => isPointDone(p.id, filesByPoint, pointNotes)).length;
    const total = areaPts.length;
    return {
      areaCode: area.code,
      title: area.title,
      marathiTitle: area.marathiTitle,
      totalPoints: total,
      completedPoints: done,
      pendingPoints: total - done,
      scorePercentage: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  });

  const byStandard: StandardScoreSummary[] = PHC_STANDARDS_A_TO_H.map((std) => {
    const stdPts = allPts.filter((p) => p.standardCode === std.code);
    const done = stdPts.filter((p) => isPointDone(p.id, filesByPoint, pointNotes)).length;
    const total = stdPts.length;
    return {
      code: std.code,
      areaCode: std.areaCode,
      areaTitle: std.areaTitle,
      title: std.title,
      totalPoints: total,
      completedPoints: done,
      scorePercentage: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  });

  return {
    overallPhcScore,
    totalDepartments: NQAS_DEPARTMENTS.length,
    totalRecords: allRecs.length,
    totalPoints,
    completedPoints,
    pendingPoints,
    totalUploadedFiles,
    byDepartment,
    byArea,
    byStandard,
  };
}
