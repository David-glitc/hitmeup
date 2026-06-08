import { getWalletAddresses, getStorageLimits } from "@/lib/settings";
import { AdminSettingsForm } from "@/components/admin/settings-form";

export default async function AdminSettingsPage() {
  const wallets = await getWalletAddresses();
  const limits = await getStorageLimits();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Platform Settings</h2>
        <p className="text-sm text-zinc-400">Wallet addresses and storage quotas</p>
      </div>
      <AdminSettingsForm wallets={wallets} limits={limits} />
    </div>
  );
}
