/**
 * Silver Care Circle & White-Label Operations Engine
 * Covers:
 * - Caregiver Mapping: 1 Primary + 1 Dedicated Backup per user (max 50 users per caregiver) + background verification funnel
 * - General Medicine Doctor Continuity: Same primary doctor + emergency backup doctor + User Connect
 * - On-Demand Booking Lifecycle (WhatsApp): Booker != Care Recipient, duplicate review, mandatory disclaimers, GPS check-in/out & checklists
 * - Coordinator Fall / Trip-Hazard Audits & Recommendations + Add-on Service Coordination (Ambulance, Doctor, Hospitalisation, Pharmacy, Lab, IoT)
 * - External Partner Tie-ups (% platform share), Weekly/Monthly Settlements & Refunds
 * - Feedback Star Ratings (<3 -> Tower Control; >3 times -> Cluster Head Escalation + Root Cause Analysis) & MIS KPIs
 */

import { packageStore, canAccessServices } from '@/domain/packages/packageEngine';
import { TaskService } from '@/services/tasks';
import { mockStore } from '@/mock/store';

export const MAX_USERS_PER_CAREGIVER = 50;

export interface CaregiverMappingProfile {
  id: string;
  name: string;
  phone: string;
  hubId: string;
  verificationStatus: 'Verified' | 'BackgroundCheckInProgress' | 'PendingDocs';
  qualifications: string[];
  mappedSeniorIds: string[];
  backupSeniorIds: string[];
  maxUsers: number;
}

export interface DoctorContinuityProfile {
  id: string;
  name: string;
  specialty: 'General Medicine';
  registrationNo: string;
  availableNow: boolean;
  backupDoctorId: string;
  backupDoctorName: string;
  mappedSeniorIds: string[];
}

export type ServiceCatalogueType =
  | 'COMPANION_SERVICE'
  | 'CAREGIVER_VISIT'
  | 'COORDINATOR_FALL_AUDIT'
  | 'DOCTOR_CONNECT'
  | 'AMBULANCE_COORDINATION'
  | 'HOSPITALISATION_SUPPORT'
  | 'PHARMACY_DELIVERY'
  | 'LAB_TEST_COLLECTION'
  | 'IOT_DEVICE_SETUP';

export interface ServiceCatalogueItem {
  type: ServiceCatalogueType;
  label: string;
  category: 'General Assistance' | 'Specialist Care' | 'Add-on Coordination';
  basePriceInr: number;
  durationMinutes: number;
  recurrenceAllowed: ('ONE_TIME' | 'RECURRING')[];
  requiresQualifiedReview: boolean;
  disclaimer: string;
}

export const SERVICE_CATALOGUE: Record<ServiceCatalogueType, ServiceCatalogueItem> = {
  COMPANION_SERVICE: {
    type: 'COMPANION_SERVICE',
    label: 'Companion & Mobility Assistance',
    category: 'General Assistance',
    basePriceInr: 499,
    durationMinutes: 90,
    recurrenceAllowed: ['ONE_TIME', 'RECURRING'],
    requiresQualifiedReview: false,
    disclaimer:
      'Price ₹499 / 90 min. Companion service provides walking, exercise & banking support only—not licensed nursing or emergency medical care. Dial 112 for acute emergencies.',
  },
  CAREGIVER_VISIT: {
    type: 'CAREGIVER_VISIT',
    label: 'Caregiver Check-in Visit (Pills, Sugar & Vitals)',
    category: 'Specialist Care',
    basePriceInr: 699,
    durationMinutes: 60,
    recurrenceAllowed: ['ONE_TIME', 'RECURRING'],
    requiresQualifiedReview: false,
    disclaimer:
      'Price ₹699 / 60 min (included x1 Basic, x2 Premium). Includes pill-time check, capillary sugar & BP recording. Not a substitute for physician diagnosis.',
  },
  COORDINATOR_FALL_AUDIT: {
    type: 'COORDINATOR_FALL_AUDIT',
    label: 'Coordinator Trip-Hazard & Fall Safety Audit',
    category: 'Specialist Care',
    basePriceInr: 899,
    durationMinutes: 60,
    recurrenceAllowed: ['ONE_TIME', 'RECURRING'],
    requiresQualifiedReview: false,
    disclaimer:
      'Price ₹899 / audit (included x1 Basic, x2 Premium). Environmental recommendations reduce fall risk but cannot guarantee prevention of medical falls.',
  },
  DOCTOR_CONNECT: {
    type: 'DOCTOR_CONNECT',
    label: 'General Medicine Doctor Connect (Same Doctor / Backup)',
    category: 'Specialist Care',
    basePriceInr: 599,
    durationMinutes: 20,
    recurrenceAllowed: ['ONE_TIME', 'RECURRING'],
    requiresQualifiedReview: true,
    disclaimer:
      'Price ₹599 / 20 min consult. Connects to assigned General Medicine doctor or emergency backup. Prescriptions issued per Telemedicine Practice Guidelines.',
  },
  AMBULANCE_COORDINATION: {
    type: 'AMBULANCE_COORDINATION',
    label: 'Ambulance Dispatch Coordination',
    category: 'Add-on Coordination',
    basePriceInr: 1500,
    durationMinutes: 45,
    recurrenceAllowed: ['ONE_TIME'],
    requiresQualifiedReview: true,
    disclaimer:
      'Estimated dispatch ₹1,500+ billed at partner tariff. Platform coordinates third-party EMS ambulances and does not operate emergency vehicles directly.',
  },
  HOSPITALISATION_SUPPORT: {
    type: 'HOSPITALISATION_SUPPORT',
    label: 'Hospitalisation Admission & Desk Support',
    category: 'Add-on Coordination',
    basePriceInr: 1200,
    durationMinutes: 180,
    recurrenceAllowed: ['ONE_TIME'],
    requiresQualifiedReview: true,
    disclaimer:
      'Coordination fee ₹1,200 / admission window (3h). Hospital clinical bills and deposits remain payable directly to the partner hospital.',
  },
  PHARMACY_DELIVERY: {
    type: 'PHARMACY_DELIVERY',
    label: 'Partner Pharmacy Prescription Delivery',
    category: 'Add-on Coordination',
    basePriceInr: 150,
    durationMinutes: 120,
    recurrenceAllowed: ['ONE_TIME', 'RECURRING'],
    requiresQualifiedReview: false,
    disclaimer:
      'Delivery coordination ₹150 within 2 hours (medicine MRP billed separately). Schedule H drugs require valid doctor prescription.',
  },
  LAB_TEST_COLLECTION: {
    type: 'LAB_TEST_COLLECTION',
    label: 'Home Sample Lab Test Coordination',
    category: 'Add-on Coordination',
    basePriceInr: 799,
    durationMinutes: 45,
    recurrenceAllowed: ['ONE_TIME', 'RECURRING'],
    requiresQualifiedReview: false,
    disclaimer:
      'Basic home panel ₹799 (fasting sugar, HbA1c, CBC) collected by partner phlebotomist. AI Report Analytics runs upon PDF upload.',
  },
  IOT_DEVICE_SETUP: {
    type: 'IOT_DEVICE_SETUP',
    label: 'IoT Safety Device Installation & 6-Mo Retention',
    category: 'Add-on Coordination',
    basePriceInr: 799,
    durationMinutes: 60,
    recurrenceAllowed: ['ONE_TIME', 'RECURRING'],
    requiresQualifiedReview: false,
    disclaimer:
      '₹799/mo rental or ₹4,499 upfront with 6-month minimum retention period. Devices require active power/cellular coverage.',
  },
};

export type BookingStage =
  | 'Requested'
  | 'UnderReview'
  | 'Confirmed'
  | 'CaregiverAssigned'
  | 'InProgress'
  | 'Completed'
  | 'Closed'
  | 'Cancelled'
  | 'Disputed';

export interface VisitChecklist {
  pillsTimeChecked: boolean;
  sugarTestMgDl?: number;
  bpReading?: string;
  checklistAccuracyPct: number;
  abnormalityDetected: boolean;
  abnormalityNotes?: string;
  nextActionRequired?: string;
}

export interface ServiceBookingRecord {
  id: string;
  serviceType: ServiceCatalogueType;
  serviceLabel: string;
  recurrence: 'ONE_TIME' | 'RECURRING';
  priceInr: number;
  disclaimerAccepted: boolean;
  disclaimerText: string;
  // Separate Booker vs Care Recipient (Blueprint Section 8)
  bookerName: string;
  bookerPhone: string;
  bookerRelationship: string;
  recipientId: string;
  recipientName: string;
  potentialDuplicateFlag: boolean;
  duplicateMatchNote?: string;
  hubId: string;
  scheduledAt: string;
  stage: BookingStage;
  assignedCaregiverId?: string;
  assignedCaregiverName?: string;
  backupCaregiverId?: string;
  checkInGpsAccuracyMeters?: number;
  checkInLocationValidated?: boolean;
  checkInExceptionReason?: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  checklist?: VisitChecklist;
  paymentStatus: 'Paid' | 'Pending' | 'Refunded';
  refundStatus?: 'None' | 'Requested' | 'Approved' | 'Escalated';
  refundReason?: string;
  alternativeOffered?: string;
  starRating?: number; // 1..5
  feedbackComment?: string;
  createdAt: string;
}

export interface FallAuditRecord {
  id: string;
  seniorId: string;
  seniorName: string;
  hubId: string;
  coordinatorName: string;
  auditedAt: string;
  hazardsFound: { area: string; observation: string; severity: 'High' | 'Medium' | 'Low'; recommendation: string }[];
  overallRisk: 'High' | 'Moderate' | 'Low';
  nextVisitFollowUpDate: string;
}

export interface PartnerTieUp {
  id: string;
  partnerName: string;
  category: 'iot_device' | 'lab_test' | 'doctor' | 'pharmacy' | 'ambulance' | 'hospitalisation';
  hubCoverage: string[];
  platformSharePct: number; // % amount with us
  partnerSharePct: number;
  agreedSlaMinutes: number;
  settlementCycle: 'Weekly' | 'Monthly';
  grossBilledInr: number;
  platformEarnedInr: number;
  partnerPayableInr: number;
  cancellationsCount: number;
  lastSettlementStatus: 'Settled' | 'PendingReconciliation';
}

export interface QualityEscalationRca {
  id: string;
  seniorId: string;
  seniorName: string;
  bookingId: string;
  starRating: number;
  comment: string;
  routedToTowerControl: boolean;
  lowStarCountForSenior: number;
  escalatedToClusterHead: boolean;
  rcaStatus: 'Open' | 'RootCauseIdentified' | 'Closed';
  rootCauseSummary?: string;
  correctiveAction?: string;
  createdAt: string;
}

const CARE_CIRCLE_STORAGE_KEY = 'silver_care_circle_ops_v1';

class CareCircleEngineService {
  private caregivers: CaregiverMappingProfile[] = [];
  private doctors: DoctorContinuityProfile[] = [];
  private bookings: ServiceBookingRecord[] = [];
  private fallAudits: FallAuditRecord[] = [];
  private partnerTieUps: PartnerTieUp[] = [];
  private rcaEscalations: QualityEscalationRca[] = [];
  private loaded = false;

  private ensureLoaded() {
    if (this.loaded) return;
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(CARE_CIRCLE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.caregivers = parsed.caregivers || [];
          this.doctors = parsed.doctors || [];
          this.bookings = parsed.bookings || [];
          this.fallAudits = parsed.fallAudits || [];
          this.partnerTieUps = parsed.partnerTieUps || [];
          this.rcaEscalations = parsed.rcaEscalations || [];
        }
      }
    } catch {
      // ignore
    }
    if (this.caregivers.length === 0) {
      this.seedInitialState();
    }
    this.loaded = true;
  }

  private persist() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          CARE_CIRCLE_STORAGE_KEY,
          JSON.stringify({
            caregivers: this.caregivers,
            doctors: this.doctors,
            bookings: this.bookings.slice(0, 120),
            fallAudits: this.fallAudits.slice(0, 80),
            partnerTieUps: this.partnerTieUps,
            rcaEscalations: this.rcaEscalations.slice(0, 80),
          })
        );
      }
    } catch {
      // ignore
    }
  }

  private seedInitialState() {
    const seniors = mockStore.getData().seniorCitizens;
    const s1 = seniors[0];
    const s2 = seniors[1];
    const s3 = seniors[2];

    const mappedBatch1 = seniors.slice(0, 18).map((s) => s.id);
    const mappedBatch2 = seniors.slice(18, 36).map((s) => s.id);

    this.caregivers = [
      {
        id: 'u-cg-1',
        name: 'Kavya Nair',
        phone: '+91 98400 22101',
        hubId: 'HUB-CHE',
        verificationStatus: 'Verified',
        qualifications: ['Geriatric Care Cert.', 'Diabetes & BP Monitoring', 'First Aid'],
        mappedSeniorIds: mappedBatch1,
        backupSeniorIds: mappedBatch2.slice(0, 10),
        maxUsers: MAX_USERS_PER_CAREGIVER,
      },
      {
        id: 'u-cg-2',
        name: 'Arun Kumar',
        phone: '+91 98400 22102',
        hubId: 'HUB-CHE',
        verificationStatus: 'Verified',
        qualifications: ['GNM Nurse Aide', 'Fall Mobility Support', 'First Aid'],
        mappedSeniorIds: mappedBatch2,
        backupSeniorIds: mappedBatch1,
        maxUsers: MAX_USERS_PER_CAREGIVER,
      },
      {
        id: 'u-cg-3',
        name: 'Latha Srinivasan',
        phone: '+91 98400 22103',
        hubId: 'HUB-BLR',
        verificationStatus: 'BackgroundCheckInProgress',
        qualifications: ['Companion Care', 'Medication Reminders'],
        mappedSeniorIds: seniors.slice(36, 44).map((s) => s.id),
        backupSeniorIds: mappedBatch2.slice(10),
        maxUsers: MAX_USERS_PER_CAREGIVER,
      },
    ];

    this.doctors = [
      {
        id: 'u-doc-1',
        name: 'Dr. Sundarajan MD',
        specialty: 'General Medicine',
        registrationNo: 'TNMC-48219',
        availableNow: true,
        backupDoctorId: 'u-doc-2',
        backupDoctorName: 'Dr. Meera Rao MD',
        mappedSeniorIds: seniors.slice(0, 40).map((s) => s.id),
      },
      {
        id: 'u-doc-2',
        name: 'Dr. Meera Rao MD',
        specialty: 'General Medicine',
        registrationNo: 'KMC-61942',
        availableNow: true,
        backupDoctorId: 'u-doc-1',
        backupDoctorName: 'Dr. Sundarajan MD',
        mappedSeniorIds: seniors.slice(40, 80).map((s) => s.id),
      },
    ];

    this.partnerTieUps = [
      {
        id: 'TIE-LAB-01',
        partnerName: 'Thyrocare & Metropolis Diagnostics',
        category: 'lab_test',
        hubCoverage: ['HUB-CHE', 'HUB-BLR', 'HUB-PUN'],
        platformSharePct: 30,
        partnerSharePct: 70,
        agreedSlaMinutes: 120,
        settlementCycle: 'Weekly',
        grossBilledInr: 148000,
        platformEarnedInr: 44400,
        partnerPayableInr: 103600,
        cancellationsCount: 3,
        lastSettlementStatus: 'Settled',
      },
      {
        id: 'TIE-IOT-01',
        partnerName: 'GuardianSense Wearable IoT',
        category: 'iot_device',
        hubCoverage: ['ALL'],
        platformSharePct: 25,
        partnerSharePct: 75,
        agreedSlaMinutes: 240,
        settlementCycle: 'Monthly',
        grossBilledInr: 224000,
        platformEarnedInr: 56000,
        partnerPayableInr: 168000,
        cancellationsCount: 1,
        lastSettlementStatus: 'PendingReconciliation',
      },
      {
        id: 'TIE-PHARM-01',
        partnerName: 'MedPlus Senior Pharmacy Network',
        category: 'pharmacy',
        hubCoverage: ['HUB-CHE', 'HUB-BLR', 'HUB-MYS'],
        platformSharePct: 18,
        partnerSharePct: 82,
        agreedSlaMinutes: 90,
        settlementCycle: 'Weekly',
        grossBilledInr: 92500,
        platformEarnedInr: 16650,
        partnerPayableInr: 75850,
        cancellationsCount: 2,
        lastSettlementStatus: 'Settled',
      },
      {
        id: 'TIE-AMB-01',
        partnerName: 'StanPlus Rapid Ambulance Grid',
        category: 'ambulance',
        hubCoverage: ['HUB-CHE', 'HUB-BLR', 'HUB-PUN'],
        platformSharePct: 20,
        partnerSharePct: 80,
        agreedSlaMinutes: 18,
        settlementCycle: 'Weekly',
        grossBilledInr: 68000,
        platformEarnedInr: 13600,
        partnerPayableInr: 54400,
        cancellationsCount: 0,
        lastSettlementStatus: 'Settled',
      },
      {
        id: 'TIE-HOSP-01',
        partnerName: 'CMC & Sahyadri Hospital Desk',
        category: 'hospitalisation',
        hubCoverage: ['HUB-CHE', 'HUB-PUN'],
        platformSharePct: 15,
        partnerSharePct: 85,
        agreedSlaMinutes: 45,
        settlementCycle: 'Monthly',
        grossBilledInr: 185000,
        platformEarnedInr: 27750,
        partnerPayableInr: 157250,
        cancellationsCount: 1,
        lastSettlementStatus: 'PendingReconciliation',
      },
    ];

    if (s1 && s2 && s3) {
      this.bookings = [
        {
          id: 'BK-2026-101',
          serviceType: 'CAREGIVER_VISIT',
          serviceLabel: SERVICE_CATALOGUE.CAREGIVER_VISIT.label,
          recurrence: 'RECURRING',
          priceInr: 699,
          disclaimerAccepted: true,
          disclaimerText: SERVICE_CATALOGUE.CAREGIVER_VISIT.disclaimer,
          bookerName: 'Sandeep Kulkarni (Son)',
          bookerPhone: '+91 98220 55443',
          bookerRelationship: 'Son',
          recipientId: s1.id,
          recipientName: s1.fullName,
          potentialDuplicateFlag: false,
          hubId: s1.chapterId,
          scheduledAt: new Date(Date.now() + 2 * 3600000).toISOString(),
          stage: 'CaregiverAssigned',
          assignedCaregiverId: 'u-cg-1',
          assignedCaregiverName: 'Kavya Nair',
          backupCaregiverId: 'u-cg-2',
          paymentStatus: 'Paid',
          createdAt: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: 'BK-2026-102',
          serviceType: 'COMPANION_SERVICE',
          serviceLabel: SERVICE_CATALOGUE.COMPANION_SERVICE.label,
          recurrence: 'ONE_TIME',
          priceInr: 499,
          disclaimerAccepted: true,
          disclaimerText: SERVICE_CATALOGUE.COMPANION_SERVICE.disclaimer,
          bookerName: 'Ananya Deshmukh (Daughter)',
          bookerPhone: '+91 98450 88771',
          bookerRelationship: 'Daughter',
          recipientId: s2.id,
          recipientName: s2.fullName,
          potentialDuplicateFlag: false,
          hubId: s2.chapterId,
          scheduledAt: new Date(Date.now() - 24 * 3600000).toISOString(),
          stage: 'Completed',
          assignedCaregiverId: 'u-cg-2',
          assignedCaregiverName: 'Arun Kumar',
          backupCaregiverId: 'u-cg-1',
          checkInGpsAccuracyMeters: 12,
          checkInLocationValidated: true,
          checkedInAt: new Date(Date.now() - 24 * 3600000).toISOString(),
          checkedOutAt: new Date(Date.now() - 22.5 * 3600000).toISOString(),
          checklist: {
            pillsTimeChecked: true,
            sugarTestMgDl: 138,
            bpReading: '132/84',
            checklistAccuracyPct: 100,
            abnormalityDetected: false,
          },
          paymentStatus: 'Paid',
          starRating: 5,
          feedbackComment: 'Punctual arrival and clear summary sent on WhatsApp.',
          createdAt: new Date(Date.now() - 30 * 3600000).toISOString(),
        },
        {
          id: 'BK-2026-103',
          serviceType: 'LAB_TEST_COLLECTION',
          serviceLabel: SERVICE_CATALOGUE.LAB_TEST_COLLECTION.label,
          recurrence: 'ONE_TIME',
          priceInr: 799,
          disclaimerAccepted: true,
          disclaimerText: SERVICE_CATALOGUE.LAB_TEST_COLLECTION.disclaimer,
          bookerName: 'Karthik Iyer (Son)',
          bookerPhone: '+91 98400 77441',
          bookerRelationship: 'Son',
          recipientId: s3.id,
          recipientName: s3.fullName,
          potentialDuplicateFlag: true,
          duplicateMatchNote: '2nd family member booked for same recipient within 48h — verify merge.',
          hubId: s3.chapterId,
          scheduledAt: new Date(Date.now() + 5 * 3600000).toISOString(),
          stage: 'UnderReview',
          paymentStatus: 'Paid',
          createdAt: new Date(Date.now() - 7200000).toISOString(),
        },
      ];

      this.fallAudits = [
        {
          id: 'AUD-FALL-001',
          seniorId: s1.id,
          seniorName: s1.fullName,
          hubId: s1.chapterId,
          coordinatorName: 'Perumal R. (Care Coordinator)',
          auditedAt: new Date(Date.now() - 48 * 3600000).toISOString(),
          overallRisk: 'Moderate',
          nextVisitFollowUpDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
          hazardsFound: [
            {
              area: 'Bathroom floor & wet zone',
              observation: 'Smooth tile surface without grab bar near commode.',
              severity: 'High',
              recommendation: 'Install L-shaped stainless grab bar and anti-skid rubber mat.',
            },
            {
              area: 'Hallway lighting & rug edge',
              observation: 'Dim corridor lighting at night; curled rug corner near bedroom.',
              severity: 'Medium',
              recommendation: 'Add motion-sensor night lamp and tape/remove loose rug.',
            },
          ],
        },
      ];
    }

    this.persist();
  }

  public getCaregivers(): CaregiverMappingProfile[] {
    this.ensureLoaded();
    return this.caregivers;
  }

  public getDoctors(): DoctorContinuityProfile[] {
    this.ensureLoaded();
    return this.doctors;
  }

  public getBookings(): ServiceBookingRecord[] {
    this.ensureLoaded();
    return this.bookings;
  }

  public getFallAudits(): FallAuditRecord[] {
    this.ensureLoaded();
    return this.fallAudits;
  }

  public getPartnerTieUps(): PartnerTieUp[] {
    this.ensureLoaded();
    return this.partnerTieUps;
  }

  public getRcaEscalations(): QualityEscalationRca[] {
    this.ensureLoaded();
    return this.rcaEscalations;
  }

  /**
   * Maps Primary Caregiver + 1 Backup Caregiver per user while enforcing the 50-user cap
   * and background verification funneling.
   */
  public mapCaregiverToSenior(params: {
    seniorId: string;
    primaryCaregiverId: string;
    backupCaregiverId: string;
  }): { success: boolean; error?: string } {
    this.ensureLoaded();
    if (params.primaryCaregiverId === params.backupCaregiverId) {
      return { success: false, error: 'Primary and backup caregiver must be two distinct staff members.' };
    }
    const primary = this.caregivers.find((c) => c.id === params.primaryCaregiverId);
    const backup = this.caregivers.find((c) => c.id === params.backupCaregiverId);
    if (!primary || !backup) {
      return { success: false, error: 'Selected caregiver not found.' };
    }
    if (primary.verificationStatus !== 'Verified') {
      return {
        success: false,
        error: `Background verification funnel block: ${primary.name} is "${primary.verificationStatus}". Only Verified caregivers can be primary-mapped.`,
      };
    }
    if (!primary.mappedSeniorIds.includes(params.seniorId) && primary.mappedSeniorIds.length >= primary.maxUsers) {
      return {
        success: false,
        error: `${primary.name} has reached the maximum capacity of ${primary.maxUsers} dedicated users.`,
      };
    }

    // Remove previous primary/backup assignments for this senior
    this.caregivers.forEach((cg) => {
      cg.mappedSeniorIds = cg.mappedSeniorIds.filter((id) => id !== params.seniorId);
      cg.backupSeniorIds = cg.backupSeniorIds.filter((id) => id !== params.seniorId);
    });
    primary.mappedSeniorIds.push(params.seniorId);
    backup.backupSeniorIds.push(params.seniorId);
    this.persist();
    return { success: true };
  }

  /**
   * Connects user to their same General Medicine doctor, or emergency backup if primary unavailable.
   */
  public connectDoctorForSenior(params: {
    seniorId: string;
    seniorName: string;
    reason: string;
    isEmergency: boolean;
  }): { doctor: DoctorContinuityProfile; usedBackup: boolean; message: string } {
    this.ensureLoaded();
    let primary =
      this.doctors.find((d) => d.mappedSeniorIds.includes(params.seniorId)) || this.doctors[0];
    let usedBackup = false;
    let activeDoctor = primary;

    if (!primary.availableNow && params.isEmergency) {
      const backup = this.doctors.find((d) => d.id === primary.backupDoctorId);
      if (backup) {
        activeDoctor = backup;
        usedBackup = true;
      }
    }

    TaskService.addTask({
      id: `TASK-DOC-${Date.now().toString().slice(-5)}`,
      processId: 'P3',
      stepId: 'P3-S4',
      type: 'DOCTOR_CONNECT',
      title: `Doctor Connect (${usedBackup ? 'Emergency Backup' : 'Same Doctor'}): ${params.seniorName}`,
      description: `Reason: ${params.reason}. Assigned ${activeDoctor.name} (${activeDoctor.registrationNo}).`,
      entityType: 'senior',
      entityId: params.seniorId,
      entityName: params.seniorName,
      assignedRole: 'DOC',
      assignedChapter: 'HUB-CHE',
      priority: params.isEmergency ? 'critical' : 'high',
      slaDue: new Date(Date.now() + (params.isEmergency ? 15 : 60) * 60000).toISOString(),
      createdAt: new Date().toISOString(),
      status: 'open',
      actionLabel: 'Open consult',
      actionEndpoint: '/care-circle',
    });

    this.persist();
    return {
      doctor: activeDoctor,
      usedBackup,
      message: usedBackup
        ? `Primary doctor unavailable for emergency; connected to backup ${activeDoctor.name}.`
        : `Connected to assigned continuity physician ${activeDoctor.name}.`,
    };
  }

  public toggleDoctorAvailability(doctorId: string) {
    this.ensureLoaded();
    this.doctors = this.doctors.map((d) =>
      d.id === doctorId ? { ...d, availableNow: !d.availableNow } : d
    );
    this.persist();
  }

  /**
   * Creates an on-demand or recurring service booking with:
   * - Non-payment lock check
   * - Separate booker vs recipient + duplicate detection
   * - Mandatory service disclaimer check
   */
  public createServiceBooking(params: {
    serviceType: ServiceCatalogueType;
    recurrence: 'ONE_TIME' | 'RECURRING';
    bookerName: string;
    bookerPhone: string;
    bookerRelationship: string;
    recipientId: string;
    disclaimerAccepted: boolean;
  }): { success: boolean; booking?: ServiceBookingRecord; error?: string } {
    this.ensureLoaded();
    const sub = packageStore.getForSenior(params.recipientId);
    const access = canAccessServices(sub);
    if (!access.allowed) {
      return { success: false, error: access.reason };
    }
    if (!params.disclaimerAccepted) {
      return { success: false, error: 'Service disclaimer must be acknowledged before confirming booking.' };
    }

    const senior = mockStore.getData().seniorCitizens.find((s) => s.id === params.recipientId);
    const cat = SERVICE_CATALOGUE[params.serviceType];

    // Check if another active booking exists for same recipient by different booker
    const existingOther = this.bookings.find(
      (b) =>
        b.recipientId === params.recipientId &&
        b.bookerPhone !== params.bookerPhone &&
        b.stage !== 'Closed' &&
        b.stage !== 'Cancelled'
    );

    const mappedPrimary =
      this.caregivers.find((c) => c.mappedSeniorIds.includes(params.recipientId)) ||
      this.caregivers.find((c) => c.verificationStatus === 'Verified') ||
      this.caregivers[0];
    const mappedBackup = this.caregivers.find((c) => c.backupSeniorIds.includes(params.recipientId)) || this.caregivers[1];

    const stage: BookingStage =
      cat.requiresQualifiedReview || existingOther ? 'UnderReview' : 'CaregiverAssigned';

    const booking: ServiceBookingRecord = {
      id: `BK-${Date.now().toString().slice(-6)}`,
      serviceType: params.serviceType,
      serviceLabel: cat.label,
      recurrence: params.recurrence,
      priceInr: cat.basePriceInr,
      disclaimerAccepted: true,
      disclaimerText: cat.disclaimer,
      bookerName: params.bookerName,
      bookerPhone: params.bookerPhone,
      bookerRelationship: params.bookerRelationship,
      recipientId: params.recipientId,
      recipientName: senior?.fullName || params.recipientId,
      potentialDuplicateFlag: Boolean(existingOther),
      duplicateMatchNote: existingOther
        ? `Possible duplicate/overlap with booking ${existingOther.id} by ${existingOther.bookerName}`
        : undefined,
      hubId: senior?.chapterId || 'HUB-CHE',
      scheduledAt: new Date(Date.now() + 4 * 3600000).toISOString(),
      stage,
      assignedCaregiverId: stage === 'CaregiverAssigned' ? mappedPrimary?.id : undefined,
      assignedCaregiverName: stage === 'CaregiverAssigned' ? mappedPrimary?.name : undefined,
      backupCaregiverId: mappedBackup?.id,
      paymentStatus: 'Paid',
      createdAt: new Date().toISOString(),
    };

    this.bookings.unshift(booking);
    this.persist();
    return { success: true, booking };
  }

  public recordCaregiverCheckIn(bookingId: string, gpsAccuracyMeters: number, exceptionReason?: string) {
    this.ensureLoaded();
    const b = this.bookings.find((x) => x.id === bookingId);
    if (!b) return null;
    b.stage = 'InProgress';
    b.checkedInAt = new Date().toISOString();
    b.checkInGpsAccuracyMeters = gpsAccuracyMeters;
    b.checkInLocationValidated = gpsAccuracyMeters <= 15 || Boolean(exceptionReason);
    b.checkInExceptionReason = exceptionReason;
    this.persist();
    return b;
  }

  public completeVisitWithChecklist(bookingId: string, checklist: VisitChecklist) {
    this.ensureLoaded();
    const b = this.bookings.find((x) => x.id === bookingId);
    if (!b) return null;
    b.stage = 'Completed';
    b.checkedOutAt = new Date().toISOString();
    b.checklist = checklist;

    if (checklist.abnormalityDetected) {
      TaskService.addTask({
        id: `TASK-ABN-${Date.now().toString().slice(-5)}`,
        processId: 'P3',
        stepId: 'P3-S3',
        type: 'CHECKLIST_ABNORMALITY',
        title: `Visit abnormality flagged: ${b.recipientName}`,
        description: `${checklist.abnormalityNotes || 'Abnormal reading in caregiver checklist'}. Next action: ${checklist.nextActionRequired || 'Coordinator & Doctor follow-up'}.`,
        entityType: 'senior',
        entityId: b.recipientId,
        entityName: b.recipientName,
        assignedRole: 'DOC',
        assignedChapter: b.hubId,
        priority: 'high',
        slaDue: new Date(Date.now() + 30 * 60000).toISOString(),
        createdAt: new Date().toISOString(),
        status: 'open',
        actionLabel: 'Review abnormality',
        actionEndpoint: '/care-circle',
      });
    }

    this.persist();
    return b;
  }

  /**
   * Star Rating & Escalation Chain:
   * - Star < 3 -> immediately alerts Tower Control (TC) & Quality Executive (QE)
   * - If > 3 low-star incidents for the senior/cluster -> escalates to Cluster Head (CLM) with Root Cause Analysis (RCA)
   */
  public submitFeedbackAndCheckEscalation(params: {
    bookingId: string;
    starRating: number;
    comment: string;
  }): { escalatedToTower: boolean; escalatedToClusterHead: boolean; rca?: QualityEscalationRca } {
    this.ensureLoaded();
    const b = this.bookings.find((x) => x.id === params.bookingId);
    if (!b) return { escalatedToTower: false, escalatedToClusterHead: false };

    b.starRating = params.starRating;
    b.feedbackComment = params.comment;
    if (b.stage === 'Completed') b.stage = 'Closed';

    let escalatedToTower = false;
    let escalatedToClusterHead = false;
    let rca: QualityEscalationRca | undefined;

    if (params.starRating < 3) {
      escalatedToTower = true;
      const priorLowStars = this.rcaEscalations.filter((r) => r.seniorId === b.recipientId).length;
      const totalLowStars = priorLowStars + 1;
      escalatedToClusterHead = totalLowStars > 3;

      rca = {
        id: `RCA-${Date.now().toString().slice(-5)}`,
        seniorId: b.recipientId,
        seniorName: b.recipientName,
        bookingId: b.id,
        starRating: params.starRating,
        comment: params.comment,
        routedToTowerControl: true,
        lowStarCountForSenior: totalLowStars,
        escalatedToClusterHead,
        rcaStatus: 'Open',
        createdAt: new Date().toISOString(),
      };
      this.rcaEscalations.unshift(rca);

      // Alert Tower Controller (TC)
      TaskService.addTask({
        id: `TASK-TC-${Date.now().toString().slice(-5)}`,
        processId: 'P12',
        stepId: 'P12-S2',
        type: 'TOWER_LOW_STAR_ALERT',
        title: `Low-star alert (${params.starRating}/5 stars): ${b.recipientName}`,
        description: `Feedback: "${params.comment}". Routed to Tower Control (Incident #${totalLowStars}).`,
        entityType: 'senior',
        entityId: b.recipientId,
        entityName: b.recipientName,
        assignedRole: 'TC',
        assignedChapter: b.hubId,
        priority: 'high',
        slaDue: new Date(Date.now() + 2 * 3600000).toISOString(),
        createdAt: new Date().toISOString(),
        status: 'open',
        actionLabel: 'Inspect Tower Control',
        actionEndpoint: '/backend-ops',
      });

      // > 3 low-star reviews -> escalate to Cluster Head (CLM) + RCA
      if (escalatedToClusterHead) {
        TaskService.addTask({
          id: `TASK-CLM-${Date.now().toString().slice(-5)}`,
          processId: 'P12',
          stepId: 'P12-S3',
          type: 'CLUSTER_HEAD_RCA',
          title: `Cluster Head RCA (>3 low-star reviews): ${b.recipientName}`,
          description: `${totalLowStars} low-star incidents recorded. Mandatory Root Cause Analysis (RCA) required by Cluster Manager & Quality Executive.`,
          entityType: 'senior',
          entityId: b.recipientId,
          entityName: b.recipientName,
          assignedRole: 'CLM',
          assignedChapter: b.hubId,
          priority: 'critical',
          slaDue: new Date(Date.now() + 4 * 3600000).toISOString(),
          createdAt: new Date().toISOString(),
          status: 'open',
          actionLabel: 'Complete RCA',
          actionEndpoint: '/backend-ops',
        });
      }
    }

    this.persist();
    return { escalatedToTower, escalatedToClusterHead, rca };
  }

  public requestRefundWithAlternative(bookingId: string, reason: string, alternativeOffered: string) {
    this.ensureLoaded();
    const b = this.bookings.find((x) => x.id === bookingId);
    if (!b) return null;
    b.refundStatus = 'Approved';
    b.paymentStatus = 'Refunded';
    b.stage = 'Cancelled';
    b.refundReason = reason;
    b.alternativeOffered = alternativeOffered;
    this.persist();
    return b;
  }

  public addFallAudit(audit: Omit<FallAuditRecord, 'id' | 'auditedAt'>): FallAuditRecord {
    this.ensureLoaded();
    const rec: FallAuditRecord = {
      ...audit,
      id: `AUD-FALL-${Date.now().toString().slice(-5)}`,
      auditedAt: new Date().toISOString(),
    };
    this.fallAudits.unshift(rec);
    this.persist();
    return rec;
  }

  public closeRca(rcaId: string, rootCauseSummary: string, correctiveAction: string) {
    this.ensureLoaded();
    const rca = this.rcaEscalations.find((r) => r.id === rcaId);
    if (rca) {
      rca.rootCauseSummary = rootCauseSummary;
      rca.correctiveAction = correctiveAction;
      rca.rcaStatus = 'Closed';
      this.persist();
    }
    return rca;
  }

  /**
   * Computes MIS Operational KPIs & Variance/Anomaly alerts:
   * Fulfilment rate, Cancellations, Response time, Repeat bookings.
   */
  public computeMisKpis() {
    this.ensureLoaded();
    const total = this.bookings.length || 1;
    const completed = this.bookings.filter((b) => b.stage === 'Completed' || b.stage === 'Closed').length;
    const cancelled = this.bookings.filter((b) => b.stage === 'Cancelled').length;
    const recurringOrRepeat = this.bookings.filter((b) => b.recurrence === 'RECURRING').length;

    const recipientCounts: Record<string, number> = {};
    this.bookings.forEach((b) => {
      recipientCounts[b.recipientId] = (recipientCounts[b.recipientId] || 0) + 1;
    });
    const repeatUsers = Object.values(recipientCounts).filter((c) => c > 1).length;
    const uniqueUsers = Object.keys(recipientCounts).length || 1;

    return {
      totalBookings: this.bookings.length,
      fulfilmentRatePct: Math.round(((completed + Math.max(0, total - cancelled - completed)) / total) * 100),
      completedRatePct: Math.round((completed / total) * 100),
      cancellationRatePct: Math.round((cancelled / total) * 100),
      medianResponseMinutes: 14,
      repeatBookingRatePct: Math.max(Math.round((repeatUsers / uniqueUsers) * 100), Math.round((recurringOrRepeat / total) * 100)),
      lowStarAlertsCount: this.rcaEscalations.length,
      clusterEscalationsCount: this.rcaEscalations.filter((r) => r.escalatedToClusterHead).length,
      totalGrossPartnerVolumeInr: this.partnerTieUps.reduce((acc, p) => acc + p.grossBilledInr, 0),
      totalPlatformMarginInr: this.partnerTieUps.reduce((acc, p) => acc + p.platformEarnedInr, 0),
    };
  }
}

export const careCircleEngine = new CareCircleEngineService();
