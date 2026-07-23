import { requireUser } from "@/lib/auth/session";
import { getCoachHistory } from "@/actions/coach";
import CoachChat from "@/components/CoachChat";

export default async function CoachPage() {
  await requireUser();
  const history = await getCoachHistory();

  return (
    <CoachChat
      initialMessages={history.map((m) => ({
        id: String(m.id),
        role: m.role as "user" | "assistant",
        content: m.content,
        imageUrl: m.imageUrl,
      }))}
    />
  );
}
