# Sistema de Gestión Logística y Flota — Backend (Grupo 14)

API REST desarrollada con **Node.js, Express, TypeScript y Sequelize** para la gestión integral de camiones, acoplados, choferes, clientes, viajes, reparaciones, ingresos, gastos e incidencias.

## Tecnologías

- **Runtime y Framework:** Node.js, Express, TypeScript
- **Gestor de Paquetes:** `pnpm`
- **ORM y Base de Datos:** Sequelize + PostgreSQL (Neon)
- **Autenticación:** JSON Web Tokens (`jsonwebtoken`) y `bcryptjs`
- **Modo Mock:** Middleware en memoria (`USE_MOCK=true`) con soporte para paginado, ordenamiento, búsqueda y CRUD completo sin impactar la base de datos
- **Estandarización:** ESLint + TypeScript strict

## Instalación y ejecución local

1. Clonar el repositorio e instalar dependencias:
   ```bash
   git clone https://github.com/JulianScipioni06/G14-sistemas-camiones-backend.git
   cd G14-sistemas-camiones-backend
   pnpm install
   ```

2. Crear el archivo `.env` en la raíz a partir de `sample.env` (`.env` está ignorado en Git):
   ```bash
   cp sample.env .env
   ```

3. Configurar el modo de ejecución en `.env`:
   - `USE_MOCK=true`: Levanta la API con datos precargados en memoria (no requiere conexión externa a PostgreSQL).
   - `USE_MOCK=false`: Conecta contra PostgreSQL (`DATABASE_URL`) y sincroniza las tablas con Sequelize.

4. Iniciar el servidor en modo desarrollo:
   ```bash
   pnpm dev
   ```
   El servidor quedará corriendo en `http://localhost:3000`.

5. Otros scripts disponibles:
   ```bash
   pnpm build   # Compila TypeScript en dist/
   pnpm start   # Ejecuta la versión compilada
   pnpm lint    # Verifica reglas de estilo y tipado
   ```

## Endpoints principales (`/api/v1`)

- **Health Check:** `GET /api/health`
- **Autenticación:** `POST /api/v1/auth/login`
- **Entidades (CRUD):** `/usuarios`, `/choferes`, `/camiones`, `/acoplados`, `/clientes`, `/viajes`, `/reparaciones`, `/ingresos`, `/gastos`, `/incidencias`.

Todos los listados (`GET /api/v1/:recurso`) soportan los parámetros `page`, `limit`, `sortBy`, `order` (`ASC` | `DESC`) y `search`.