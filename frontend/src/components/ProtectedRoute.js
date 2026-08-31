import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

// Guards routes by auth + optional role list (backend enforces the real rules)
export default function ProtectedRoute({ roles }) {
  const { token, user } = useSelector((s) => s.auth);

  if (!token) return <Navigate to="/login" replace />;
  if (roles && user && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
