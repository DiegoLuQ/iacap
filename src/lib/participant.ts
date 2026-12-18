import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export const PARTICIPANT_COOKIE_NAME = "aicap_participant";

export interface CurrentParticipant {
  id: string;
  rut: string;
  fullName: string;
}

export async function getCurrentParticipant(): Promise<CurrentParticipant | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(PARTICIPANT_COOKIE_NAME)?.value;
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { id?: string; rut?: string };
    if (!parsed.id || !parsed.rut) return null;

    const participant = await prisma.participant.findUnique({
      where: { id: parsed.id },
      select: { id: true, rut: true, fullName: true },
    });
    return participant;
  } catch {
    return null;
  }
}
