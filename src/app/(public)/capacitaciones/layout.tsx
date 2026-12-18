import { ParticipantGate } from "@/components/public/ParticipantGate";
import { getCurrentParticipant } from "@/lib/participant";

export const dynamic = "force-dynamic";

export default async function CapacitacionesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const participant = await getCurrentParticipant();

  return <ParticipantGate participant={participant}>{children}</ParticipantGate>;
}
