import { getAdminDashboardData } from "@/lib/dashboard-data";
import { formatBytes } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { UserQuotaForm } from "@/components/admin/user-quota-form";

export default async function AdminUsersPage() {
  const data = await getAdminDashboardData();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Users</h2>
        <p className="text-sm text-zinc-400">Manage user quotas and usage</p>
      </div>

      <div className="space-y-3">
        {data.users.map((user) => (
          <Card key={user.id} className="bg-zinc-900/50">
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="font-medium">{user.email}</p>
                <p className="text-sm text-zinc-400">
                  {formatBytes(user.storageUsed)} / {formatBytes(user.storageQuota)} · {user.role}
                </p>
              </div>
              <UserQuotaForm userId={user.id} currentQuota={user.storageQuota} />
            </CardContent>
          </Card>
        ))}
        {data.users.length === 0 && (
          <p className="text-center text-zinc-500 py-8">No users yet.</p>
        )}
      </div>
    </div>
  );
}
