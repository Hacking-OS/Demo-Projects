import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Loading() {
  return (
    <div className="page-center">
      <p>Loading...</p>
    </div>
  );
}

export function AdminRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: "/admin" }} />;
  if (user.role !== "ADMIN") return <Navigate to="/" replace />;
  return <Outlet />;
}

export function UserOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: "/my-orders" }} />;
  return <Outlet />;
}
