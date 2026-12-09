import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from '../modules/AdminDashboard/AdminDashboardPage';
import { UserDashboardPage } from '../modules/UserDashboard/UserDashboardPage';
import { railwayApi } from '../services/railwayApi';
import { useAuthStore } from '../store/useAuthStore';

describe('User & Admin Dashboards', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({ user: null, accessToken: null, isLoading: false, error: null });
  });

  it('renders User Dashboard tabs for bookings, upcoming/previous journeys, tickets, cancellations, payments, and settings', async () => {
    useAuthStore.setState({
      user: {
        id: 'usr-demo-traveler',
        fullName: 'Aarav Rathore',
        email: 'traveler@railverse.in',
        role: 'USER',
      },
      accessToken: 'mock-jwt-token',
    });

    vi.spyOn(railwayApi, 'getUserDashboard').mockResolvedValue({
      isDemoPortal: true,
      profile: {
        id: 'usr-demo-traveler',
        fullName: 'Aarav Rathore',
        email: 'traveler@railverse.in',
        phone: '9876543210',
        role: 'USER',
        isActive: true,
        settings: {
          preferredClass: '3A',
          preferredBerth: 'LOWER',
          emailAlerts: true,
          smsAlerts: true,
        },
        createdAt: '2026-01-15T08:00:00.000Z',
      },
      bookings: [],
      upcomingJourneys: [],
      previousBookings: [],
      cancellations: [],
      payments: [
        {
          id: 'pay-u1',
          bookingId: 'bkg-1',
          amountInr: 1526,
          currency: 'INR',
          method: 'UPI',
          status: 'SUCCEEDED',
          isSimulated: true,
          sandboxNotice: 'SIMULATED',
          providerRef: 'SIM-PAY-U1',
          createdAt: '2027-01-01T10:00:00.000Z',
        },
      ],
      notifications: [],
    });

    render(
      <MemoryRouter>
        <UserDashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Own Records Scoped \(USER\)/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Upcoming \(0\)/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Previous \(0\)/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Payments \(1\)/i }));
    expect(screen.getByText('SIM-PAY-U1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Profile & Settings/i }));
    expect(screen.getByText('Profile & Preferences')).toBeInTheDocument();
    expect(screen.getByText('Security & Password')).toBeInTheDocument();
  });

  it('blocks non-admin UI access cleanly and renders simulated analytics & management tabs for ADMIN', async () => {
    vi.spyOn(railwayApi, 'getHealth').mockResolvedValue({
      status: 'ok',
      database: 'fallback',
      providers: { railway: 'DemoRailwayProvider', payment: 'MockPaymentProvider' },
    });

    const { rerender } = render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/PROTECTED ADMIN AREA · RBAC REQUIRED/i)).toBeInTheDocument();

    // Even with ADMIN state, backend overview is fetched with metricsNotice
    useAuthStore.setState({
      user: {
        id: 'usr-demo-admin',
        fullName: 'Railverse Ops Admin',
        email: 'admin@railverse.in',
        role: 'ADMIN',
      },
      accessToken: 'mock-admin-jwt',
    });

    vi.spyOn(railwayApi, 'getAdminOverview').mockResolvedValue({
      isSimulated: true,
      metricsNotice: 'SIMULATED DEMO OPERATIONAL METRICS — NOT REAL INDIAN RAILWAYS / IRCTC DATA',
      railwayProvider: 'DemoRailwayProvider',
      paymentProvider: 'MockPaymentProvider',
      activeTrains: 3,
      activeDemoTrains: 3,
      deactivatedDemoTrains: 0,
      totalStations: 6,
      registeredUsers: 2,
      totalBookings: 4,
      totalDemoBookings: 4,
      confirmedBookings: 3,
      totalDemoRevenueInr: 5200,
      statusBreakdown: {
        INITIATED: 0,
        PENDING_PAYMENT: 0,
        CONFIRMED: 3,
        FAILED: 0,
        CANCELLED: 1,
        REFUNDED: 0,
      },
      classInventory: [
        {
          classCode: '3A',
          coachesCount: 1,
          totalUnits: 64,
          availableUnits: 56,
          allocatedUnits: 8,
        },
      ],
      recentAuditLogs: [],
    });

    rerender(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Total Demo Revenue')).toBeInTheDocument();
    });

    expect(screen.getByText('₹5,200')).toBeInTheDocument();
    expect(screen.getByText(/SIMULATED DEMO OPERATIONAL DATA/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Trains, Stations & Schedules/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Audit Logs/i })).toBeInTheDocument();
  });
});
