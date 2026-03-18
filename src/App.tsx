import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import MeetingPlannerPage from '@/pages/MeetingPlannerPage';
import FollowUpTrackerPage from '@/pages/FollowUpTrackerPage';
import DealFlowManagerPage from '@/pages/DealFlowManagerPage';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="meeting-planner" element={<MeetingPlannerPage />} />
          <Route path="follow-up-tracker" element={<FollowUpTrackerPage />} />
          <Route path="deal-flow-manager" element={<DealFlowManagerPage />} />
          <Route path="admin" element={<AdminPage />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}