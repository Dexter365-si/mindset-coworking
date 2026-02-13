# Mindset Coworking Control Center

Panel de control web para gestionar un espacio de coworking: oficinas, puestos flex, sala de reuniones (SUM), coworkers, contratos, reservas, leads e inventario.

## Stack

- **Next.js 16** (App Router) + TypeScript
- **Prisma 7** + PostgreSQL
- **Tailwind CSS 4**
- **NextAuth v5** (Auth.js) con credenciales
- **date-fns** para manejo de fechas

## Requisitos previos

- Node.js >= 18
- PostgreSQL >= 14 corriendo localmente (o Docker)
- npm

## Instalacion rapida

### 1. Clonar e instalar dependencias

```bash
cd mindset-coworking
npm install
```

### 2. Configurar variables de entorno

Editar el archivo `.env` en la raiz del proyecto:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/mindset_coworking"
AUTH_SECRET="CAMBIAR_POR_UN_SECRET_ALEATORIO_EN_PRODUCCION"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. Crear la base de datos

```bash
# Crear la DB en PostgreSQL
createdb mindset_coworking

# O con Docker:
docker run --name mindset-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=mindset_coworking -p 5432:5432 -d postgres:16-alpine
```

### 4. Ejecutar migraciones y seed

```bash
# Generar el cliente Prisma
npm run db:generate

# Aplicar el schema a la DB
npm run db:push

# Cargar datos de ejemplo
npm run db:seed
```

### 5. Iniciar el servidor de desarrollo

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000)

## Cuentas de prueba

| Email | Password | Rol |
|---|---|---|
| admin@mindset.com | admin123 | ADMIN |
| recepcion@mindset.com | recep123 | RECEPCION |
| contabilidad@mindset.com | conta123 | CONTABILIDAD |

## Permisos por rol

| Accion | ADMIN | RECEPCION | CONTABILIDAD |
|---|---|---|---|
| Ver todo | Si | Si | Si |
| CRUD Espacios | Si | No | No |
| CRUD Coworkers | Si | Crear/Editar | No |
| CRUD Contratos | Si | Solo ver | Ver/Editar |
| Crear Reservas SUM | Si | Si | No |
| Check-in/Check-out Flex | Si | Si | No |
| CRUD Leads | Si | Crear/Editar | No |
| CRUD Inventario | Si | No | Si |
| Eliminar registros | Si | No | No |
| Ver Auditoria | Si | No | Si |

## Pantallas

### Home (Dashboard)
- Cards de resumen: oficinas (% ocupacion), flex (activos/capacidad), SUM (proximas reservas), alertas
- Alertas: contratos por vencer (14 dias), choques SUM, leads compatibles, stock bajo
- Check-in/Check-out rapido para Flex

### Espacios
- CRUD de espacios (OFFICE, FLEX, SUM)
- Filtros por tipo
- Estado: Activo / Mantenimiento

### Coworkers
- CRUD con busqueda
- Detalle con contratos, reservas y check-ins historicos

### Contratos
- Crear contrato para oficina + coworker
- Validacion de solapamiento (no permite 2 contratos activos en la misma oficina)
- Alerta "por vencer" si endDate < 14 dias

### Reservas SUM
- Calendario semanal + vista lista
- Validacion de solapamiento de horarios
- Estados: Confirmada, Senada, Cancelada

### Leads (Pipeline)
- Vista Kanban: NUEVO > SEGUIMIENTO > ESPERA > GANADO > PERDIDO
- Motor de matching: sugiere leads compatibles con oficinas disponibles

### Inventario
- Items con stock actual calculado (sum IN - sum OUT)
- Alerta de stock bajo
- Movimientos (IN/OUT) con proveedor opcional
- CRUD de proveedores

## Auditoria

Todas las acciones de creacion, edicion y eliminacion quedan registradas en la tabla `audit_logs` con:
- Entidad y ID afectado
- Accion realizada
- Usuario que la realizo
- Estado anterior y posterior (JSON)
- Timestamp

## Scripts disponibles

```bash
npm run dev          # Servidor de desarrollo
npm run build        # Build de produccion
npm run start        # Iniciar en produccion
npm run lint         # Linter
npm run test         # Tests de reglas de negocio
npm run db:generate  # Generar cliente Prisma
npm run db:push      # Aplicar schema a la DB
npm run db:migrate   # Crear migracion
npm run db:seed      # Cargar datos de ejemplo
npm run db:studio    # Prisma Studio (UI para la DB)
```

## Tests

```bash
npm run test
```

Ejecuta tests de reglas de negocio:
- Deteccion de solapamiento de reservas SUM (5 casos)
- Calculo de ocupacion de oficinas (5 casos)
- Disponibilidad de puestos flex (4 casos)
- Calculo de stock y alertas (3 casos)

## Estructura del proyecto

```
mindset-coworking/
├── prisma/
│   ├── schema.prisma          # Schema de la DB
│   └── seed.ts                # Datos de ejemplo
├── src/
│   ├── app/
│   │   ├── (dashboard)/       # Paginas protegidas
│   │   │   ├── page.tsx       # Home/Dashboard
│   │   │   ├── spaces/        # CRUD Espacios
│   │   │   ├── coworkers/     # CRUD Coworkers
│   │   │   ├── contracts/     # Contratos
│   │   │   ├── bookings/      # Reservas SUM
│   │   │   ├── leads/         # Pipeline Leads
│   │   │   └── inventory/     # Inventario
│   │   ├── login/             # Pagina de login
│   │   └── api/auth/          # NextAuth API routes
│   ├── components/
│   │   ├── layout/            # Sidebar, AppShell
│   │   └── ui/                # Card, Badge, Button, Input, Modal, Table
│   ├── lib/
│   │   ├── actions/           # Server Actions (CRUD)
│   │   ├── queries/           # Queries del dashboard
│   │   ├── auth.ts            # Configuracion NextAuth
│   │   ├── audit.ts           # Logger de auditoria
│   │   ├── prisma.ts          # Cliente Prisma
│   │   └── rbac.ts            # Control de acceso por roles
│   ├── middleware.ts           # Proteccion de rutas
│   └── types/                 # Tipos TypeScript
├── .env                       # Variables de entorno
├── prisma.config.ts           # Config Prisma v7
└── package.json
```
