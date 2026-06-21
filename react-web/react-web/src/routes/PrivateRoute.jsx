import { Navigate, Outlet } from "react-router-dom";
import {
  getIsAuthenticated,
  getUserDetails,
} from "../features/auth/authSelectors";

import { useSelector } from "react-redux";

export const PrivateRoute = () => {
  const isAuthenticated = useSelector(getIsAuthenticated);

  const user = useSelector(getUserDetails);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (
    user?.role !== "admin" &&
    user?.role !== "superadmin"
  ) {
    return <Navigate to="/maintenance" replace />;
  }

  return <Outlet />;
};