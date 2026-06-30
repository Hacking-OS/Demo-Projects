import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Loading() {
  return (
    <div className="page-center">
      <p>Loading...</p>
    </div>
  );
}

export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (user) {
    return <Navigate to={user.role === "ADMIN" ? "/admin" : "/shop"} replace />;
  }
  return <Outlet />;
}

export function UserRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "USER") return <Navigate to="/admin" replace />;
  return <Outlet />;
}

export function AdminRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "ADMIN") return <Navigate to="/shop" replace />;
  return <Outlet />;
}
