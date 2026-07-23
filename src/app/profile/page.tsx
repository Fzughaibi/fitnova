import { requireUser } from "@/lib/auth/session";
import ProfileFormClient from "@/components/ProfileFormClient";
import AppleHealthSync from "@/components/AppleHealthSync";

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <div>
      <ProfileFormClient user={user} />
      <AppleHealthSync initialToken={user.appleHealthToken} />
    </div>
  );
}
