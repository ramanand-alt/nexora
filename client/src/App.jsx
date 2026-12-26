import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
// import { VoiceWakeProvider } from './context/VoiceWakeContext';

import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import UnifiedSearchResults from './components/search/UnifiedSearchResults';
import ProfileCompletionGate from './components/ProfileCompletionGate';
import ScrollToTop from './components/ScrollToTop';

// Eager: tiny auth pages that are often the first hit
import Welcome from './pages/Welcome';
import Login from './pages/Login';
import Signup from './pages/Signup';

// Lazy: everything else becomes its own chunk
const Discover      = lazy(() => import('./pages/Discover'));
const Profile       = lazy(() => import('./pages/Profile'));
const ProfileView   = lazy(() => import('./pages/ProfileView'));
const Settings      = lazy(() => import('./pages/Settings'));
const NotificationSettings = lazy(() => import('./pages/settings/NotificationSettings'));
const AccountSettings = lazy(() => import('./pages/settings/AccountSettings'));
const BlockedAccounts = lazy(() => import('./pages/settings/BlockedAccounts'));
const MessagingSettings = lazy(() => import('./pages/settings/MessagingSettings'));
const DisplaySettings = lazy(() => import('./pages/settings/DisplaySettings'));
const HelpSupport = lazy(() => import('./pages/settings/HelpSupport'));
const PolicySettings = lazy(() => import('./pages/settings/PolicySettings'));
const NexonMemorySettings = lazy(() => import('./pages/settings/NexonMemorySettings'));
const BusinessAccessSettings = lazy(() => import('./pages/settings/BusinessAccessSettings'));
const Network       = lazy(() => import('./pages/Network'));
const Messages      = lazy(() => import('./pages/Messages'));
const ChatDetail    = lazy(() => import('./pages/ChatDetail'));
const SubmitFeedback = lazy(() => import('./pages/SubmitFeedback'));
const Wallet        = lazy(() => import('./pages/Wallet'));
const JobDetails    = lazy(() => import('./pages/JobDetails'));
const Opportunity          = lazy(() => import('./pages/Opportunity'));
const ApplyJob      = lazy(() => import('./pages/ApplyJob'));
const Business      = lazy(() => import('./pages/Business'));
const Activities    = lazy(() => import('./pages/Activities'));
const Premium       = lazy(() => import('./pages/Premium'));
const PostDetails   = lazy(() => import('./pages/PostDetails'));
const Terms = lazy(() => import('./pages/Terms'));
const CompleteProfile = lazy(() => import('./pages/CompleteProfile'));
const EventList = lazy(() => import('./pages/events/EventList'));
const EventDetail = lazy(() => import('./pages/events/EventDetail'));
const ManageEvent = lazy(() => import('./pages/events/ManageEvent'));
const CompanyProfile = lazy(() => import('./pages/CompanyProfile'));
const Companies = lazy(() => import('./pages/Companies'));
const NexonAI = lazy(() => import('./pages/NexonAI'));
const WalletKhaltiReturn = lazy(() => import('./pages/WalletKhaltiReturn'));
const WalletLinked = lazy(() => import('./pages/WalletLinked'));
const PromotePage = lazy(() => import('./pages/PromotePage'));
const PromotePayPage = lazy(() => import('./pages/PromotePayPage'));
const PromoteKhaltiReturn = lazy(() => import('./pages/PromoteKhaltiReturn'));
const UserDashboard = lazy(() => import('./pages/UserDashboard'));
const CreateJob = lazy(() => import('./pages/CreateJob'));
const PortfolioRoutes = lazy(() => import('./components/portfolio/PortfolioRoutes'));
const PlanPayment = lazy(() => import('./pages/PlanPayment'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F7FE]">
      <div className="w-10 h-10 border-4 border-[#00A3FF] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function AppRoutes() {
  return (
    <ErrorBoundary>
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/nexon-ai" element={<NexonAI />} />
        <Route
          path="/wallet/khalti/return"
          element={<ProtectedRoute><WalletKhaltiReturn /></ProtectedRoute>}
        />
        <Route
          path="/wallet/linked"
          element={<ProtectedRoute><WalletLinked /></ProtectedRoute>}
        />
        <Route
          path="/notifications"
          element={<Navigate to="/activities?tab=notifications" replace />}
        />

        {/* Public guest-preview routes */}
        <Route element={<Layout />}>
          <Route path="/discover" element={<Discover />} />
          <Route path="/opportunity" element={<Opportunity />} />
          <Route path="/events" element={<EventList />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/company/:id" element={<CompanyProfile />} />
          <Route
            path="/search"
            element={
              <div className="min-h-screen bg-[#F4F7FE] p-4">
                <UnifiedSearchResults />
              </div>
            }
          />
          <Route path="/companies" element={<Companies />} />
        </Route>

        <Route path="/job/:id" element={<JobDetails />} />
        <Route path="/portfolio/:slug/*" element={<PathModePortfolio />} />
        <Route
          path="/complete-profile"
          element={<ProtectedRoute><CompleteProfile /></ProtectedRoute>}
        />

        {/* Auth-only routes */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route path="/home" element={<Discover />} />
          <Route path="/post/:id" element={<PostDetails />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/activities" element={<Activities />} />
          <Route path="/business" element={<Business />} />
          <Route path="/business/promote" element={<PromotePage />} />
          <Route path="/business/promote/pay/:promotionId" element={<PromotePayPage />} />
          <Route path="/business/promote/khalti/return" element={<PromoteKhaltiReturn />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/business" element={<BusinessAccessSettings />} />
          <Route path="/settings/notifications" element={<NotificationSettings />} />
          <Route path="/settings/account" element={<AccountSettings />} />
          <Route path="/settings/blocked" element={<BlockedAccounts />} />
          <Route path="/settings/messaging" element={<MessagingSettings />} />
          <Route path="/settings/display" element={<DisplaySettings />} />
          <Route path="/settings/help" element={<HelpSupport />} />
          <Route path="/settings/terms" element={<PolicySettings />} />
          <Route path="/settings/privacy" element={<PolicySettings />} />
          <Route path="/settings/nexon-memory" element={<NexonMemorySettings />} />
          <Route path="/network" element={<Network />} />
          <Route path="/premium" element={<Premium />} />
          <Route path="/premium/pay" element={<PlanPayment />} />
          <Route path="/dashboard" element={<UserDashboard />} />
          <Route path="/work/create" element={<CreateJob />} />
          <Route path="/profile/:identifier" element={<ProfileView />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/job/:id/apply" element={<ApplyJob />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/messages/:userId" element={<ChatDetail />} />
          <Route path="/submit-feedback" element={<SubmitFeedback />} />
          <Route path="/events/:id/manage" element={<ManageEvent />} />
        </Route>

        <Route path="/UserGuide" element={<Terms />} />
        <Route path="/UserGuide/:slug" element={<Terms />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
    </ErrorBoundary>
  );
}

function PathModePortfolio() {
  const { slug } = useParams();
  return (
    <PortfolioRoutes
      slug={slug}
      basePath={`/portfolio/${slug}`}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <ScrollToTop />
          {/* <VoiceWakeProvider> */}
            <ProfileCompletionGate>
              <AppRoutes />
            </ProfileCompletionGate>
          {/* </VoiceWakeProvider> */}
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}