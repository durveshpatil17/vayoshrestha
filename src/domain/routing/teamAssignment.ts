/**
 * Designation-Based Team Assignment & Escalation Routing Engine
 * Automatically matches emergency triggers, IoT fall alerts, AI report findings,
 * and home-visit requests to the appropriate care team member by designation,
 * active shift availability, geographic hub, and current workload.
 */

import { RoleCode } from '@/permissions/matrix';

export type StaffDesignation =
  | 'DUTY_PARAMEDIC'
  | 'CARE_NURSE'
  | 'MEDICAL_OFFICER'
  | 'CARE_COORDINATOR'
  | 'FIELD_CAREGIVER'
  | 'ESCALATION_SUPERVISOR';

export type DispatchTriggerType =
  | 'SOS_EMERGENCY'
  | 'IOT_FALL_DETECTED'
  | 'AI_CRITICAL_REPORT'
  | 'AI_HIGH_FINDING'
  | 'VITALS_ANOMALY'
  | 'MONTHLY_HOME_VISIT';

export interface StaffRosterMember {
  userId: string;
  fullName: string;
  role: RoleCode;
  designation: StaffDesignation;
  designationTitle: string;
  chapterId: string;
  regionId: string;
  shift: string;
  shiftStatus: 'ON_DUTY' | 'STANDBY' | 'OFF_DUTY';
  activeCases: number;
  maxConcurrentCases: number;
  languages: string[];
  phone: string;
}

export interface AssignmentDecision {
  id: string;
  triggerType: DispatchTriggerType;
  entityId: string;
  seniorId: string;
  seniorName: string;
  chapterId: string;
  assignedUserId: string;
  assignedName: string;
  designation: StaffDesignation;
  designationTitle: string;
  role: RoleCode;
  shift: string;
  matchScore: number;
  reason: string;
  escalationChain: { designation: StaffDesignation; title: string; slaMinutes: number }[];
  timestamp: string;
}

export const DESIGNATION_LABELS: Record<StaffDesignation, string> = {
  DUTY_PARAMEDIC: 'Emergency Paramedic',
  CARE_NURSE: 'Registered Care Nurse',
  MEDICAL_OFFICER: 'On-Call Medical Officer',
  CARE_COORDINATOR: 'Dedicated Care Coordinator',
  FIELD_CAREGIVER: 'Field Caregiver (Home Visits)',
  ESCALATION_SUPERVISOR: 'Shift Escalation Supervisor',
};

export const TRIGGER_DESIGNATION_POLICY: Record<
  DispatchTriggerType,
  {
    label: string;
    preferredOrder: StaffDesignation[];
    slaMinutes: number;
  }
> = {
  SOS_EMERGENCY: {
    label: 'Emergency SOS Trigger',
    preferredOrder: ['DUTY_PARAMEDIC', 'CARE_NURSE', 'ESCALATION_SUPERVISOR'],
    slaMinutes: 2,
  },
  IOT_FALL_DETECTED: {
    label: 'IoT Fall / Wearable Alert',
    preferredOrder: ['DUTY_PARAMEDIC', 'FIELD_CAREGIVER', 'CARE_NURSE'],
    slaMinutes: 2,
  },
  AI_CRITICAL_REPORT: {
    label: 'AI Critical Lab Report Escalation',
    preferredOrder: ['MEDICAL_OFFICER', 'CARE_NURSE', 'ESCALATION_SUPERVISOR'],
    slaMinutes: 10,
  },
  AI_HIGH_FINDING: {
    label: 'AI High-Risk Biomarker Finding',
    preferredOrder: ['CARE_NURSE', 'CARE_COORDINATOR', 'MEDICAL_OFFICER'],
    slaMinutes: 30,
  },
  VITALS_ANOMALY: {
    label: 'Daily Vitals Anomaly',
    preferredOrder: ['CARE_NURSE', 'CARE_COORDINATOR'],
    slaMinutes: 60,
  },
  MONTHLY_HOME_VISIT: {
    label: 'Scheduled Monthly Home Visit',
    preferredOrder: ['FIELD_CAREGIVER', 'CARE_NURSE'],
    slaMinutes: 1440,
  },
};

export const DEFAULT_TEAM_ROSTER: StaffRosterMember[] = [
  {
    userId: 'u-ct-1',
    fullName: 'Dr. Kavita Swaminathan',
    role: 'CT',
    designation: 'MEDICAL_OFFICER',
    designationTitle: DESIGNATION_LABELS.MEDICAL_OFFICER,
    chapterId: 'HUB-BLR',
    regionId: 'REG-S',
    shift: '08:00 - 20:00 IST',
    shiftStatus: 'ON_DUTY',
    activeCases: 2,
    maxConcurrentCases: 8,
    languages: ['English', 'Kannada', 'Tamil', 'Hindi'],
    phone: '+91 98450 33112',
  },
  {
    userId: 'u-ct-para-1',
    fullName: 'Rohan Deshpande',
    role: 'CT',
    designation: 'DUTY_PARAMEDIC',
    designationTitle: DESIGNATION_LABELS.DUTY_PARAMEDIC,
    chapterId: 'HUB-PUN',
    regionId: 'REG-W',
    shift: '06:00 - 18:00 IST',
    shiftStatus: 'ON_DUTY',
    activeCases: 1,
    maxConcurrentCases: 6,
    languages: ['Marathi', 'Hindi', 'English'],
    phone: '+91 98220 77881',
  },
  {
    userId: 'u-ct-nurse-1',
    fullName: 'Anjali Kulkarni',
    role: 'CT',
    designation: 'CARE_NURSE',
    designationTitle: DESIGNATION_LABELS.CARE_NURSE,
    chapterId: 'HUB-PUN',
    regionId: 'REG-W',
    shift: '08:00 - 20:00 IST',
    shiftStatus: 'ON_DUTY',
    activeCases: 2,
    maxConcurrentCases: 10,
    languages: ['Marathi', 'Hindi', 'English'],
    phone: '+91 98220 77882',
  },
  {
    userId: 'u-ct-para-2',
    fullName: 'Vikram Gowda',
    role: 'CT',
    designation: 'DUTY_PARAMEDIC',
    designationTitle: DESIGNATION_LABELS.DUTY_PARAMEDIC,
    chapterId: 'HUB-BLR',
    regionId: 'REG-S',
    shift: '06:00 - 18:00 IST',
    shiftStatus: 'ON_DUTY',
    activeCases: 1,
    maxConcurrentCases: 6,
    languages: ['Kannada', 'English', 'Hindi'],
    phone: '+91 98450 44110',
  },
  {
    userId: 'u-cm-pun',
    fullName: 'Sunita Patil',
    role: 'CM',
    designation: 'ESCALATION_SUPERVISOR',
    designationTitle: DESIGNATION_LABELS.ESCALATION_SUPERVISOR,
    chapterId: 'HUB-PUN',
    regionId: 'REG-W',
    shift: '08:00 - 18:00 IST',
    shiftStatus: 'ON_DUTY',
    activeCases: 1,
    maxConcurrentCases: 12,
    languages: ['Marathi', 'Hindi', 'English'],
    phone: '+91 98220 11223',
  },
  {
    userId: 'u-vf-pun',
    fullName: 'Pooja Shinde',
    role: 'VF',
    designation: 'FIELD_CAREGIVER',
    designationTitle: DESIGNATION_LABELS.FIELD_CAREGIVER,
    chapterId: 'HUB-PUN',
    regionId: 'REG-W',
    shift: '09:00 - 18:00 IST',
    shiftStatus: 'ON_DUTY',
    activeCases: 3,
    maxConcurrentCases: 12,
    languages: ['Marathi', 'Hindi'],
    phone: '+91 98220 44551',
  },
  {
    userId: 'u-cm-blr',
    fullName: 'Meenakshi Iyer',
    role: 'CM',
    designation: 'CARE_COORDINATOR',
    designationTitle: DESIGNATION_LABELS.CARE_COORDINATOR,
    chapterId: 'HUB-BLR',
    regionId: 'REG-S',
    shift: '08:00 - 18:00 IST',
    shiftStatus: 'ON_DUTY',
    activeCases: 2,
    maxConcurrentCases: 10,
    languages: ['Kannada', 'Tamil', 'English'],
    phone: '+91 98450 55992',
  },
  {
    userId: 'u-ra-1',
    fullName: 'Suresh Menon',
    role: 'RA',
    designation: 'ESCALATION_SUPERVISOR',
    designationTitle: DESIGNATION_LABELS.ESCALATION_SUPERVISOR,
    chapterId: 'HUB-BLR',
    regionId: 'REG-S',
    shift: '24x7 Escalation',
    shiftStatus: 'STANDBY',
    activeCases: 0,
    maxConcurrentCases: 15,
    languages: ['English', 'Tamil', 'Kannada', 'Hindi'],
    phone: '+91 98450 99001',
  },
];

const DISPATCH_STORAGE_KEY = 'whitelabel_team_dispatches_v1';

class TeamDispatchService {
  private roster: StaffRosterMember[] = [...DEFAULT_TEAM_ROSTER];
  private history: AssignmentDecision[] = [];
  private loaded = false;

  private ensureLoaded() {
    if (this.loaded) return;
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(DISPATCH_STORAGE_KEY);
        if (raw) {
          this.history = JSON.parse(raw);
        }
      }
    } catch {
      this.history = [];
    }
    this.loaded = true;
  }

  private persist() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(DISPATCH_STORAGE_KEY, JSON.stringify(this.history.slice(0, 100)));
      }
    } catch {
      // ignore
    }
  }

  public getRoster(): StaffRosterMember[] {
    return this.roster;
  }

  public getDispatchHistory(): AssignmentDecision[] {
    this.ensureLoaded();
    return this.history;
  }

  public updateShiftStatus(userId: string, shiftStatus: StaffRosterMember['shiftStatus']) {
    this.roster = this.roster.map((m) => (m.userId === userId ? { ...m, shiftStatus } : m));
  }

  /**
   * Scores and selects the optimal care team member based on designation policy,
   * active shift status, hub/region affinity, and available capacity.
   */
  public assignByDesignation(params: {
    triggerType: DispatchTriggerType;
    entityId: string;
    seniorId: string;
    seniorName: string;
    chapterId: string;
    regionId?: string;
    preferredLanguage?: string;
  }): AssignmentDecision {
    this.ensureLoaded();
    const policy = TRIGGER_DESIGNATION_POLICY[params.triggerType];
    const candidates = this.roster.filter((m) => m.shiftStatus !== 'OFF_DUTY');
    const pool = candidates.length > 0 ? candidates : this.roster;

    let bestMember = pool[0];
    let bestScore = -1;

    for (const member of pool) {
      let score = 0;

      // 1. Designation priority rank (primary designation = +50, secondary = +30, tertiary = +15)
      const rankIdx = policy.preferredOrder.indexOf(member.designation);
      if (rankIdx === 0) score += 50;
      else if (rankIdx === 1) score += 30;
      else if (rankIdx === 2) score += 15;
      else score += 5;

      // 2. Hub / region proximity
      if (member.chapterId === params.chapterId) score += 25;
      else if (params.regionId && member.regionId === params.regionId) score += 12;

      // 3. Shift availability
      if (member.shiftStatus === 'ON_DUTY') score += 20;
      else if (member.shiftStatus === 'STANDBY') score += 8;

      // 4. Language & workload headroom
      if (params.preferredLanguage && member.languages.includes(params.preferredLanguage)) {
        score += 5;
      }
      const headroom = Math.max(0, member.maxConcurrentCases - member.activeCases);
      score += Math.min(10, headroom);

      if (score > bestScore) {
        bestScore = score;
        bestMember = member;
      }
    }

    bestMember.activeCases += 1;

    const escalationChain = policy.preferredOrder.map((des, idx) => ({
      designation: des,
      title: DESIGNATION_LABELS[des],
      slaMinutes: policy.slaMinutes * (idx + 1),
    }));

    const decision: AssignmentDecision = {
      id: `DSP-${Date.now().toString(36).toUpperCase()}`,
      triggerType: params.triggerType,
      entityId: params.entityId,
      seniorId: params.seniorId,
      seniorName: params.seniorName,
      chapterId: params.chapterId,
      assignedUserId: bestMember.userId,
      assignedName: bestMember.fullName,
      designation: bestMember.designation,
      designationTitle: bestMember.designationTitle,
      role: bestMember.role,
      shift: bestMember.shift,
      matchScore: Math.min(100, bestScore),
      reason: `Matched ${bestMember.designationTitle} (${bestMember.shiftStatus.replace('_', ' ')}) for ${policy.label} at ${params.chapterId} with ${bestMember.maxConcurrentCases - bestMember.activeCases} capacity slots remaining.`,
      escalationChain,
      timestamp: new Date().toISOString(),
    };

    this.history.unshift(decision);
    this.persist();
    return decision;
  }
}

export const teamDispatchService = new TeamDispatchService();
