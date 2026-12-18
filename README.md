# AiCap — Plataforma Institucional de Capacitación y Recursos Educativos

Plataforma web Full Stack construida con **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Prisma ORM**, **MySQL 8**, **Tiptap** y **Argon2id**, diseñada para establecimientos educacionales (docentes, asistentes de la educación, inspectores, personal administrativo y directivos).

---

## Arquitectura del proyecto

- **Portal público (`/`, `/capacitaciones/...`)**: Libre acceso sin inicio de sesión. Muestra exclusivamente cursos, niveles, temas y lecciones publicados (`PUBLISHED`).
- **Panel administrativo (`/admin/...`)**: Autenticación real con Argon2id, sesiones persistidas en MySQL mediante hash SHA-256 de token en cookie `HTTP-only`, rate limiting en login y protección CSRF.
- **Almacenamiento seguro**: Archivos guardados fuera de `public/` en `STORAGE_PATH` (`/app/storage/uploads/`), validados por extensión, MIME type y firma real (*magic bytes*), con nombres físicos UUID y descarga controlada en `GET /api/files/[id]`.

---

## 1. Configuración de variables de entorno

Copia la plantilla `.env.example` a `.env` y completa las credenciales reales:

```bash
cp .env.example .env
```

Variables clave:
- `AUTH_SECRET`: secreto aleatorio robusto (`openssl rand -base64 48`).
- `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `DATABASE_URL`.
- `COOKIE_SECURE`: `false` en HTTP local, `true` en producción HTTPS.
- `ADMIN_INIT_NAME`, `ADMIN_INIT_EMAIL`, `ADMIN_INIT_PASSWORD`: para crear el administrador inicial.

---

## 2. Opción A: Usar tu MySQL local del equipo (`mysql-local-connection`)

Si ya tienes MySQL corriendo en tu equipo (`localhost:3306`):

1. Configura en `.env`:
   ```env
   DB_HOST=localhost
   DOCKER_DB_HOST=host.docker.internal
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=tu_password
   DB_NAME=aicap
   DATABASE_URL=mysql://root:tu_password@localhost:3306/aicap
   ```
2. Crea la base de datos `aicap` en tu MySQL local y verifica la conexión:
   ```bash
   npm run db:check
   npx prisma migrate deploy
   npm run admin:create
   npm run db:seed
   ```
3. Si deseas correr **solo la app en Docker** conectada a tu MySQL local (sin levantar otro contenedor MySQL):
   ```bash
   docker compose -f docker-compose.local.yml up --build -d
   ```

---

## 3. Opción B: Despliegue estándar con Docker (`docker-compose.yml`)

Incluye el servicio `app` (Next.js en puerto `3000`) y `mysql` (MySQL 8 con healthcheck y volumen persistente).

```bash
# 1. Construir e iniciar contenedores
docker compose up --build -d

# 2. Aplicar migraciones de Prisma
docker compose exec app npx prisma migrate deploy

# 3. Crear el administrador inicial (lee ADMIN_INIT_* del .env)
docker compose exec app npm run admin:create

# 4. Cargar datos de demostración (Capacitación en IA)
docker compose exec app npm run db:seed
```

---

## 3. Despliegue en Producción con `nginx-proxy` + Let's Encrypt (`docker-compose.prod.yml`)

Configurado para servidores con `nginx-proxy`, `acme-companion`, red externa `red_produccion` y MySQL compartido:

1. Asegúrate de tener `VIRTUAL_HOST`, `LETSENCRYPT_HOST`, `LETSENCRYPT_EMAIL`, `DOCKER_DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` y `COOKIE_SECURE=true` en `.env`.
2. Valida la configuración:
   ```bash
   docker compose -f docker-compose.prod.yml config -q
   ```
3. Construye y levanta el servicio:
   ```bash
   docker compose -f docker-compose.prod.yml up --build -d
   ```
4. Ejecuta migraciones, creación de administrador y seed:
   ```bash
   docker compose -f docker-compose.prod.yml exec app npx prisma migrate deploy
   docker compose -f docker-compose.prod.yml exec app npm run admin:create
   docker compose -f docker-compose.prod.yml exec app npm run db:seed
   ```
5. Recuerda verificar que `nginx-proxy` tenga `client_max_body_size 25m;` (o superior) para permitir subidas de hasta 20 MB.

---

## 4. Comandos útiles de operación

- **Ver logs:**
  ```bash
  docker logs aicap_app --tail 50 -f
  ```
- **Reiniciar aplicación:**
  ```bash
  docker compose restart app
  ```
- **Respaldo de MySQL:**
  ```bash
  docker exec aicap_mysql mysqldump -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" > backup_aicap_$(date +%F).sql
  ```
- **Restauración de MySQL:**
  ```bash
  docker exec -i aicap_mysql mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" < backup_aicap_YYYY-MM-DD.sql
  ```
- **Respaldo de archivos subidos:**
  ```bash
  docker run --rm -v ia-capacitacion_uploads_data:/data -v $(pwd):/backup alpine tar czf /backup/uploads_backup_$(date +%F).tar.gz -C /data .
  ```
- **Restauración de archivos:**
  ```bash
  docker run --rm -v ia-capacitacion_uploads_data:/data -v $(pwd):/backup alpine tar xzf /backup/uploads_backup_YYYY-MM-DD.tar.gz -C /data
  ```

---

## 5. Desarrollo local y verificación

```bash
npm install
npx prisma generate
npm run lint
npm run typecheck
npm run test
npm run build
```
