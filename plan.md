# PROYECTO: AiCap
## Plataforma institucional de capacitación y recursos educativos

Actúa como un arquitecto de software senior, desarrollador Full Stack especializado en Next.js, TypeScript, MySQL, Prisma, Docker y diseño UX/UI de plataformas SaaS y LMS.

Tu misión es diseñar y desarrollar una aplicación web completa, funcional, segura y escalable llamada **AiCap**, una plataforma institucional destinada a la capacitación de docentes, asistentes de la educación y personal administrativo de establecimientos educacionales.

No desarrolles únicamente una interfaz visual. Necesitamos una aplicación Full Stack real, conectada a una base de datos, con autenticación administrativa, gestión de contenidos, subida de archivos, almacenamiento persistente y un portal público de aprendizaje.

---

# 1. IDENTIDAD DEL PROYECTO

Nombre: AiCap.

Concepto: Plataforma de capacitación en Inteligencia Artificial y herramientas digitales.

Público objetivo:
- Docentes.
- Asistentes de la educación.
- Inspectores.
- Personal administrativo.
- Equipos de gestión.
- Directivos.

Idioma principal: Español.

País de referencia: Chile.

Objetivo principal:

Facilitar el acceso a capacitaciones institucionales mediante una plataforma donde los administradores puedan publicar cursos, niveles, temas, lecciones, documentos, imágenes y recursos descargables.

Los participantes podrán ingresar libremente al portal público, explorar las capacitaciones y acceder a sus materiales sin necesidad de registrarse.

El administrador tendrá un panel privado para gestionar todos los contenidos.

# 2. STACK TECNOLÓGICO OBLIGATORIO

Frontend:
- Next.js con App Router.
- React.
- TypeScript.
- Tailwind CSS.
- Lucide React.

Backend:
- Next.js Route Handlers.
- Arquitectura modular.
- Server Components por defecto.
- Server Actions cuando sean apropiadas.

Base de datos:
- MySQL 8.
- Prisma ORM.

Validaciones:
- Zod.
- React Hook Form.

Editor:
- Tiptap para edición de contenido enriquecido.

Autenticación:
- Sistema de sesiones administrativas.
- Contraseñas protegidas con Argon2id.
- Cookies HTTP-only.
- Sesiones almacenadas en MySQL.
- Protección de rutas administrativas.

Infraestructura:
- Docker.
- Docker Compose.
- Volúmenes persistentes.

No incorporar FastAPI, MongoDB, Firebase ni servicios externos innecesarios.

Utilizar versiones estables y compatibles de las dependencias al momento de desarrollar. Registrar las versiones en package.json y el lockfile.

# 3. IDENTIDAD VISUAL Y DISEÑO

Crear una interfaz moderna, tecnológica, educativa, limpia y profesional.

Paleta oficial:

- Azul eléctrico principal: #2563EB
- Azul eléctrico oscuro: #1D4ED8
- Celeste: #38BDF8
- Celeste claro: #BAE6FD
- Azul muy claro: #EFF6FF
- Azul oscuro: #0F172A
- Blanco: #FFFFFF
- Gris de fondo: #F8FAFC
- Gris de texto: #64748B

Distribución de colores:

- Azul eléctrico: botones principales, enlaces activos, iconos destacados y elementos de acción.
- Celeste: detalles, elementos secundarios y recursos visuales.
- Celeste claro: fondos de tarjetas, etiquetas y secciones destacadas.
- Azul oscuro: títulos y textos de alta jerarquía.
- Blanco: superficies principales.
- Gris claro: fondos y separadores.

Estilo visual:

- Diseño minimalista.
- Bordes redondeados moderados.
- Sombras suaves.
- Espaciado generoso.
- Tipografía moderna y legible.
- Iconografía Lucide.
- Tarjetas limpias.
- Transiciones discretas.
- Excelente jerarquía visual.
- Responsive en desktop, tablet y móvil.

Evitar:
- Gradientes excesivos.
- Colores demasiado saturados en grandes superficies.
- Interfaces recargadas.
- Elementos decorativos innecesarios.
- Botones sin funcionalidad.
- Textos de relleno tipo Lorem Ipsum.

Crear un sistema visual coherente y reutilizable.

# 4. MODELO DE ACCESO

La plataforma tendrá dos experiencias:

## 4.1 Portal público

No requiere inicio de sesión.

Cualquier participante podrá:

- Ingresar a AiCap.
- Ver las capacitaciones publicadas.
- Explorar los niveles disponibles.
- Consultar temas.
- Abrir lecciones.
- Leer contenidos.
- Visualizar imágenes.
- Descargar recursos adjuntos.

No permitir operaciones de escritura desde el portal público.

## 4.2 Panel administrador

Requiere autenticación.

Solo administradores autorizados podrán:

- Iniciar sesión.
- Acceder al dashboard.
- Crear capacitaciones.
- Crear niveles.
- Crear temas.
- Crear lecciones.
- Editar contenidos.
- Subir archivos.
- Eliminar recursos.
- Publicar y despublicar contenidos.
- Cambiar su contraseña.
- Administrar la configuración disponible.

Crear inicialmente un único rol: ADMIN.

Dejar el diseño preparado para incorporar otros roles en futuras versiones.

# 5. ESTRUCTURA DE CAPACITACIONES

La jerarquía de contenidos será:

COURSE
  └── LEVEL
        └── TOPIC
              └── LESSON
                    └── RESOURCE

Explicación:

## Course

Representa una capacitación completa.

Ejemplo:
- Capacitación en Inteligencia Artificial.
- Herramientas digitales.
- Excel.
- Gestión administrativa.

Campos:
- id.
- title.
- slug.
- description.
- coverImage.
- status.
- position.
- createdAt.
- updatedAt.

## Level

Representa el nivel de aprendizaje.

Ejemplo:
- Básico.
- Intermedio.
- Avanzado.

Campos:
- id.
- courseId.
- title.
- slug.
- description.
- position.
- status.

## Topic

Agrupa temas de aprendizaje.

Ejemplo dentro de nivel básico:
- Introducción a la IA.
- Conociendo ChatGPT, Gemini y Claude.
- Cómo crear buenos prompts.
- Uso responsable de la IA.

Campos:
- id.
- levelId.
- title.
- slug.
- description.
- position.
- status.

## Lesson

Representa una unidad de aprendizaje.

Campos:
- id.
- topicId.
- title.
- slug.
- summary.
- content.
- estimatedMinutes.
- position.
- status.
- publishedAt.
- createdAt.
- updatedAt.

El campo content debe permitir almacenar contenido enriquecido de Tiptap en formato JSON.

## Resource

Representa archivos adjuntos a una lección.

Campos:
- id.
- lessonId.
- title.
- description.
- originalFilename.
- storedFilename.
- storagePath.
- mimeType.
- fileSize.
- extension.
- createdAt.

Permitir varios recursos por lección.

# 6. PORTAL PÚBLICO

Crear una experiencia de aprendizaje sencilla e intuitiva.

## 6.1 Página principal

Ruta: /

Elementos:

- Header con logotipo AiCap.
- Navegación principal.
- Presentación institucional.
- Hero principal.
- Botón para explorar capacitaciones.
- Sección de cursos disponibles.
- Sección de beneficios.
- Información sobre la plataforma.
- Footer institucional.

Texto sugerido para el hero:

Título:
"Aprende nuevas habilidades. Transforma tu manera de trabajar."

Descripción:
"Explora nuestras capacitaciones y descubre herramientas que te ayudarán a mejorar tu productividad, fortalecer tus conocimientos y aprovechar el potencial de la Inteligencia Artificial."

Botón:
"Explorar capacitaciones".

## 6.2 Catálogo de capacitaciones

Ruta: /capacitaciones

Mostrar tarjetas de cursos publicados.

Cada tarjeta debe mostrar:
- Imagen de portada.
- Nombre.
- Descripción.
- Cantidad de niveles.
- Botón para explorar.

No mostrar cursos en borrador.

## 6.3 Detalle de capacitación

Ruta: /capacitaciones/[courseSlug]

Mostrar:
- Nombre del curso.
- Descripción.
- Imagen de portada.
- Niveles disponibles.
- Temas principales.
- Navegación clara.

## 6.4 Página de nivel

Ruta: /capacitaciones/[courseSlug]/[levelSlug]

Mostrar:
- Nombre del nivel.
- Descripción.
- Lista de temas.
- Cantidad de lecciones.
- Orden de aprendizaje.

## 6.5 Página de tema

Ruta: /capacitaciones/[courseSlug]/[levelSlug]/[topicSlug]

Mostrar las lecciones del tema.

## 6.6 Página de lección

Ruta:
 /capacitaciones/[courseSlug]/[levelSlug]/[topicSlug]/[lessonSlug]

Esta será una de las páginas más importantes.

Diseñar un lector de contenido con:

- Breadcrumbs.
- Título de lección.
- Descripción.
- Tiempo estimado.
- Contenido enriquecido.
- Imágenes.
- Listas.
- Enlaces.
- Bloques de información.
- Documentos adjuntos.
- Botones de descarga.
- Navegación a la lección anterior y siguiente.

Mostrar solamente contenido publicado.

# 7. PANEL ADMINISTRATIVO

Rutas bajo /admin.

Crear un diseño independiente del portal público.

Layout:
- Sidebar lateral.
- Header superior.
- Área principal.
- Navegación responsive.
- Menú de usuario.
- Botón para cerrar sesión.

## 7.1 Dashboard

Ruta: /admin/dashboard

Mostrar indicadores:

- Total de capacitaciones.
- Total de niveles.
- Total de temas.
- Total de lecciones.
- Total de recursos.
- Contenidos publicados.
- Contenidos en borrador.

Agregar:
- Actividad reciente.
- Últimos contenidos creados.
- Accesos rápidos.
- Botón para crear capacitación.
- Botón para crear lección.

Los indicadores deben obtenerse de MySQL, no ser valores estáticos.

## 7.2 Gestión de capacitaciones

Ruta: /admin/courses

Funcionalidades:
- Listar capacitaciones.
- Buscar por nombre.
- Crear.
- Editar.
- Eliminar con confirmación.
- Publicar.
- Despublicar.

Formulario:
- Nombre.
- Slug automático editable.
- Descripción.
- Imagen de portada.
- Estado.
- Posición.

## 7.3 Gestión de niveles

Ruta: /admin/levels

Funcionalidades:
- Crear niveles.
- Asociar a una capacitación.
- Editar.
- Eliminar.
- Ordenar.
- Publicar y despublicar.

## 7.4 Gestión de temas

Ruta: /admin/topics

Funcionalidades:
- Crear temas.
- Asociar a un nivel.
- Editar.
- Eliminar.
- Ordenar.
- Publicar y despublicar.

## 7.5 Gestión de lecciones

Ruta: /admin/lessons

Funcionalidades:
- Listar lecciones.
- Buscar.
- Filtrar por capacitación.
- Filtrar por nivel.
- Filtrar por tema.
- Crear lecciones.
- Editar.
- Eliminar.
- Duplicar.
- Publicar.
- Guardar como borrador.

Formulario de lección:

- Capacitación.
- Nivel.
- Tema.
- Título.
- Slug.
- Resumen.
- Tiempo estimado.
- Contenido enriquecido.
- Recursos asociados.
- Estado de publicación.

## 7.6 Editor de contenidos

Implementar Tiptap.

Incluir:
- Encabezados H2 y H3.
- Párrafos.
- Negritas.
- Cursivas.
- Listas ordenadas.
- Listas desordenadas.
- Enlaces.
- Imágenes.
- Citas.
- Tablas.
- Separadores.
- Bloques de información.

Crear una interfaz cómoda para redactar lecciones extensas.

Permitir previsualizar el contenido antes de publicar.

## 7.7 Gestión de recursos

Ruta: /admin/resources

Permitir:
- Subir archivos.
- Visualizar recursos.
- Buscar por nombre.
- Filtrar por tipo.
- Editar título y descripción.
- Asociar a lecciones.
- Eliminar archivos.

Tipos permitidos:
- PDF.
- JPG.
- JPEG.
- PNG.
- WEBP.
- DOCX.
- XLSX.
- PPTX.
- TXT.

Tamaño máximo inicial: 20 MB por archivo.

Validar:
- Extensión.
- MIME type.
- Tipo real del archivo.
- Tamaño.
- Nombre físico seguro.

Generar nombres físicos aleatorios UUID.

No confiar en el nombre enviado por el navegador.

No guardar archivos directamente en MySQL.

# 8. ALMACENAMIENTO LOCAL

Implementar almacenamiento persistente mediante un volumen Docker.

Directorio interno:

/app/storage/uploads/

Organización:

uploads/
  courses/
  lessons/
    images/
  resources/
    pdf/
    images/
    documents/

Guardar en MySQL únicamente los metadatos y las rutas relativas.

Crear un módulo de almacenamiento independiente para facilitar una futura migración a Cloudflare R2.

Los archivos deben servirse mediante un endpoint controlado.

El endpoint de descarga debe verificar que el recurso pertenece a una lección publicada, dentro de un tema, nivel y curso publicados.

No exponer directamente el directorio storage mediante una ruta pública estática.

Implementar:
- Content-Disposition adecuado.
- Content-Type correcto.
- Validación de identificadores.
- Protección contra path traversal.
- Control de acceso según publicación.
- Nombres físicos no predecibles.

# 9. BASE DE DATOS

Utilizar MySQL 8 con Prisma.

Crear modelos para:

- AdminUser.
- AdminSession.
- Course.
- Level.
- Topic.
- Lesson.
- Resource.

Incorporar:
- Primary keys.
- Foreign keys.
- Relaciones.
- Índices.
- Restricciones de unicidad.
- Timestamps.
- Estados de publicación.

Utilizar borrado lógico cuando sea necesario para evitar perder información accidentalmente.

Definir políticas claras para eliminar cursos, niveles, temas y lecciones que tengan dependencias.

Crear:
- schema.prisma.
- Migraciones.
- Seed inicial.
- Script para crear el primer administrador.

No almacenar contraseñas en texto plano.

# 10. AUTENTICACIÓN Y SEGURIDAD

Implementar autenticación administrativa real.

Requisitos:

- Hash de contraseñas Argon2id.
- Sesiones persistidas en MySQL.
- Tokens de sesión aleatorios.
- Guardar solamente el hash del token en la base de datos.
- Cookies HTTP-only.
- Secure en producción.
- SameSite apropiado.
- Expiración de sesión.
- Cierre de sesión.
- Revocación de sesiones.
- Rate limiting en login.
- Protección CSRF cuando corresponda.
- Validación Zod.
- Protección de endpoints administrativos.
- Verificación de permisos del lado servidor.

No permitir que el usuario público cree cuentas ni se registre.

No crear credenciales administrativas por defecto dentro del código.

El administrador inicial debe crearse mediante un comando seguro o variables de entorno de inicialización.

No enviar secretos al frontend.

# 11. API

Crear endpoints REST organizados por dominio.

Autenticación:
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

Portal público:
- GET /api/courses
- GET /api/courses/[slug]
- GET /api/levels/[slug]
- GET /api/topics/[slug]
- GET /api/lessons/[slug]
- GET /api/files/[id]

Administración:
- CRUD /api/admin/courses
- CRUD /api/admin/levels
- CRUD /api/admin/topics
- CRUD /api/admin/lessons
- CRUD /api/admin/resources

Todos los endpoints administrativos deben verificar sesión y permisos.

Los endpoints públicos deben devolver solamente datos publicados.

Implementar paginación donde corresponda.

Utilizar códigos HTTP adecuados y respuestas consistentes.

# 12. ARQUITECTURA DEL CÓDIGO

Organizar el proyecto de manera modular.

Estructura sugerida:

src/
  app/
    (public)/
      page.tsx
      capacitaciones/
        page.tsx
        [courseSlug]/
          page.tsx
          [levelSlug]/
            page.tsx
            [topicSlug]/
              page.tsx
              [lessonSlug]/
                page.tsx

    admin/
      login/
        page.tsx
      dashboard/
        page.tsx
      courses/
      levels/
      topics/
      lessons/
      resources/
      settings/

    api/
      auth/
      admin/
      courses/
      levels/
      topics/
      lessons/
      files/

  components/
    ui/
    layout/
    public/
    admin/
    editor/

  modules/
    auth/
    courses/
    levels/
    topics/
    lessons/
    resources/

  lib/
    prisma.ts
    auth.ts
    validations/
    utils.ts

  server/
    services/
    repositories/
    storage/

  hooks/
  types/

prisma/
  schema.prisma
  seed.ts
  migrations/

storage/
  uploads/

Cada módulo debe tener responsabilidades claras.

Evitar componentes gigantes.

Evitar duplicación de código.

Separar la lógica de negocio de la presentación.

# 13. DOCKER Y DESPLIEGUE

Crear:

- Dockerfile multi-stage.
- docker-compose.yml.
- .dockerignore.
- .env.example.

Servicios:

app:
- Next.js.
- Puerto interno 3000.
- Reinicio automático.
- Acceso a MySQL por red Docker.
- Volumen persistente de archivos.

mysql:
- MySQL 8.
- Base de datos persistente.
- Usuario de aplicación independiente.
- Healthcheck.
- Sin exposición pública del puerto en producción.

Volúmenes:
- mysql_data.
- uploads_data.

Variables de entorno:

DATABASE_URL=
MYSQL_DATABASE=
MYSQL_USER=
MYSQL_PASSWORD=
MYSQL_ROOT_PASSWORD=
AUTH_SECRET=
STORAGE_PATH=

No subir .env al repositorio.

No incorporar contraseñas reales en Docker Compose.

Crear instrucciones para:
- Construir contenedores.
- Iniciar servicios.
- Ejecutar migraciones.
- Crear administrador.
- Ejecutar seed.
- Ver logs.
- Reiniciar.
- Respaldar MySQL.
- Respaldar archivos.
- Restaurar copias.

# 14. EXPERIENCIA DE USUARIO

Priorizar facilidad de uso.

El participante debe poder:

1. Ingresar a la página.
2. Encontrar una capacitación.
3. Seleccionar un nivel.
4. Elegir un tema.
5. Abrir una lección.
6. Leer el contenido.
7. Descargar materiales.

El administrador debe poder:

1. Iniciar sesión.
2. Crear una capacitación.
3. Crear niveles.
4. Crear temas.
5. Crear lecciones.
6. Redactar contenido.
7. Adjuntar documentos.
8. Publicar.
9. Verificar el resultado en el portal.

Ninguna de estas acciones debe requerir conocimientos de programación.

# 15. DATOS INICIALES DE DEMOSTRACIÓN

Crear mediante seed una capacitación inicial:

Nombre:
Capacitación en Inteligencia Artificial.

Descripción:
Aprende a utilizar herramientas de Inteligencia Artificial para mejorar tus actividades educativas y administrativas.

Niveles:

1. Básico.
2. Intermedio.
3. Avanzado.

Crear temas de ejemplo:

Nivel básico:
- Introducción a la Inteligencia Artificial.
- Conociendo ChatGPT, Gemini y Claude.
- Cómo crear buenos prompts.
- Aplicaciones prácticas en el colegio.
- Seguridad y uso responsable.

Nivel intermedio:
- Prompts avanzados.
- Trabajo con documentos.
- Creación de material educativo.
- Análisis de información.
- Productividad con IA.

Nivel avanzado:
- Automatización de tareas.
- Flujos de trabajo.
- Análisis avanzado.
- Integración de herramientas.
- Aplicaciones institucionales.

Crear lecciones demostrativas con contenido real en español.

Los datos de demostración deben quedar en estado borrador cuando no estén completos. No inventar archivos descargables.

# 16. CALIDAD Y PRUEBAS

Implementar pruebas para:

- Autenticación.
- Protección administrativa.
- Creación de cursos.
- Creación de niveles.
- Creación de temas.
- Creación de lecciones.
- Publicación.
- Subida de archivos.
- Validación de archivos.
- Descargas.
- Acceso a contenido no publicado.
- Persistencia tras reiniciar contenedores.

Verificar:

- npm run lint.
- npm run typecheck.
- npm run test.
- npm run build.

No considerar terminado un módulo que solamente tiene botones visuales sin operaciones reales.

# 17. ENTREGABLES

Al finalizar, entregar:

1. Proyecto Next.js completo.
2. Arquitectura modular.
3. Base de datos MySQL.
4. Prisma Schema.
5. Migraciones.
6. Seed de demostración.
7. Sistema de autenticación.
8. Panel administrador funcional.
9. Portal público funcional.
10. Editor de contenidos.
11. Gestión de archivos.
12. Docker Compose.
13. Dockerfile.
14. Archivo .env.example.
15. README.md.
16. Instrucciones de instalación.
17. Instrucciones de despliegue.
18. Instrucciones de backup y restauración.

# 18. METODOLOGÍA DE DESARROLLO

Desarrollar por fases:

FASE 1: Infraestructura y configuración.
FASE 2: Base de datos y modelos.
FASE 3: Autenticación administrativa.
FASE 4: Dashboard y administración.
FASE 5: Gestión de capacitaciones, niveles y temas.
FASE 6: Gestión de lecciones y editor.
FASE 7: Gestión de archivos.
FASE 8: Portal público.
FASE 9: Pruebas de seguridad y funcionalidad.
FASE 10: Docker y documentación final.

No intentar desarrollar todo en un único archivo o componente.

Antes de cada fase:
- Revisar la arquitectura existente.
- Identificar dependencias.
- Planificar los archivos afectados.

Después de cada fase:
- Verificar TypeScript.
- Ejecutar pruebas.
- Corregir errores.
- Documentar lo realizado.

No eliminar funcionalidades existentes al implementar nuevas fases.

No utilizar datos simulados en funcionalidades que deben consultar MySQL.

No declarar una fase terminada si no está probada.

---

# RESULTADO ESPERADO

Una plataforma web institucional llamada AiCap, visualmente atractiva, responsive, segura y funcional.

Debe permitir que un administrador gestione capacitaciones completas sin conocimientos técnicos y que los funcionarios puedan acceder libremente a contenidos educativos y descargar sus materiales.

El proyecto debe quedar preparado para incorporar nuevas capacitaciones y funcionalidades sin tener que reconstruir su arquitectura.

**Prioridad absoluta: calidad del código, seguridad, facilidad de administración, experiencia de aprendizaje y funcionamiento real de extremo a extremo.**