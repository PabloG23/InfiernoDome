# Infierno Dome — Plataforma Deportiva Integral

Monorepo oficial de **Infierno Dome** estructurado en **3 ejes de negocio independientes** bajo una identidad visual unificada (Negro Domo `#050506`, Rojo Infierno `#E51911`, Plata Acero `#D4D4D8`, Verde Pasto Nocturno `#5BA32B`).

## Los 3 Ejes del Sistema
1. **Clases Funcionales (`backend/modules/classes` + `frontend/clases`):** Horarios, reservas concurrentes con cupo máximo, lista de espera, check-in QR, membresías y pagos (Recepción + Stripe MX SPEI/Tarjeta + recordatorios WhatsApp).
2. **Academia de Fútbol Infantil (`backend/modules/academy` + `frontend/academia`):** Alumnos por categoría, pase de lista táctil (`/coach`), *Combine Mensual*, **Infierno Player Card** con radar de 6 atributos + Story 9:16 y bitácora pública de partidos externos.
3. **Torneos de Fútbol (`LeagueOS` Multi-Tenant + `frontend/torneos`):** Operado sobre el motor productivo **LeagueOS** vía `X-Tenant-ID`, renderizado de forma nativa dentro de Infierno Dome.

## Stack Técnico
- **Backend:** Java 21 + Spring Boot 3.3+ (Spring Modulith) + PostgreSQL 16 + Flyway + Cloudflare R2 + Stripe MX.
- **Frontend:** Next.js 15 (App Router) + TypeScript + Tailwind CSS + PWA instalable.
- **Infraestructura:** Railway (Backend + Postgres) + Vercel / Cloudflare Pages (Frontend) + Cloudflare R2 (Media).

## Desarrollo Local
```bash
# 1. Levantar PostgreSQL local (puerto 5434 para convivir sin choques con LeagueOS en 5433)
docker compose up -d
```
