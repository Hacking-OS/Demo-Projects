import { useQuery } from "@tanstack/react-query";
import { adminApi } from "../api";

export function AdminPage() {
  const dashboard = useQuery({ queryKey: ["admin-dashboard"], queryFn: () => adminApi.dashboard() });
  const users = useQuery({ queryKey: ["admin-users"], queryFn: () => adminApi.users() });

  const formatBytes = (bytes: number) => `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;

  return (
    <div className="pagePanel">
      <header className="pageHeader">
        <h1>Admin Dashboard</h1>
        <p>System overview and user management</p>
      </header>

      {dashboard.isLoading ? (
        <div className="skeleton">Loading dashboard...</div>
      ) : (
        <div className="statsGrid">
          <div className="statCard">
            <span className="statLabel">Users</span>
            <span className="statValue">{dashboard.data?.userCount ?? 0}</span>
          </div>
          <div className="statCard">
            <span className="statLabel">Files</span>
            <span className="statValue">{dashboard.data?.fileCount ?? 0}</span>
          </div>
          <div className="statCard">
            <span className="statLabel">Folders</span>
            <span className="statValue">{dashboard.data?.folderCount ?? 0}</span>
          </div>
          <div className="statCard">
            <span className="statLabel">Storage</span>
            <span className="statValue">{formatBytes(dashboard.data?.totalStorageBytes ?? 0)}</span>
          </div>
          <div className="statCard">
            <span className="statLabel">Failed logins (24h)</span>
            <span className="statValue">{dashboard.data?.failedLogins24h ?? 0}</span>
          </div>
        </div>
      )}

      <section className="adminSection">
        <h2>Users</h2>
        {users.isLoading ? (
          <div className="skeleton">Loading users...</div>
        ) : (
          <div className="fileTable">
            <div className="row rowHeader">
              <span>Name</span>
              <span>Email</span>
              <span>Role</span>
              <span>Status</span>
              <span>Storage</span>
            </div>
            {(users.data as Array<Record<string, unknown>> | undefined)?.map((u) => (
              <div className="row" key={String(u.id)}>
                <span>{String(u.name)}</span>
                <span>{String(u.email)}</span>
                <span>{String((u.role as { name?: string })?.name ?? u.role)}</span>
                <span>{String(u.status)}</span>
                <span>
                  {formatBytes(Number(u.storageUsedBytes ?? 0))} / {formatBytes(Number(u.storageQuotaBytes ?? 0))}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
