import { requireUser } from "@/lib/auth/session";
import { getDb, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { formatBytes } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SettingsPage() {
  const session = await requireUser();
  const db = getDb();
  const user = await db.query.users.findFirst({
    where: eq(schema.users.id, session!.userId!),
  });

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Settings</h2>
        <p className="text-sm text-zinc-400">Account information</p>
      </div>

      <Card className="bg-zinc-900/50">
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400">Email</span>
            <span>{user.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Role</span>
            <span className="capitalize">{user.role.replace("_", " ")}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Storage quota</span>
            <span>{formatBytes(user.storageQuota)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Member since</span>
            <span>{user.createdAt.toLocaleDateString()}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
