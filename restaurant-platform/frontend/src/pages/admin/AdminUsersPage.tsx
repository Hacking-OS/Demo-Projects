import { useEffect, useState } from "react";
import { api } from "../../api";
import { AdminUser } from "../../types";

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);

  useEffect(() => {
    api.admin.getUsers().then(setUsers).catch(console.error);
  }, []);

  return (
    <div>
      <div className="page-header"><h2>Users</h2></div>
      <div className="table-wrap card">
        <table className="data-table">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Orders</th><th>Joined</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.phone ?? "—"}</td>
                <td>{u.role}</td>
                <td>{u.orderCount}</td>
                <td>{new Date(u.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
