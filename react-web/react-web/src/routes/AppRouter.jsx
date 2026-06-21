import { Routes, Route, Navigate } from "react-router-dom";
import { NotFoundPage } from "../pages/NotFoundPage";
import { MaintenancePage } from "../pages/MaintenancePage";
import LoginPage from "../features/auth/LoginPage";
import DashboardPage from "../features/dashboard/DashboardPage";
import { PublicRoute } from "./PublicRoutes";
import { PrivateRoute } from "./PrivateRoute";
import DashboardContent from "../features/dashboard/DashboardContent";
import UsersPage from "../features/users/usersPage";
import StadiumComponent from "../features/stadium/stadiumComponent";
import EditStadiumComponent from "@/features/stadium/editStadiumComponent";
import ReservationComponent from "@/features/reservation-booking/reservation/reservationComponent";
import BookingComponent from "@/features/reservation-booking/booking/bookingComponent";
import Notifications from "@/features/notifications/Notifications";
import Reports from "@/features/reports/Reports";
import PaymentsPage from "@/features/payments/PaymentsPage";
import ReviewsPage from "@/features/reviews/ReviewsPage";
import SuperadminDashboard from "@/features/dashboard/SuperadminDashboard";
import AdminsPage from "@/features/admins/AdminsPage";
import AllStadiumsPage from "@/features/stadium/AllStadiumsPage";
import SuperAdminReservationPage from "@/features/reservation-booking/reservation/SuperAdminReservationPage";
import SuperAdminBookingsPage from "@/features/reservation-booking/booking/SuperAdminBookingsPage";
import SuperAdminReports from "@/features/reports/SuperAdminReports";
import SystemSettingsPage from "@/features/settings/SystemSettingsPage";
import AddDiscount from "@/features/stadium/AddDiscount";
import AddStaium from "@/features/stadium/AddStaium";
function AppRouter() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/maintenance" element={<MaintenancePage />} />

      <Route element={<PrivateRoute />}>
        <Route path={"/dashboard"} element={<DashboardPage />}>
          <Route index element={<DashboardContent />} />
          <Route path="stadium" element={<StadiumComponent />} />
          <Route
            path="stadium/editstadium"
            element={<EditStadiumComponent />}
          />
          <Route path="reservations" element={<ReservationComponent />} />
          <Route path="bookings" element={<BookingComponent />} />
          <Route path="customers" element={<UsersPage />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="reviews" element={<ReviewsPage />} />
          <Route path="payments" element={<PaymentsPage />} />

          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<>Settings</>} />
          <Route path="profile" element={<>Profile</>} />
          <Route path="superadmindashboard" element={<SuperadminDashboard />} />
          <Route path="superadminstadiums" element={<AllStadiumsPage />} />
          <Route path="addstadium" element={<AddStaium />} />
          <Route path="superadminreservations" element={<SuperAdminReservationPage />} />
          <Route path="superadminbookings" element={<SuperAdminBookingsPage />} />
          <Route path="superadminreports" element={<SuperAdminReports />} />
          <Route path="superadminsettings" element={<SystemSettingsPage />} />
          <Route path="stadium/addDiscount" element={<AddDiscount />} />
          <Route path="admins" element={<AdminsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
export default AppRouter;
