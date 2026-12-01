/**
 * IoT Elder Safety Monitoring & Auto-SOS Engine
 * Manages Fall Detection Pendants, Smart Vitals Watches, Motion Sensors,
 * and Smart Pill Dispensers with automated designation-based emergency dispatch.
 */

import { mockStore } from '@/mock/store';
import { eventQueue } from '@/mock/eventQueue';
import { TaskService } from '@/services/tasks';
import { teamDispatchService, AssignmentDecision } from '@/domain/routing/teamAssignment';

export type IotDeviceType = 'FALL_PENDANT' | 'SMART_WATCH' | 'MOTION_SENSOR' | 'PILL_DISPENSER';

export type IotEventType =
  | 'HARD_FALL_DETECTED'
  | 'HEART_RATE_SPIKE'
  | 'PROLONGED_INACTIVITY'
  | 'LOW_BATTERY'
  | 'DEVICE_OFFLINE';

export interface IotDevice {
  id: string;
  serialNumber: string;
  deviceType: IotDeviceType;
  deviceLabel: string;
  seniorId: string;
  seniorName: string;
  chapterId: string;
  batteryPct: number;
  signalStrength: 'Strong' | 'Fair' | 'Weak';
  status: 'Online' | 'Alert Triggered' | 'Low Battery' | 'Offline';
  lastHeartbeatAt: string;
  lastTelemetrySummary: string;
}

export interface IotTelemetryEvent {
  id: string;
  deviceId: string;
  deviceLabel: string;
  seniorId: string;
  seniorName: string;
  chapterId: string;
  eventType: IotEventType;
  severity: 'critical' | 'high' | 'warning';
  summary: string;
  timestamp: string;
  autoSosId?: string;
  assignmentDecision?: AssignmentDecision;
}

const IOT_STORAGE_KEY = 'whitelabel_iot_devices_v1';

class IotSafetyService {
  private devices: IotDevice[] = [];
  private events: IotTelemetryEvent[] = [];
  private loaded = false;

  private ensureLoaded() {
    if (this.loaded) return;
    try {
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem(IOT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          this.devices = parsed.devices || [];
          this.events = parsed.events || [];
        }
      }
    } catch {
      this.devices = [];
      this.events = [];
    }
    if (this.devices.length === 0) {
      this.seedDevices();
    }
    this.loaded = true;
  }

  private persist() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(
          IOT_STORAGE_KEY,
          JSON.stringify({
            devices: this.devices,
            events: this.events.slice(0, 80),
          })
        );
      }
    } catch {
      // ignore
    }
  }

  private seedDevices() {
    const seniors = mockStore.getData().seniorCitizens.slice(0, 12);
    const types: { type: IotDeviceType; label: string; summary: string }[] = [
      { type: 'FALL_PENDANT', label: 'Guardian Fall Pendant v2', summary: 'Accelerometer normal · 0 falls' },
      { type: 'SMART_WATCH', label: 'CarePulse Wrist Monitor', summary: 'HR 74 bpm · SpO2 97%' },
      { type: 'MOTION_SENSOR', label: 'Ambient Room Activity Node', summary: 'Active movement 14m ago' },
      { type: 'PILL_DISPENSER', label: 'Smart Pillbox Dispenser', summary: 'Morning dose taken at 08:12' },
    ];

    this.devices = seniors.map((senior, idx) => {
      const spec = types[idx % types.length];
      const isLowBatt = idx === 4;
      const isOffline = idx === 7;
      return {
        id: `IOT-${100 + idx}`,
        serialNumber: `SN-${spec.type.slice(0, 3)}-${8800 + idx}`,
        deviceType: spec.type,
        deviceLabel: spec.label,
        seniorId: senior.id,
        seniorName: senior.fullName,
        chapterId: senior.chapterId,
        batteryPct: isLowBatt ? 14 : isOffline ? 0 : 72 + (idx * 3) % 25,
        signalStrength: isOffline ? 'Weak' : idx % 3 === 0 ? 'Fair' : 'Strong',
        status: isLowBatt ? 'Low Battery' : isOffline ? 'Offline' : 'Online',
        lastHeartbeatAt: new Date(Date.now() - (isOffline ? 190 : idx * 4) * 60000).toISOString(),
        lastTelemetrySummary: isOffline ? 'Heartbeat missed > 3h' : spec.summary,
      };
    });

    this.events = [
      {
        id: 'IOT-EV-SEED-1',
        deviceId: this.devices[4]?.id || 'IOT-104',
        deviceLabel: this.devices[4]?.deviceLabel || 'Guardian Fall Pendant v2',
        seniorId: this.devices[4]?.seniorId || 'snr-005',
        seniorName: this.devices[4]?.seniorName || 'Senior Member',
        chapterId: this.devices[4]?.chapterId || 'HUB-PUN',
        eventType: 'LOW_BATTERY',
        severity: 'warning',
        summary: 'Wearable battery dropped below 15%. Caretaker notified via WhatsApp to charge device.',
        timestamp: new Date(Date.now() - 45 * 60000).toISOString(),
      },
    ];
    this.persist();
  }

  public listDevices(): IotDevice[] {
    this.ensureLoaded();
    return this.devices;
  }

  public listEvents(): IotTelemetryEvent[] {
    this.ensureLoaded();
    return this.events;
  }

  public registerDeviceForSenior(seniorId: string, deviceType: IotDeviceType): IotDevice {
    this.ensureLoaded();
    const senior = mockStore.getData().seniorCitizens.find((s) => s.id === seniorId);
    const labelMap: Record<IotDeviceType, string> = {
      FALL_PENDANT: 'Guardian Fall Pendant v2',
      SMART_WATCH: 'CarePulse Wrist Monitor',
      MOTION_SENSOR: 'Ambient Room Activity Node',
      PILL_DISPENSER: 'Smart Pillbox Dispenser',
    };
    const dev: IotDevice = {
      id: `IOT-${Date.now().toString().slice(-4)}`,
      serialNumber: `SN-${deviceType.slice(0, 3)}-${Math.floor(1000 + Math.random() * 9000)}`,
      deviceType,
      deviceLabel: labelMap[deviceType],
      seniorId,
      seniorName: senior?.fullName || 'Senior Member',
      chapterId: senior?.chapterId || 'HUB-PUN',
      batteryPct: 100,
      signalStrength: 'Strong',
      status: 'Online',
      lastHeartbeatAt: new Date().toISOString(),
      lastTelemetrySummary: 'Paired & calibrated cleanly',
    };
    this.devices.unshift(dev);
    this.persist();
    return dev;
  }

  public simulateEvent(deviceId: string, eventType: IotEventType): IotTelemetryEvent {
    this.ensureLoaded();
    const device = this.devices.find((d) => d.id === deviceId) || this.devices[0];
    const nowIso = new Date().toISOString();

    let severity: IotTelemetryEvent['severity'] = 'warning';
    let summary = '';
    let autoSosId: string | undefined;
    let assignmentDecision: AssignmentDecision | undefined;

    if (eventType === 'HARD_FALL_DETECTED') {
      severity = 'critical';
      summary = `3-axis impact spike (4.2G) followed by zero recovery motion on ${device.deviceLabel}. Automatic SOS raised.`;
      device.status = 'Alert Triggered';
      device.lastTelemetrySummary = 'CRITICAL: Hard fall detected';
    } else if (eventType === 'HEART_RATE_SPIKE') {
      severity = 'critical';
      summary = `Sustained tachycardia (HR 138 bpm, SpO2 88%) streamed by ${device.deviceLabel}. Immediate response dispatched.`;
      device.status = 'Alert Triggered';
      device.lastTelemetrySummary = 'CRITICAL: HR 138 bpm / SpO2 88%';
    } else if (eventType === 'PROLONGED_INACTIVITY') {
      severity = 'high';
      summary = `No room/wearable motion detected for 8.5 hours during daytime hours.`;
      device.status = 'Alert Triggered';
      device.lastTelemetrySummary = 'HIGH: 8.5h inactivity check needed';
    } else if (eventType === 'LOW_BATTERY') {
      severity = 'warning';
      summary = `Device battery at 11%. Automated reminder queued to caretaker & family.`;
      device.status = 'Low Battery';
      device.batteryPct = 11;
      device.lastTelemetrySummary = 'Low battery (11%)';
    } else {
      severity = 'warning';
      summary = `No cellular/BLE gateway ping received in last 120 minutes.`;
      device.status = 'Offline';
      device.signalStrength = 'Weak';
      device.lastTelemetrySummary = 'Gateway connection lost';
    }

    device.lastHeartbeatAt = nowIso;

    if (severity === 'critical' || severity === 'high') {
      const senior = mockStore.getData().seniorCitizens.find((s) => s.id === device.seniorId);
      assignmentDecision = teamDispatchService.assignByDesignation({
        triggerType: severity === 'critical' ? 'IOT_FALL_DETECTED' : 'VITALS_ANOMALY',
        entityId: device.id,
        seniorId: device.seniorId,
        seniorName: device.seniorName,
        chapterId: device.chapterId,
        regionId: senior?.regionId,
        preferredLanguage: senior?.preferredLanguage,
      });

      if (severity === 'critical') {
        autoSosId = `SOS-IOT-${Date.now().toString().slice(-6)}`;
        mockStore.updateData((draft) => {
          draft.sosEvents.unshift({
            id: autoSosId!,
            seniorId: device.seniorId,
            seniorName: device.seniorName,
            chapterId: device.chapterId,
            status: 'TRIGGERED',
            triggeredAt: nowIso,
            latencyMs: 68,
            networkStatus: 'Online',
            isDrill: false,
            assignedResponderId: assignmentDecision?.assignedUserId,
            assigneeId: assignmentDecision?.assignedUserId,
            assigneeName: `${assignmentDecision?.assignedName} (${assignmentDecision?.designationTitle})`,
            notes: `[IoT ${eventType}] ${device.deviceLabel} (${device.serialNumber}): ${summary}`,
          });
        });

        eventQueue.enqueue('SOS_TRIGGERED', {
          sosEventId: autoSosId,
          seniorId: device.seniorId,
          seniorName: device.seniorName,
          source: `IOT_${eventType}`,
          latencyMs: 68,
        });
      }

      TaskService.addTask({
        id: `TASK-IOT-${Date.now().toString().slice(-5)}`,
        processId: 'P2',
        stepId: 'P2-S2',
        type: 'IOT_SAFETY_ALERT',
        title: `IoT ${eventType.replace(/_/g, ' ')}: ${device.seniorName}`,
        description: `${summary} Auto-assigned to ${assignmentDecision.assignedName} (${assignmentDecision.designationTitle}).`,
        entityType: autoSosId ? 'case' : 'senior',
        entityId: autoSosId || device.seniorId,
        entityName: device.seniorName,
        assignedRole: assignmentDecision.role,
        assignedChapter: device.chapterId,
        priority: severity === 'critical' ? 'critical' : 'high',
        slaDue: new Date(Date.now() + (severity === 'critical' ? 2 : 30) * 60000).toISOString(),
        createdAt: nowIso,
        status: 'open',
        actionLabel: autoSosId ? 'Open SOS case' : 'Check device alert',
        actionEndpoint: autoSosId ? '/sos' : '/iot-safety',
      });
    }

    mockStore.writeAudit(
      'system-iot',
      'IoT Safety Gateway',
      'SA',
      severity === 'critical' ? 'ESCALATE' : 'UPDATE',
      'SOS',
      autoSosId || device.id,
      `IoT Telemetry [${eventType}] from ${device.deviceLabel} for ${device.seniorName}.${
        assignmentDecision
          ? ` Assigned ${assignmentDecision.assignedName} (${assignmentDecision.designationTitle}).`
          : ''
      }`
    );

    const ev: IotTelemetryEvent = {
      id: `IOT-EV-${Date.now().toString(36).toUpperCase()}`,
      deviceId: device.id,
      deviceLabel: device.deviceLabel,
      seniorId: device.seniorId,
      seniorName: device.seniorName,
      chapterId: device.chapterId,
      eventType,
      severity,
      summary,
      timestamp: nowIso,
      autoSosId,
      assignmentDecision,
    };

    this.events.unshift(ev);
    this.persist();
    return ev;
  }

  public clearDeviceAlert(deviceId: string) {
    this.ensureLoaded();
    const dev = this.devices.find((d) => d.id === deviceId);
    if (dev) {
      dev.status = 'Online';
      dev.batteryPct = Math.max(dev.batteryPct, 85);
      dev.signalStrength = 'Strong';
      dev.lastTelemetrySummary = 'Resolved & calibrated normal';
      dev.lastHeartbeatAt = new Date().toISOString();
      this.persist();
    }
  }
}

export const iotSafetyService = new IotSafetyService();
