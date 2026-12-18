import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const attempts = await prisma.evaluationAttempt.findMany({
    where: { evaluationId: id },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      rut: true,
      fullName: true,
      score: true,
      totalQuestions: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ attempts });
}
