import { PublicFooter } from "@/components/layout/PublicFooter";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { getCurrentParticipant } from "@/lib/participant";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const participant = await getCurrentParticipant();
  const isIdentified = Boolean(participant);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <PublicHeader showEvaluations={isIdentified} />
      <main className="flex-1">{children}</main>
      <PublicFooter showEvaluations={isIdentified} />
    </div>
  );
}
