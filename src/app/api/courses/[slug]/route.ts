import { NextRequest, NextResponse } from "next/server";
import { getPublishedCourseBySlug } from "@/server/repositories/public-catalog";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const course = await getPublishedCourseBySlug(slug);
    if (!course) {
      return NextResponse.json(
        { error: "Capacitación no encontrada." },
        { status: 404 }
      );
    }
    return NextResponse.json({ course });
  } catch (error) {
    console.error("Error en GET /api/courses/[slug]:", error);
    return NextResponse.json(
      { error: "Error al obtener la capacitación." },
      { status: 500 }
    );
  }
}
