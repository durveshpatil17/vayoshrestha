import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { RanmDashboard } from './RanmDashboard';
import { CmDashboard } from './CmDashboard';
import { VfDashboard } from './VfDashboard';
import { CtDashboard } from './CtDashboard';
import { SaDashboard } from './SaDashboard';
import { CdDashboard } from './CdDashboard';
import { PmDashboard } from './PmDashboard';
import { SpDashboard } from './SpDashboard';
import { ScPortal } from '../seniors/ScPortal';
import { FmPortal } from '../family/FmPortal';
import { CareCircleHubPage } from '../careCircle/CareCircleHubPage';
import { BackendOpsHubPage } from '../backendOps/BackendOpsHubPage';

export const DashboardRouter: React.FC = () => {
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  switch (user.role) {
    case 'SA':
      return <SaDashboard />;
    case 'NM':
    case 'RA':
      return <RanmDashboard />;
    case 'PM':
      return <PmDashboard />;
    case 'CM':
      return <CmDashboard />;
    case 'VF':
      return <VfDashboard />;
    case 'CT':
      return <CtDashboard />;
    case 'CD':
      return <CdDashboard />;
    case 'SP':
      return <SpDashboard />;
    case 'SC':
      return <ScPortal />;
    case 'FM':
      return <FmPortal />;
    case 'SF':
      return <Navigate to="/field" replace />;
    case 'CG':
      return <Navigate to="/caregiver" replace />;
    case 'CRD':
    case 'DOC':
      return <CareCircleHubPage />;
    case 'TC':
    case 'BIL':
    case 'QE':
    case 'MIS':
    case 'ACC':
      return <BackendOpsHubPage />;
    case 'CLM':
      return <RanmDashboard />;
    default:
      return <RanmDashboard />;
  }
};
