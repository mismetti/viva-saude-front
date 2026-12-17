import { lazy, Suspense, type ReactNode } from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import { LoadingBlock } from '@/components/ui/feedback';
import { AppLayout } from '@/components/layout/AppLayout';
import { RequireAuth, RequireRole } from './guards';
import { useAuth, homeFor } from '@/contexts/AuthContext';
import { LoginPage } from '@/pages/auth/LoginPage';
import { PrivacyNoticePage } from '@/pages/auth/PrivacyNoticePage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { HealthRecordPage } from '@/pages/health-record/HealthRecordPage';
import { MedicationsPage } from '@/pages/medications/MedicationsPage';
import { VaccinationsPage } from '@/pages/vaccinations/VaccinationsPage';
import { ExamsPage } from '@/pages/exams/ExamsPage';
import { ExamDetailPage } from '@/pages/exams/ExamDetailPage';
import { AppointmentsPage } from '@/pages/appointments/AppointmentsPage';
import { HealthNetworkPage } from '@/pages/health-network/HealthNetworkPage';
import { MentalHealthPage } from '@/pages/mental-health/MentalHealthPage';
import { ContentPage } from '@/pages/mental-health/ContentPage';
import { CrisisSupportPage } from '@/pages/crisis-support/CrisisSupportPage';
import { PrivacyPage } from '@/pages/privacy/PrivacyPage';
import { AgendaPage } from '@/pages/professional/AgendaPage';
import { EvaluationsPage } from '@/pages/professional/EvaluationsPage';
import { EvaluationFormPage } from '@/pages/professional/EvaluationFormPage';
import { PatientRecordPage, PatientsPage } from '@/pages/professional/PatientsPage';
import { PatientProfilePage } from '@/pages/patient-profile/PatientProfilePage';
import { SearchPage } from '@/pages/search/SearchPage';
import { CareTeamPage } from '@/pages/management/CareTeamPage';
import { NotFoundPage } from '@/pages/misc/NotFoundPage';

// Estatísticas carregam sob demanda (Recharts só é baixado por quem tem acesso).
const AnalyticsPage = lazy(() => import('@/pages/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));

/** A raiz leva cada perfil à sua página inicial. */
function Home() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return user.role === 'paciente' ? <DashboardPage /> : <Navigate to={homeFor(user)} replace />;
}

const patient = (el: ReactNode) => <RequireRole roles={['paciente']}>{el}</RequireRole>;
const pro = (el: ReactNode) => <RequireRole roles={['profissional']}>{el}</RequireRole>;

// HashRouter: funciona em qualquer hospedagem estática, sem configurar o servidor.
export const router = createHashRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/primeiro-acesso',
    element: (
      <RequireAuth>
        <PrivacyNoticePage />
      </RequireAuth>
    ),
  },
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { path: '/', element: <Home /> },
      { path: '/historico', element: patient(<HealthRecordPage />) },
      { path: '/meu-cadastro', element: patient(<PatientProfilePage />) },
      { path: '/medicamentos', element: patient(<MedicationsPage />) },
      { path: '/vacinacao', element: patient(<VaccinationsPage />) },
      { path: '/exames', element: patient(<ExamsPage />) },
      { path: '/exames/:id', element: patient(<ExamDetailPage />) },
      { path: '/atendimentos', element: patient(<AppointmentsPage />) },
      { path: '/privacidade', element: patient(<PrivacyPage />) },
      { path: '/rede-sus', element: <HealthNetworkPage /> },
      { path: '/saude-mental', element: <MentalHealthPage /> },
      { path: '/saude-mental/:slug', element: <ContentPage /> },
      { path: '/ajuda', element: <CrisisSupportPage /> },
      { path: '/busca', element: <SearchPage /> },
      { path: '/profissional/agenda', element: pro(<AgendaPage />) },
      { path: '/profissional/pacientes', element: pro(<PatientsPage />) },
      { path: '/profissional/pacientes/:patientId', element: pro(<PatientRecordPage />) },
      { path: '/profissional/avaliacoes', element: pro(<EvaluationsPage />) },
      { path: '/profissional/avaliacoes/:appointmentId', element: pro(<EvaluationFormPage />) },
      { path: '/gestao/pacientes', element: <RequireRole roles={['gestor', 'admin']}><CareTeamPage /></RequireRole> },
      { path: '/estatisticas', element: <RequireRole roles={['profissional', 'gestor', 'admin']}><Suspense fallback={<LoadingBlock label="Carregando estatísticas" />}><AnalyticsPage /></Suspense></RequireRole> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
