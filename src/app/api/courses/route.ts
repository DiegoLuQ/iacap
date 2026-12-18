import { NextResponse } from "next/server";
import { getPublishedCourses } from "@/server/repositories/public-catalog";

export async function GET() {
  try {
    const courses = await getPublishedCourses();
    return NextResponse.json({ courses });
  } catch (error) {
    console.error("Error en GET /api/courses:", error);
    return NextResponse.json(
      { error: "Error al obtener capacitaciones." },
      { status: 500 }
    );
  }
}
