# Infierno Dome — Design System & Reglas Visuales

**Fuente aprobada por el cliente:** `infierno_dome_demo.html` (identidad derivada del escudo oficial `logo-infierno-dome.jpg`).
Toda pantalla nueva (`/clases`, `/academia`, `/torneos`, `/coach`, `/admin`, `/app`) DEBE obedecer estas reglas sin excepciones.

---

## 1. Paleta Oficial Cerrada (Tokens `dome-*` en `tailwind.config.ts`)

| Token Tailwind | Hex | Uso Exacto |
| :--- | :--- | :--- |
| `dome-bg` | `#050506` | Fondo base principal (mismo negro carbón del escudo oficial). |
| `dome-surface` | `#0D0D10` | Superficies elevadas, tablas, encabezados de tabla, paneles secundarios. |
| `dome-surface2` | `#16161A` | Badges oscuros, separadores internos, estado hover sutil. |
| `dome-border` | `#26262B` | Líneas estructurales `1px` en tarjetas, grillas y divisores. |
| `dome-steel` | `#D4D4D8` | Texto destacado secundario (plata metálico de la tipografía `INFIERNO`). |
| `dome-muted` | `#A1A1AA` | Metadatos, etiquetas, descripciones secundarias. |
| `dome-ember` | `#E51911` | **Acento principal de marca** (CTAs, alertas de cupo crítico `<= 3`, zona de Liguilla, radar actual). |
| `dome-emberBright` | `#FF291F` | Hover de botones `ember`. |
| `dome-turf` | `#5BA32B` | **Acento deportivo secundario** (verde pasto nocturno del escudo: membresía activa, mejoras de tiempo, cupo disponible, estatus LeagueOS en vivo). |

> **Regla estricta:** Prohibido escribir colores hexadecimales arbitrarios o tonos `indigo-*`, `purple-*`, `violet-*`, `blue-*` o `emerald-*` fuera de esta paleta.

---

## 2. Tipografía (3 Familias con Rol Fijo)

1. **`font-display` (`Anton`, mayúsculas):** Títulos de sección, marcadores, nombres de clases, nombres de jugadores y `OVR` de la Player Card. Tracking ligero (`0.025em`), interlineado apretado en héroes (`leading-[0.92]`).
2. **`font-sans` (`Plus Jakarta Sans`):** Párrafos, notas del coach, descripciones legibles.
3. **`font-mono` (`JetBrains Mono`, `tabular-nums`):** Horas (`19:00`), cupos (`14 / 16`), posiciones de tabla (`01`), precios (`$1,200 MXN`), botones de acción, etiquetas de categoría (`01 // CLASES FUNCIONALES`) y métricas del Combine.

---

## 3. Geometría, Superficies y Logo

- **Esquinas duras (`rounded-none` / máximo `2px`):** Estética *Editorial Athletic Brutalism*. Solo los puntos indicadores de estado (`● EN VIVO`) usan `rounded-full`.
- **Estructura por líneas `1px`:** En vez de sombras difusas, separar módulos con `border border-dome-border` y `divide-y divide-dome-border`.
- **Escudos Oficiales con Transparencia Real (`logo-infierno-dome.png` y `logo-pingos-academy.png`):**
  - **Infierno Dome** (`logo-infierno-dome.png`) es la arena matriz (Navbar principal, Hero y sello de sede).
  - **FC Pingos Academy** (`logo-pingos-academy.png`) es la sub-marca oficial del Eje 02 (tarjeta de Cantera en Home, `/academia`, *Pingos Player Card* y Stories 9:16).
  - Ambos escudos son PNG transparentes recortados al ras (sin fondo negro), listos para usarse sobre cualquier superficie sin hacks de mezcla.
- **Superficies especiales:** `.grid-bg` para secciones técnicas (parrilla de clases, torneos) y `.player-card-shell` para la Infierno Player Card y Stories 9:16.

---

## 4. Lista Negra Anti-"Look de IA" (Prohibido)

- ❌ Prohibido usar `rounded-xl`, `rounded-2xl` o `rounded-3xl` en tarjetas, modales o botones.
- ❌ Prohibido usar gradientes morados, azules neón o glassmorphism lechoso (`bg-white/10 backdrop-blur-xl`).
- ❌ Prohibido armar secciones genéricas de "3 tarjetitas centradas con icono en circulito de color".
- ❌ Prohibido usar copy corporativo vacío (*"Lleva tu rendimiento al siguiente nivel"*). Usar lenguaje directo de arena deportiva (*"Aquí no se viene a pasar el rato"*, *"Últimos 02 lugares"*).
- ❌ Prohibido usar fotos genéricas de stock; cuando falte foto real del cliente, usar siluetas técnicas limpias etiquetadas (`R2 FOTO`) hasta subir la sesión nocturna real.
- ❌ Prohibido dejar tooltips nativos del navegador (`Completa este campo`). Todo `<form>` debe llevar `noValidate` y mostrar validación controlada inline en `font-mono text-xs text-dome-ember` con borde `border-dome-ember` en el campo faltante.

---

## 5. Regla Obligatoria de Diseño Responsivo (Celular + Computadora)

**Todo componente y pantalla nueva DEBE diseñarse y probarse tanto para celular (`360px–430px`) como para computadora (`1024px–1440px+`)**:
- **Mobile-first real:** El 80%+ del tráfico local llega desde Instagram, WhatsApp y códigos QR en celular. Cero desbordamiento horizontal (`overflow-x-hidden` en `body`, `min-w-0` en grids flexibles).
- **Áreas táctiles cómodas en móvil:** Botones, enlaces de menú móvil y controles de pase de lista (`/coach`) deben tener altura mínima de `44px` (`py-3` / `min-h-[44px]`).
- **Tipografía y grillas fluidas:** Escalar titulares progresivamente (`text-4xl sm:text-5xl lg:text-7xl`), apilar grillas en 1 columna en móvil (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`) y envolver tablas anchas en `overflow-x-auto`.
- **Navegación móvil dedicada:** En `< md` (`768px`), los enlaces del navbar colapsan en un menú desplegable táctil limpio con acceso directo a los 3 ejes y al login/pase QR.

---

## 6. Estrategia de Componentes (`src/components/ui/`)

Se crean **bajo demanda (Just-in-Time)** para evitar sobre-ingeniería:
- Base inicial: `Button`, `Panel`, `SectionHeader`, `Badge`.
- Nuevos componentes (`CapacityBar`, `PlayerRadar`, `QrPassModal`, etc.) se extraen únicamente al implementar el eje correspondiente.
