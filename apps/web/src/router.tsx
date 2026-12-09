import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { BookingReviewPage } from './modules/BookingReview/BookingReviewPage';
import { LandingPage } from './modules/Landing/LandingPage';
import { PassengerDetailsPage } from './modules/PassengerDetails/PassengerDetailsPage';
import { PaymentPage } from './modules/Payment/PaymentPage';
import { TrainResultsPage } from './modules/TrainResults/TrainResultsPage';
import { TrainSearchPage } from './modules/TrainSearch/TrainSearchPage';

const ThreeDExperienceShell = lazy(() =>
  import('./modules/ThreeDExperience/ThreeDExperienceShell').then((m) => ({
    default: m.ThreeDExperienceShell,
  }))
);
const StandaloneCoachPage = lazy(() =>
  import('./modules/CoachExplorer/StandaloneCoachPage').then((m) => ({
    default: m.StandaloneCoachPage,
  }))
);
const TicketConfirmationPage = lazy(() =>
  import('./modules/TicketConfirmation/TicketConfirmationPage').then((m) => ({
    default: m.TicketConfirmationPage,
  }))
);
const VerifyDemoTicketPage = lazy(() =>
  import('./modules/TicketConfirmation/VerifyDemoTicketPage').then((m) => ({
    default: m.VerifyDemoTicketPage,
  }))
);
const UserDashboardPage = lazy(() =>
  import('./modules/UserDashboard/UserDashboardPage').then((m) => ({
    default: m.UserDashboardPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('./modules/AdminDashboard/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);

function RouteLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090B0E] text-xs font-semibold tracking-widest uppercase text-[#E6D38A]">
      Loading RAILVERSE 3D...
    </div>
  );
}

function withSuspense(node: ReactNode) {
  return <Suspense fallback={<RouteLoader />}>{node}</Suspense>;
}

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/experience/:trainNumber', element: withSuspense(<ThreeDExperienceShell />) },
  { path: '/coach/:trainNumber/:coachNumber', element: withSuspense(<StandaloneCoachPage />) },
  { path: '/search', element: <TrainSearchPage /> },
  { path: '/trains', element: <TrainResultsPage /> },
  { path: '/booking/passengers', element: <PassengerDetailsPage /> },
  { path: '/booking/review', element: <BookingReviewPage /> },
  { path: '/booking/payment', element: <PaymentPage /> },
  { path: '/ticket/:pnr', element: withSuspense(<TicketConfirmationPage />) },
  { path: '/verify', element: withSuspense(<VerifyDemoTicketPage />) },
  { path: '/verify/:ref', element: withSuspense(<VerifyDemoTicketPage />) },
  { path: '/dashboard', element: withSuspense(<UserDashboardPage />) },
  { path: '/admin', element: withSuspense(<AdminDashboardPage />) },
]);
