import { PrismaClient } from "@prisma/client";

async function main() {
  const shouldCreate = process.argv.includes("--create");
  const dbUrl = process.env.DATABASE_URL;

  if (shouldCreate && dbUrl) {
    const parsed = new URL(dbUrl);
    const dbName = parsed.pathname.replace(/^\//, "");
    if (dbName && /^[a-zA-Z0-9_]+$/.test(dbName)) {
      parsed.pathname = "/mysql";
      const adminClient = new PrismaClient({ datasourceUrl: parsed.toString() });
      await adminClient.$executeRawUnsafe(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await adminClient.$disconnect();
      console.log(`Base de datos '${dbName}' verificada/creada.`);
    }
  }

  const prisma = new PrismaClient();
  try {
    const result = await prisma.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;
    console.log("Conexión a MySQL verificada correctamente:", result);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Error al conectar con MySQL:", err);
  process.exit(1);
});
