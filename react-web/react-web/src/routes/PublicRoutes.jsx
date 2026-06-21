import { Navigate } from "react-router-dom";
import { getIsAuthenticated } from "../features/auth/authSelectors";
import { useSelector } from "react-redux";
export const PublicRoute = ({ children })=> {
    const isAuthenticated = useSelector(getIsAuthenticated)
    return !isAuthenticated ? children : <Navigate to="/dashboard" replace/>;
}