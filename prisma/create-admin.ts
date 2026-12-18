import argon2 from "argon2";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const name = process.env.ADMIN_INIT_NAME?.trim() || "Administrador AiCap";
  const email = process.env.ADMIN_INIT_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_INIT_PASSWORD;

  if (!email || !password) {
    console.error(
      "Error: Debes definir ADMIN_INIT_EMAIL y ADMIN_INIT_PASSWORD en las variables de entorno."
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error(
      "Error: ADMIN_INIT_PASSWORD debe tener al menos 10 caracteres."
    );
    process.exit(1);
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  const existing = await prisma.adminUser.findUnique({ where: { email } });

  if (existing) {
    await prisma.adminUser.update({
      where: { email },
      data: {
        name,
        passwordHash,
        isActive: true,
      },
    });
    console.log(`Administrador actualizado correctamente: ${email}`);
  } else {
    await prisma.adminUser.create({
      data: {
        name,
        email,
        passwordHash,
        role: "ADMIN",
        isActive: true,
      },
    });
    console.log(`Administrador inicial creado correctamente: ${email}`);
  }
}

main()
  .catch((err) => {
    console.error("Error al crear el administrador inicial:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
