import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Container, MetricTile, MessageStrip, StatusIndicator } from '@/ui';
import { Button } from '@/components/ui/Button';
import { useTenantStore } from '@/store/tenantStore';
import {
  iotSafetyService,
  IotDevice,
  IotEventType,
  IotTelemetryEvent,
} from '@/domain/iot/iotEngine';
import { Shield, Battery, Radio, AlertOctagon, CheckCircle2, Activity } from 'lucide-react';

export const IotSafetyPage: React.FC = () => {
  const { config } = useTenantStore();
  const [devices, setDevices] = useState<IotDevice[]>(iotSafetyService.listDevices());
  const [events, setEvents] = useState<IotTelemetryEvent[]>(iotSafetyService.listEvents());
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(devices[0]?.id || '');
  const [selectedEventType, setSelectedEventType] = useState<IotEventType>('HARD_FALL_DETECTED');
  const [latestAlert, setLatestAlert] = useState<IotTelemetryEvent | null>(null);

  const handleSimulate = () => {
    if (!selectedDeviceId) return;
    const ev = iotSafetyService.simulateEvent(selectedDeviceId, selectedEventType);
    setDevices([...iotSafetyService.listDevices()]);
    setEvents([...iotSafetyService.listEvents()]);
    setLatestAlert(ev);
  };

  const handleClearAlert = (deviceId: string) => {
    iotSafetyService.clearDeviceAlert(deviceId);
    setDevices([...iotSafetyService.listDevices()]);
  };

  const onlineCount = devices.filter((d) => d.status === 'Online').length;
  const alertCount = devices.filter((d) => d.status === 'Alert Triggered').length;
  const attentionCount = devices.filter((d) => d.status === 'Low Battery' || d.status === 'Offline').length;

  return (
    <div className="space-y-6 pb-16">
      <PageHeader
        title="IoT safety & fall monitoring"
        description="Real-time wearable fall pendants, smart vitals watches, and ambient safety sensors with automated SOS & team dispatch"
        breadcrumbs={[
          { label: 'Emergency', to: '/w/emergency' },
          { label: 'IoT safety' },
        ]}
      />

      {latestAlert && (
        <MessageStrip
          type={latestAlert.severity === 'critical' ? 'negative' : 'critical'}
          title={
            latestAlert.assignmentDecision
              ? `IoT Alert -> Assigned ${latestAlert.assignmentDecision.assignedName} (${latestAlert.assignmentDecision.designationTitle})`
              : `IoT Telemetry Event: ${latestAlert.eventType.replace(/_/g, ' ')}`
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{latestAlert.summary}</span>
            {latestAlert.autoSosId && (
              <Link to="/sos" className="text-accent font-semibold underline">
                Open Live SOS Board ({latestAlert.autoSosId})
              </Link>
            )}
          </div>
        </MessageStrip>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Paired IoT devices" value={devices.length} status="informative" statusLine="Pendants, watches & sensors" />
        <MetricTile label="Online & healthy" value={onlineCount} status="positive" statusLine="Heartbeat active" />
        <MetricTile label="Active safety alerts" value={alertCount} status={alertCount > 0 ? 'negative' : 'positive'} statusLine="Auto-routed to Duty Paramedic" />
        <MetricTile label="Battery / offline warnings" value={attentionCount} status={attentionCount > 0 ? 'critical' : 'positive'} statusLine="Proactive device maintenance" />
      </div>

      {/* IoT Event Simulator */}
      <Container
        title="Simulate IoT safety telemetry event"
        subtitle="Test automated fall detection, tachycardia spikes, inactivity alerts, or low-battery warnings"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="text-xs">
            <label className="font-semibold text-text block mb-1.5">
              Target device & {config.terms.memberSingular.toLowerCase()}
            </label>
            <select
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              className="w-full h-10 px-3 rounded-control border border-border bg-surface text-sm text-text"
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.seniorName} · {d.deviceLabel} ({d.serialNumber})
                </option>
              ))}
            </select>
          </div>
          <div className="text-xs">
            <label className="font-semibold text-text block mb-1.5">Telemetry trigger</label>
            <select
              value={selectedEventType}
              onChange={(e) => setSelectedEventType(e.target.value as IotEventType)}
              className="w-full h-10 px-3 rounded-control border border-border bg-surface text-sm text-text"
            >
              <option value="HARD_FALL_DETECTED">Hard fall detected (Auto-SOS + Paramedic)</option>
              <option value="HEART_RATE_SPIKE">Heart rate / SpO2 spike (Auto-SOS + Paramedic)</option>
              <option value="PROLONGED_INACTIVITY">Prolonged inactivity 8.5h (High check-in)</option>
              <option value="LOW_BATTERY">Low battery warning (11%)</option>
              <option value="DEVICE_OFFLINE">Device gateway offline (&gt;2h)</option>
            </select>
          </div>
          <div>
            <Button
              variant="danger"
              size="md"
              icon={<AlertOctagon className="w-4 h-4 stroke-[1.5]" />}
              onClick={handleSimulate}
            >
              Emit IoT telemetry trigger
            </Button>
          </div>
        </div>
      </Container>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Device Fleet */}
        <div className="lg:col-span-7">
          <Container
            title="Connected IoT device fleet"
            subtitle="Live status across fall pendants, watches, motion sensors, and pill dispensers"
          >
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {devices.map((dev) => (
                <div
                  key={dev.id}
                  className="p-3 rounded-control border border-border bg-surface flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-accent stroke-[1.5] shrink-0" />
                      <span className="font-semibold text-text">{dev.seniorName}</span>
                      <span className="text-text-secondary">· {dev.deviceLabel}</span>
                    </div>
                    <div className="text-text-secondary flex flex-wrap items-center gap-3">
                      <span className="tabular-nums">{dev.serialNumber}</span>
                      <span className="flex items-center gap-1 tabular-nums">
                        <Battery className="w-3.5 h-3.5 stroke-[1.5]" />
                        {dev.batteryPct}%
                      </span>
                      <span className="flex items-center gap-1">
                        <Radio className="w-3.5 h-3.5 stroke-[1.5]" />
                        {dev.signalStrength}
                      </span>
                      <span>{dev.lastTelemetrySummary}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusIndicator
                      status={
                        dev.status === 'Alert Triggered'
                          ? 'error'
                          : dev.status === 'Low Battery'
                          ? 'warning'
                          : dev.status === 'Offline'
                          ? 'stopped'
                          : 'success'
                      }
                      label={dev.status}
                    />
                    {dev.status !== 'Online' && (
                      <Button variant="outline" size="sm" onClick={() => handleClearAlert(dev.id)}>
                        Reset normal
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Container>
        </div>

        {/* Telemetry Events Feed */}
        <div className="lg:col-span-5">
          <Container
            title="IoT telemetry & escalation stream"
            subtitle="Automated escalation records linked to team dispatch & SOS"
          >
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {events.map((ev) => (
                <div key={ev.id} className="p-3 rounded-control border border-border bg-surface-subtle text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-text flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-accent stroke-[1.5]" />
                      {ev.seniorName}
                    </span>
                    <StatusIndicator
                      status={ev.severity === 'critical' ? 'error' : ev.severity === 'high' ? 'warning' : 'in-progress'}
                      label={ev.eventType.replace(/_/g, ' ')}
                    />
                  </div>
                  <p className="text-text-secondary">{ev.summary}</p>
                  {ev.assignmentDecision && (
                    <div className="text-accent font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 stroke-[1.5]" />
                      <span>
                        Assigned: {ev.assignmentDecision.assignedName} ({ev.assignmentDecision.designationTitle})
                      </span>
                    </div>
                  )}
                  {ev.autoSosId && (
                    <div>
                      <Link to="/sos" className="text-negative font-semibold underline">
                        SOS Created: {ev.autoSosId}
                      </Link>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Container>
        </div>
      </div>
    </div>
  );
};
