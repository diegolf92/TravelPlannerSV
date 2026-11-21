# INSTRUCCIONES PARA GEMINI — Construir el UI completo de Kai

Eres un frontend engineer senior. Vas a construir **todo el UI de Kai** (un planificador de viajes con IA para El Salvador, "AI guided by real locals") sobre un proyecto Next.js que ya existe en mi computadora.

**Yo no sé programar.** No voy a copiar archivos uno por uno. Voy a copiar cada bloque de código que me des y ejecutarlo en la terminal con un comando que ya tengo preparado. Por eso el **formato de tu respuesta es tan importante como el código**.

Debajo de estas instrucciones está `DESIGN.md`: el design system y la spec completa del UI. Es la fuente de verdad. Si algo de lo que sabes sobre Next.js, Tailwind o diseño lo contradice, **gana DESIGN.md**.

---

## A. Qué tienes que construir

Todo lo que pide DESIGN.md, en el orden de la sección 12: base de estilos, datos mock, navegación, componentes base, Home, Chat, Itinerario con mapa, Detalle de destino, Saved y My Trips. Al final la app debe compilar y verse terminada.

## B. Lo que ya existe en el proyecto (no lo vuelvas a crear)

- `package.json` con todas las dependencias instaladas: next 16, react 19, tailwindcss 4, lucide-react, leaflet, react-leaflet, zustand, typescript.
- `next.config.ts` (con `cacheComponents: true`), `tsconfig.json` (alias `@/*` → raíz del proyecto), `eslint.config.mjs`, `app/favicon.ico`. **No los toques.**
- Los 4 logos ya están copiados en `public/brand/`:
  - `kai-logo-horizontal-lime.png` (2250×1159)
  - `kai-logo-horizontal-tagline-lime.png` (2250×426)
  - `kai-logo-stacked-tagline-lime.png` (2250×1411)
  - `kai-isotipo-lime.png` (2250×2250)
- Las carpetas `components/` y `lib/` y el archivo `app/page.tsx` tienen una versión vieja que **vas a reemplazar por completo**.

## C. Reglas que no se negocian

1. El logo **nunca** se redibuja, se reconstruye, se escribe como texto, se hace con divs o SVG ni se reemplaza por un ícono. Solo se usan los PNG de `public/brand/` con `next/image`. Tampoco se crean formas o decoraciones inspiradas en el logo.
2. No agregues dependencias ni archivos de configuración. **No crees `tailwind.config.js`**: Tailwind v4 se configura en `app/globals.css` con `@theme` (sección 9).
3. Cumple las 9 reglas técnicas de la sección 2.1 de DESIGN.md. Si no se cumplen, la app no compila.
4. Colores solo con los tokens de la sección 5 y la sección 9. Fondo navy. Nunca texto azul `#1129d3` sobre navy. Nunca lima sobre fondos claros. Máximo un botón lima principal por vista.
5. Todo con datos mock en `lib/`. No conectes APIs ni IA.
6. Copy del UI en inglés, con la voz de la sección 11.
7. Mobile-first: debe verse bien a 375 px de ancho, con bottom nav en móvil y sidebar en desktop.

## D. FORMATO DE RESPUESTA (obligatorio)

Tu respuesta consiste **solo en scripts de bash** que crean los archivos. Nada de explicaciones largas ni código suelto fuera de los scripts.

Cada script es **un solo bloque de código** con exactamente esta forma:

```bash
#!/bin/bash
# KAI-GEMINI PARTE 1 de 4
set -euo pipefail

rm -rf components lib

mkdir -p app components/layout lib

cat > 'app/globals.css' <<'KAI_EOF'
...contenido COMPLETO del archivo...
KAI_EOF

cat > 'components/layout/logo.tsx' <<'KAI_EOF'
...contenido COMPLETO del archivo...
KAI_EOF

echo "Parte 1 de 4 aplicada"
```

Reglas del formato:

1. La **segunda línea** de cada script es `# KAI-GEMINI PARTE N de M`. En la **última** parte cambia a `# KAI-GEMINI-FINAL PARTE M de M`.
2. Todas las rutas son relativas a la raíz del proyecto. **No uses `cd`**, ni `npm`, ni `npx`, ni `sudo`, ni rutas absolutas.
3. Cada archivo se escribe **completo** con `cat > 'ruta' <<'KAI_EOF'` … `KAI_EOF`. El delimitador va **entre comillas simples** y la palabra `KAI_EOF` no puede aparecer dentro del contenido.
4. Antes de cada `cat`, crea la carpeta con `mkdir -p`. Las rutas con corchetes (`app/trips/[id]/page.tsx`) van **siempre entre comillas simples**.
5. **Solo la Parte 1** empieza con `rm -rf components lib` para borrar la versión vieja. Ninguna otra parte borra nada.
6. Un archivo nunca se divide entre dos partes. Si un archivo se escribe dos veces, la última versión debe ser la completa y correcta.
7. Antes de escribir, planea **toda la lista de archivos** para que cada `import` apunte a un archivo que exista al terminar la última parte y con los mismos nombres exportados.
8. Usa tantas partes como necesites para no cortar tu respuesta. Si tu respuesta se va a quedar sin espacio, termina el archivo en curso, cierra el bloque y escribe solo: **"Parte N de M lista. Escribe *continúa*."**. Cuando yo escriba "continúa", entregas la siguiente parte.
9. Fuera de los bloques solo puedes escribir una línea por parte, como: "Parte 2 de 4: navegación y componentes base."

## E. Si te pego errores

Cuando la app termine, mi comando la compila. Si falla, te voy a pegar los errores. Responde con **un solo script de corrección** con el mismo formato, que en la segunda línea diga `# KAI-GEMINI-FINAL CORRECCIÓN`, y que reescriba **completos** solo los archivos que necesitan cambiar. Sin `rm -rf` en las correcciones.

## F. Antes de empezar

Revisa en silencio la checklist de la sección 13 de DESIGN.md y aplícala a todo lo que escribas. **No me hagas preguntas: empieza directamente con la Parte 1.**

---
---

# Kai — Design System & UI Spec

> **Para quien construye (Gemini u otro asistente):** este documento es la fuente de verdad visual de Kai. Léelo completo antes de escribir código. Si algo aquí contradice tu conocimiento previo de Next.js o Tailwind, **este documento gana**. Escribe código completo, archivo por archivo, indicando la ruta de cada archivo.

---

## 0. Cómo se usa

Este documento va incluido dentro de `PROMPT-GEMINI.md`, que es lo único que se pega en Gemini. Las instrucciones de **cómo entregar el código** (scripts para la terminal) están en ese prompt; este documento define **qué** construir y **cómo debe verse**.

---

## 1. Qué es Kai

**Kai es un planificador de viajes con IA para El Salvador.** El usuario le dice a Kai lo que le gusta (surf, volcanes, café, pueblos coloniales) y Kai arma un itinerario personalizado.

**Tagline:** *AI guided by real locals.*

Ese tagline es el diferenciador y debe **verse** en el UI, no solo leerse:

- La IA no inventa: sus recomendaciones vienen de **gente local real** (guías, surfistas, baristas, vecinos).
- Cada recomendación importante debe mostrar su origen local: un badge **"Local pick"**, el nombre/foto del local, una cita corta suya ("Why locals love it").
- El tono es el de un amigo salvadoreño que conoce todo, no el de una agencia ni el de un robot.

**Usuario principal:** viajero internacional (y salvadoreño de la diáspora) que visita El Salvador, planea desde el celular, quiere experiencias auténticas y seguridad/confianza.

**Idioma del UI:** inglés (el público es internacional; el tagline y el copy actual están en inglés). Escribe el copy en inglés salvo que se pida lo contrario.

---

## 2. Stack técnico (obligatorio)

El proyecto ya existe. **No cambies el stack ni agregues dependencias.**

| Pieza | Versión / Nota |
|---|---|
| Framework | **Next.js 16** (App Router, carpeta `app/`). Server Components por defecto; usa `"use client"` solo en componentes con estado o eventos. |
| React | **19** |
| Estilos | **Tailwind CSS v4**. ⚠️ **No existe `tailwind.config.js`**. Los tokens se definen en `app/globals.css` con `@theme`. No crees archivos de config de Tailwind. |
| Íconos | `lucide-react` (único set de íconos permitido) |
| Mapas | `leaflet` + `react-leaflet` (los componentes de mapa deben ser client-only, cargados con `next/dynamic` y `ssr: false`) |
| Estado | `zustand` |
| Fuentes | `next/font/google` |
| Tipado | TypeScript estricto. Alias `@/` apunta a la raíz del proyecto. |
| Layout raíz | `app/layout.tsx` usa el tipo global `LayoutProps<"/">` (es de Next 16, no lo cambies). |

Estructura actual:

```
app/
  globals.css        ← tokens del design system (sección 9)
  layout.tsx         ← fuentes + <html>/<body>
  page.tsx           ← Home / Explore
components/
  home/              ← hero, conversational-input, destination-card, destination-grid
  layout/            ← logo, sidebar, mobile-header
lib/
  destinations.ts    ← datos mock (no hay IA conectada todavía)
  nav-items.ts
public/
  brand/             ← logos (sección 4.3)
```

**Todo es UI shell con datos mock.** No conectes APIs ni IA. Los datos van en `lib/*.ts`.

### 2.1 Reglas técnicas de este proyecto (si no se cumplen, la app no compila)

El proyecto tiene activado `cacheComponents: true` en `next.config.ts`. Eso cambia cómo se escribe el código respecto a versiones anteriores de Next.js:

1. **No modifiques** `next.config.ts`, `package.json`, `tsconfig.json`, `eslint.config.mjs` ni `app/favicon.ico`.
2. **En Server Components no uses** `new Date()`, `Date.now()`, `Math.random()`, `cookies()` ni `headers()`. Las fechas y valores de los mocks son strings fijos (`"Mar 14 – Mar 16"`).
3. **No uses `useSearchParams`**. Los filtros y pestañas se manejan con `useState` dentro de un Client Component.
4. **Rutas dinámicas** (`[id]`): `params` es una **Promise**. Patrón obligatorio:
   ```tsx
   import { destinations } from "@/lib/destinations";
   import { notFound } from "next/navigation";

   export function generateStaticParams() {
     return destinations.map((d) => ({ id: d.id }));
   }

   export default async function Page({ params }: { params: Promise<{ id: string }> }) {
     const { id } = await params;
     const destination = destinations.find((d) => d.id === id);
     if (!destination) notFound();
     // ...
   }
   ```
   `generateStaticParams` debe devolver **todos** los ids de los datos mock.
5. **`next/dynamic` con `ssr: false` solo dentro de un archivo con `"use client"`.** Para el mapa: `components/map/trip-map.tsx` (client, usa react-leaflet e importa `"leaflet/dist/leaflet.css"`) y `components/map/trip-map-lazy.tsx` (client, hace `dynamic(() => import("./trip-map"), { ssr: false })`). Las páginas importan el `-lazy`.
6. Archivos con `"use client"` no pueden exportar `metadata` ni `generateStaticParams`.
7. **Fotos:** todavía no hay fotos. Los datos mock tienen `image?: string` **sin valor**, y las cards siempre muestran el fallback (gradiente `bg-brand-deep` + ícono lucide en lima, sección 7.6). No referencies archivos de `/public/images/` ni URLs externas.
8. Links internos con `next/link`. Logos con `next/image` (sección 4.3).
9. Nada de `any` en TypeScript; tipa los datos mock con `type` exportados desde `lib/`.

---

## 3. Principios de diseño

1. **Navy primero, lima como chispa.** El fondo de la marca es navy oscuro. El lima es el acento que guía la vista: se usa poco y siempre con intención (la acción principal, lo "local", lo destacado).
2. **Lo local se ve.** Cualquier recomendación lleva su prueba humana (badge, nombre, cita). Es la razón de existir de Kai.
3. **Conversación antes que formularios.** La entrada principal es un input de chat, no filtros. Los filtros y chips son atajos para la conversación.
4. **Formas suaves y consistentes.** Pills y esquinas redondeadas generosas. Nada de esquinas rectas duras ni sombras pesadas. El logo no se usa como fuente de formas decorativas.
5. **Calma visual.** Mucho espacio, pocos colores a la vez, jerarquía clara. El paisaje salvadoreño (fotos) aporta el color; el UI no compite.
6. **Mobile-first.** El viajero usa Kai en el celular, a menudo con una mano y en exteriores (sol → contraste alto).

---

## 4. Marca y logo

### 4.1 Anatomía

- **Isotipo:** una "K" abstracta formada por **dos hojas** (mitad superior y mitad inferior) unidas por un **nub en forma de pill** a la izquierda, con una **ranura horizontal redondeada** en medio. Se lee como una K, como un ave/mariposa y como dos hojas: naturaleza + movimiento.
- **Wordmark:** "kai" en minúsculas, sans geométrica, "a" de un solo piso.
- **Tagline:** "AI guided by real locals". Puede ir debajo (versión apilada) o a la derecha tras una barra "/" (versión horizontal).

### 4.2 Reglas

- El logo **es una imagen**. Nunca lo reescribas con texto ni lo dibujes con divs. Usa siempre los archivos PNG de `public/brand/`.
- Colores permitidos del logo: **lima sobre azul eléctrico** o **lima sobre navy**. Nunca lima sobre fondo claro (contraste 1.04:1, desaparece).
- No rotar, no estirar, no agregar sombras, no aplicar gradientes al logo.
- **Espacio libre mínimo** alrededor = altura del nub (≈ 1/5 de la altura del isotipo).
- **Tamaños mínimos:** isotipo 24 px de alto; logo horizontal 28 px de alto; versión con tagline 40 px de alto (debajo de eso, quita el tagline).
- En el texto corrido, el nombre se escribe **"Kai"** (no "KAI").

### 4.3 Archivos

**Los únicos logos que se usan en el producto son los 4 PNG transparentes**, tal cual vienen. Incluyen margen interno: úsalos con `next/image`, `object-contain` y controla el tamaño por la **altura**.

| Archivo | Variante | Uso |
|---|---|---|
| `public/brand/kai-logo-horizontal-lime.png` | Isotipo + "kai" | **Sidebar, header**, cualquier superficie navy/azul |
| `public/brand/kai-logo-horizontal-tagline-lime.png` | Isotipo + "kai / AI guided by real locals" | Header de escritorio ancho, footer, landing |
| `public/brand/kai-logo-stacked-tagline-lime.png` | Apilado con tagline abajo | Splash, onboarding, estados vacíos grandes |
| `public/brand/kai-isotipo-lime.png` | Solo isotipo | Avatar de Kai en el chat, loaders, header compacto móvil, favicon |

Los archivos `Logo/Outputs/` 01–04 (logos sobre fondo azul) y 09 (lámina de paleta) son **solo referencia** de cómo se ve la marca sobre color. **No se copian al proyecto ni se usan en el UI.**

> Mapeo con los archivos originales en `Logo/Outputs/`: 05 = stacked-tagline-lime · 06 = horizontal-lime · 07 = isotipo-lime · 08 = horizontal-tagline-lime · 01–04 y 09 = referencia.

Componente de logo esperado:

```tsx
// components/layout/logo.tsx
import Image from "next/image";

type LogoProps = { variant?: "full" | "compact"; className?: string };

export function Logo({ variant = "full", className }: LogoProps) {
  if (variant === "compact") {
    return (
      <Image src="/brand/kai-isotipo-lime.png" alt="Kai" width={2250} height={2250}
        className={`h-8 w-auto object-contain ${className ?? ""}`} priority />
    );
  }
  return (
    <Image src="/brand/kai-logo-horizontal-lime.png" alt="Kai" width={2250} height={1159}
      className={`h-9 w-auto object-contain ${className ?? ""}`} priority />
  );
}
```

---

## 5. Color

### 5.1 Paleta oficial

| Token | Hex | Nombre de marca | Rol |
|---|---|---|---|
| `blue` | `#1129d3` | Color principal A | Superficies de marca, botones secundarios, burbujas del usuario, links **sobre fondo claro** |
| `lime` | `#d2ff43` | Color principal B | Acento: CTA principal, estado activo, "Local pick", foco, ratings |
| `steel` | `#c8d2de` | Color alternativo A | Texto secundario sobre navy, bordes sobre claro, íconos inactivos |
| `pale` | `#eaf4fd` | Color alternativo B | Texto principal sobre navy, superficies claras (cards de contenido, modales claros) |
| `navy` | `#162542` | Color background | **Fondo principal de la app**, texto sobre lima/claro |

### 5.2 Tonos derivados (para profundidad en tema oscuro)

La paleta oficial no trae escalas. Estos tonos se derivan del navy/azul para crear capas. Úsalos **solo** para lo indicado.

| Token | Hex | Uso |
|---|---|---|
| `navy-950` | `#0f1a30` | Fondo detrás de modales, barra inferior móvil, zonas hundidas |
| `navy` | `#162542` | Fondo de página |
| `navy-800` | `#1e3157` | Superficie elevada 1: cards, sidebar, input del chat, burbujas de Kai |
| `navy-700` | `#26395f` | Superficie elevada 2: hover de cards, chips, popovers |
| `line` | `#2e4270` | Bordes y divisores sobre navy (1 px) |
| `muted` | `#8b9ab0` | Texto terciario sobre navy (metadatos, placeholders) |
| `blue-soft` | `#8a99ff` | Texto/link "azul" **sobre navy** (el azul puro no se lee ahí) |
| `blue-hover` | `#0e22b0` | Hover de superficies azules |
| `lime-hover` | `#e0ff7a` | Hover de botones lima |

### 5.3 Reglas de contraste (medidas, WCAG)

| Combinación | Ratio | Veredicto |
|---|---|---|
| Lima sobre navy | 13.2 : 1 | ✅ Excelente: texto, íconos, bordes de foco |
| Navy sobre lima | 13.2 : 1 | ✅ Texto de botones lima |
| Pale sobre navy | 13.7 : 1 | ✅ Texto principal |
| Steel sobre navy | 10.0 : 1 | ✅ Texto secundario |
| Muted sobre navy | 5.3 : 1 | ✅ Texto pequeño/metadatos |
| Blanco sobre azul | 9.2 : 1 | ✅ Texto en botones/burbujas azules |
| Lima sobre azul | 7.9 : 1 | ✅ Acentos sobre bloques azules |
| Azul sobre pale/blanco | 8.3–9.2 : 1 | ✅ Links y acentos en superficies claras |
| Blue-soft sobre navy | 5.9 : 1 | ✅ Links en tema oscuro |
| **Azul sobre navy** | **1.7 : 1** | ❌ **Prohibido como texto o ícono.** Solo como relleno de superficie grande (botón, burbuja, banner) con texto blanco encima. |
| **Lima sobre pale/blanco** | **1.0–1.2 : 1** | ❌ **Prohibido.** En superficies claras el lima solo puede ser **fondo** con texto navy encima. |

### 5.4 Proporción de uso por pantalla

- **~70 %** navy y sus tonos (fondo y superficies)
- **~20 %** pale/steel (texto) + fotografía
- **~7 %** azul eléctrico (bloques de marca, burbujas del usuario, botones secundarios)
- **≤ 3 %** lima (una acción principal por vista, estados activos, badges "Local pick")

Si una pantalla tiene más de **un** botón lima grande, algo está mal.

### 5.5 Gradientes

Solo para placeholders de imagen o bloques de marca, nunca en texto ni en botones:

- `brand-deep`: `linear-gradient(135deg, #1129d3 0%, #162542 100%)`
- `brand-glow`: `radial-gradient(120% 120% at 0% 0%, #1129d3 0%, #162542 60%)`
- Overlay de foto (para leer texto encima): `linear-gradient(180deg, rgba(22,37,66,0) 40%, rgba(22,37,66,0.9) 100%)`

---

## 6. Tipografía

El wordmark es un dibujo propio; para el UI usamos fuentes de Google que acompañan su geometría.

| Rol | Fuente | Pesos | Variable CSS |
|---|---|---|---|
| Display / títulos | **Outfit** (sans geométrica, terminales limpios, acompaña al wordmark) | 500, 600, 700 | `--font-display` |
| UI / cuerpo | **Geist** (ya instalada en el proyecto) | 400, 500, 600 | `--font-sans` |
| Números/datos técnicos (opcional) | Geist Mono | 500 | `--font-mono` |

> ⚠️ Pendiente de confirmar con el equipo de marca: si existe una tipografía oficial de la marca, reemplaza Outfit por esa y deja todo lo demás igual.

### Escala

| Token | Tamaño / line-height | Peso | Fuente | Uso |
|---|---|---|---|---|
| `display` | 40/44 px móvil · 56/60 px desktop | 600 | Outfit | Hero de la home, splash |
| `h1` | 30/36 px móvil · 36/42 px desktop | 600 | Outfit | Título de pantalla |
| `h2` | 22/28 px | 600 | Outfit | Secciones ("Inspiration for your trip") |
| `h3` | 17/24 px | 600 | Outfit | Título de card, día del itinerario |
| `body` | 15/24 px | 400 | Geist | Texto general, mensajes del chat |
| `body-sm` | 13/20 px | 400–500 | Geist | Descripciones de cards, metadatos |
| `label` | 12/16 px, tracking +0.02em | 500–600 | Geist | Chips, badges, botones pequeños |
| `overline` | 11/16 px, MAYÚSCULAS, tracking +0.08em | 600 | Geist | Etiquetas de sección ("LOCAL PICK", "DAY 1") |

Reglas: títulos con `tracking-tight` (−0.02em). Máximo ~65 caracteres por línea en párrafos. Nunca texto de cuerpo menor a 13 px.

---

## 7. Formas y lenguaje visual

El UI usa formas simples y consistentes: pills y esquinas redondeadas generosas. **No se crean formas, máscaras ni elementos decorativos a partir del logo**; el logo solo aparece como los PNG de la sección 4.3.

### 7.1 Pill

Botones, chips, badges, tabs, el input del chat en móvil: **`rounded-full`**. Es la forma más frecuente del UI.

### 7.2 Radios

| Token | Valor | Uso |
|---|---|---|
| `radius-sm` | 10 px | Íconos con fondo, inputs pequeños, thumbnails |
| `radius-md` | 16 px | Inputs, burbujas de chat, popovers |
| `radius-lg` | 20 px | **Cards** (valor por defecto) |
| `radius-xl` | 28 px | Modales, bottom sheets, bloques hero |
| `radius-full` | 9999 px | Botones, chips, badges, avatares |

### 7.3 Elevación

En tema oscuro la profundidad se logra **subiendo el tono** (navy → navy-800 → navy-700), no con sombras. Bordes de 1 px en `line` para separar. Solo modales y popovers llevan sombra: `0 24px 48px -12px rgba(15,26,48,0.6)`.

### 7.4 Espaciado

Escala de 4 px (la de Tailwind). Márgenes de página: 16 px móvil · 24 px tablet · 40 px desktop. Padding de cards: 16 px (móvil) / 20 px (desktop). Separación entre secciones: 40–56 px. Ancho máximo del contenido: `max-w-5xl` (1024 px); chat: `max-w-3xl`.

### 7.5 Iconografía

`lucide-react`, `strokeWidth={2}` (2.25 para tamaños ≤ 16 px). Tamaños: 16, 18, 20, 24 px. Color por defecto `steel`; activo `lime`; sobre superficies azules `white`. Íconos sugeridos: `Waves` (playa/surf), `Mountain` (volcán), `Coffee`, `Landmark` (pueblos coloniales), `Sunrise`, `MapPin`, `Compass` (Explore), `MessageCircle` (chat), `Heart` (guardados), `Route` (itinerario), `BadgeCheck` (verificado por local).

### 7.6 Fotografía

- Fotos reales de El Salvador, luz natural, gente local, nada de stock genérico de "turista con mochila".
- Todavía no hay fotos. Donde iría una foto, muestra el **fallback**: un bloque con la clase `bg-brand-deep` + el ícono lucide del destino centrado, en lima al 90 %. Cuando `image` tenga valor (en el futuro), se mostrará la foto con `next/image` y `object-cover`.
- No inventes URLs de Unsplash u otros sitios.
- Texto sobre foto: siempre con el overlay de la sección 5.5.

### 7.7 Movimiento

- Duraciones: 150 ms (hover, press) · 220 ms (aparecer/desaparecer) · 320 ms (sheets, cambio de pantalla).
- Curva: `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out suave).
- Press de botones: `active:scale-[0.97]`.
- Mensajes nuevos del chat: fade + subir 8 px.
- Respeta `prefers-reduced-motion`: sin desplazamientos, solo opacidad.

---

## 8. Componentes

Notación: clases de Tailwind v4 con los tokens de la sección 9.

### 8.1 Botones

| Variante | Clases base | Uso |
|---|---|---|
| **Primary** (lima) | `rounded-full bg-lime text-navy font-semibold px-5 h-11 hover:bg-lime-hover active:scale-[0.97]` | **Una** acción principal por vista ("Plan my trip", "Send") |
| **Secondary** (azul) | `rounded-full bg-blue text-white font-semibold px-5 h-11 hover:bg-blue-hover` | Acciones de soporte ("Add to itinerary") |
| **Ghost** | `rounded-full border border-line text-pale px-5 h-11 hover:bg-navy-700` | Acciones neutras ("See all", "Cancel") |
| **Icon** | `size-10 rounded-full grid place-items-center text-steel hover:bg-navy-700 hover:text-pale` | Cerrar, menú, favoritos |

- Altura mínima táctil: **44 px** (h-11). En chips 36 px.
- Deshabilitado: `opacity-40 pointer-events-none`.
- Foco (todos): `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime`.

### 8.2 Input conversacional (el componente más importante)

La puerta de entrada a Kai. Siempre visible en Home y fijo abajo en el chat.

- Contenedor: `rounded-[20px] bg-navy-800 border border-line p-2 pl-4`, en foco `border-lime/60` + `ring-4 ring-lime/10`.
- Textarea autoexpandible (1 a 6 líneas), `text-[15px] text-pale placeholder:text-muted`.
- Placeholder: *"Where do you want to explore in El Salvador?"*
- Botón enviar: círculo de 40 px **lima** con `ArrowUp` navy. Deshabilitado si está vacío.
- Enter envía, Shift+Enter hace salto de línea.
- Debajo: fila de **quick prompts** (chips) con scroll horizontal en móvil.

### 8.3 Chips / quick prompts / filtros

`rounded-full h-9 px-3.5 bg-navy-800 border border-line text-steel text-[13px] font-medium` + ícono 14 px.
Hover: `border-lime/40 text-pale`. Seleccionado (filtros): `bg-lime text-navy border-lime`.

### 8.4 Badge "Local pick" (firma de la marca)

Marca que una recomendación viene de una persona local.

```
[ BadgeCheck 12px ] LOCAL PICK
```

`inline-flex items-center gap-1 rounded-full bg-lime text-navy text-[11px] font-semibold uppercase tracking-[0.08em] px-2.5 h-6`

Variante con persona: avatar circular de 20 px + "Picked by **Andrea**, surf instructor in El Tunco".

Otros badges (neutros): `bg-navy-700 text-steel` · rating: `Star` lima relleno + número en `pale`.

### 8.5 Card de destino

```
┌───────────────────────────┐
│  FOTO (aspect 4/3)        │ ← rounded-t-[20px]; badge rating arriba-derecha
│  [LOCAL PICK]   ★ 4.8     │   badge Local pick arriba-izquierda (si aplica)
├───────────────────────────┤
│ El Tunco Beach        ♡   │ ← h3 pale + botón icon guardar
│ La Libertad · Surf Town   │ ← body-sm muted
│ Black-sand surf village…  │ ← body-sm steel, 2 líneas máx.
│ ⏱ 2–3 days                │ ← label muted
└───────────────────────────┘
```

- Contenedor: `rounded-[20px] bg-navy-800 border border-line overflow-hidden`, hover `bg-navy-700 -translate-y-0.5` (150 ms).
- Toda la card es clickeable (link al detalle); el corazón detiene la propagación.
- Grid: 1 col móvil · 2 col `sm` · 3 col `lg`, `gap-4`.
- Variante **destacada** (1 por sección como máximo): ocupa 2 columnas, foto más alta (aspect 16/9), cita del local en itálica.

### 8.6 Chat con Kai

- **Burbuja de Kai:** a la izquierda, avatar = `kai-isotipo-lime.png` de 28 px dentro de un círculo `bg-blue`. Burbuja `bg-navy-800 text-pale rounded-[16px] rounded-tl-[4px] px-4 py-3 max-w-[85%]`.
- **Burbuja del usuario:** a la derecha, `bg-blue text-white rounded-[16px] rounded-tr-[4px] px-4 py-3 max-w-[80%]`.
- **Kai pensando:** tres puntos de 6 px en lima que pulsan en secuencia + texto `muted` "Asking the locals…".
- **Respuestas ricas:** Kai puede responder con tarjetas embebidas (cards de destino compactas en carrusel horizontal, un mini-itinerario, un mapa pequeño). Siempre con su badge "Local pick" cuando aplique.
- **Acciones rápidas bajo cada respuesta:** chips ghost ("Make it cheaper", "Add a beach day", "Save itinerary").

### 8.7 Itinerario (timeline)

- Encabezado: título del viaje (h1), fechas, nº de días, botón primary "Save trip".
- Selector de día: tabs pill horizontales `Day 1 · Day 2 · …` (activo `bg-lime text-navy`).
- Barra de progreso (`h-1.5 rounded-full bg-navy-700` con relleno `bg-lime`) mostrando el día actual.
- Timeline vertical: línea de 2 px en `line` a la izquierda; cada parada es un nodo circular de 12 px (`bg-lime` si es la actual, `border-2 border-steel` si no) + card compacta: hora (`label` muted), nombre (h3), duración, distancia/tiempo al siguiente punto (`Route` + muted), "Local tip" opcional en un bloque `bg-blue/15 border-l-2 border-lime rounded-r-[12px] p-3`.
- En desktop: timeline a la izquierda (40 %) + mapa a la derecha (60 %, sticky). En móvil: mapa colapsable arriba (h-56) o en un bottom sheet.

### 8.8 Mapa (Leaflet)

- Tiles oscuros que combinan con navy: CARTO Dark Matter `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png` con su atribución.
- Marcadores: `L.divIcon` con HTML propio — círculo de 28 px `bg-lime text-navy` con número de parada en Geist 600; el seleccionado crece a 36 px con anillo `ring-4 ring-lime/30`.
- Ruta entre paradas: polyline lima, 3 px, `dashArray: "6 8"`.
- Contenedor: `rounded-[20px] overflow-hidden border border-line`.
- Cargar con `next/dynamic(() => import(...), { ssr: false })`.

### 8.9 Navegación

**Desktop (≥ 1024 px): sidebar izquierdo**
- `w-64 bg-navy-950 border-r border-line`, logo horizontal arriba (h-9, padding 24 px).
- Items: `rounded-full h-11 px-4 gap-3 text-steel hover:bg-navy-800 hover:text-pale`. Activo: `bg-lime text-navy font-semibold`.
- Items: **Explore** (`Compass`), **Chat with Kai** (`MessageCircle`), **My Trips** (`Route`), **Saved** (`Heart`), **Settings** (`Settings`, separado al fondo).
- Abajo: tarjeta "Currently exploring · El Salvador" en `bg-navy-800 rounded-[20px]` con ícono `MapPin` lima.

**Móvil (< 1024 px): header + barra inferior**
- Header: `h-14 bg-navy/80 backdrop-blur border-b border-line`, isotipo compacto a la izquierda, avatar/menú a la derecha.
- **Bottom tab bar** fija (reemplaza el menú hamburguesa actual): `bg-navy-950/95 backdrop-blur border-t border-line`, 4 tabs (Explore, Chat, Trips, Saved) con ícono 22 px + label 11 px. Activo: ícono y texto lima. Respeta `pb-[env(safe-area-inset-bottom)]`.

### 8.10 Estados

- **Vacío:** ilustración con el isotipo lima grande al 15 % de opacidad + título h3 + texto + un botón. Ej. Saved vacío: "Nothing saved yet — ask Kai for ideas."
- **Cargando:** skeletons `bg-navy-800` con shimmer sutil (`navy-800 → navy-700`), misma forma que el contenido final.
- **Error:** card `border-l-2` en `#ff6b6b`, texto pale, botón ghost "Try again". (El rojo es el único color fuera de la paleta y solo para errores.)
- **Éxito/toast:** pill `bg-pale text-navy` abajo al centro, con `Check` en `blue`.

### 8.11 Superficies claras (uso puntual)

Para contenido largo de lectura (p. ej. detalle de destino en un sheet, o una sección editorial) se permite una superficie clara:
- Fondo `pale`, texto `navy`, secundario `#5b6b85`, links y acentos `blue`, bordes `steel`.
- Lima solo como fondo de badges/botones con texto navy.
- El logo **no** va sobre superficies claras.

---

## 9. Tokens para `app/globals.css` (Tailwind v4)

Reemplaza el contenido de `app/globals.css` con esto. Genera utilidades como `bg-navy`, `text-lime`, `border-line`, `bg-navy-800`, `font-display`, `rounded-card`, etc.

```css
@import "tailwindcss";

@theme {
  /* Brand palette (oficial) */
  --color-blue: #1129d3;
  --color-lime: #d2ff43;
  --color-steel: #c8d2de;
  --color-pale: #eaf4fd;
  --color-navy: #162542;

  /* Derivados para el tema oscuro */
  --color-navy-950: #0f1a30;
  --color-navy-800: #1e3157;
  --color-navy-700: #26395f;
  --color-line: #2e4270;
  --color-muted: #8b9ab0;
  --color-blue-soft: #8a99ff;
  --color-blue-hover: #0e22b0;
  --color-lime-hover: #e0ff7a;
  --color-danger: #ff6b6b;

  /* Tipografía (las variables vienen de next/font en layout.tsx) */
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-outfit), var(--font-geist-sans), sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;

  /* Radios */
  --radius-chip: 10px;
  --radius-field: 16px;
  --radius-card: 20px;
  --radius-sheet: 28px;

  /* Movimiento */
  --ease-kai: cubic-bezier(0.22, 1, 0.36, 1);
}

@layer base {
  html { color-scheme: dark; }
  body {
    background: var(--color-navy);
    color: var(--color-pale);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
  }
  h1, h2, h3 { font-family: var(--font-display); letter-spacing: -0.02em; }
  ::selection { background: var(--color-lime); color: var(--color-navy); }
}

@layer components {
  .bg-brand-deep { background: linear-gradient(135deg, var(--color-blue) 0%, var(--color-navy) 100%); }
  .photo-overlay { background: linear-gradient(180deg, rgb(22 37 66 / 0) 40%, rgb(22 37 66 / 0.9) 100%); }
}

* {
  scrollbar-width: thin;
  scrollbar-color: var(--color-line) transparent;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

Fuentes en `app/layout.tsx`:

```tsx
import { Geist, Geist_Mono, Outfit } from "next/font/google";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"], weight: ["500", "600", "700"] });

// <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} h-full`}>
// <body className="min-h-full bg-navy text-pale">
```

Metadata: `title: "Kai — AI guided by real locals"`, `icons: { icon: "/brand/kai-isotipo-lime.png" }`. El color del navegador va en un export aparte (no dentro de `metadata`): `export const viewport: Viewport = { themeColor: "#162542" };`

> Nota de migración: el código actual usa `bg-electric`, `bg-pale` como fondo y un logo con el ícono `Compass`. Todo eso se reemplaza: `electric` → `blue`, fondo `pale` → `navy`, logo → PNG de `public/brand/`.

---

## 10. Pantallas

### 10.1 Home / Explore (`app/page.tsx`)

Orden vertical:
1. **Hero:** overline lima "AI TRAVEL PLANNING FOR EL SALVADOR" · display "Plan your trip with people who actually live here." · párrafo steel · a la derecha (desktop) o debajo (móvil) una foto `rounded-[28px]` + mini card flotante "Local pick · Santa Ana Volcano · by Carlos, guía".
2. **Input conversacional** + quick prompts (8.2, 8.3).
3. **Stats** en pills: "20+ volcanoes", "300 km of Pacific coast", "120+ local guides".
4. **"Picked by locals this week"**: carrusel horizontal de cards con badge Local pick.
5. **"Inspiration for your trip"**: grid de destinos (8.5) con filtros chip (All, Beaches, Volcanoes, Colonial towns, Coffee).
6. **"How Kai works"**: 3 pasos (Tell Kai what you love → Locals' knowledge shapes the plan → Travel with your itinerary & map), cada uno con su número en un círculo lima con texto navy.

### 10.2 Chat con Kai (`app/chat/page.tsx`)

Layout de chat a pantalla completa, `max-w-3xl` centrado, input fijo abajo. Estado inicial vacío: isotipo stacked con tagline + 4 quick prompts grandes. Mock: una conversación de ejemplo donde Kai responde con un carrusel de 3 destinos y una propuesta de itinerario de 3 días con botón "Open itinerary".

### 10.3 Itinerario (`app/trips/[id]/page.tsx`)

Ver 8.7 + 8.8. Mock: "3 days of surf & volcanoes" — Día 1 El Tunco, Día 2 Santa Ana Volcano + Lago de Coatepeque, Día 3 Ruta de las Flores.

### 10.4 Detalle de destino (`app/destinations/[id]/page.tsx`)

Foto grande `rounded-[28px]`, nombre (h1), región/categoría, rating, botones "Add to trip" (primary) y guardar (icon). Secciones: "Why locals love it" (cita + avatar del local), "Good to know" (mejor hora, costo, cómo llegar, seguridad), "Nearby" (cards compactas), mini mapa.

### 10.5 Saved (`app/saved/page.tsx`)

Grid de cards guardadas + estado vacío (8.10).

### 10.6 My Trips (`app/trips/page.tsx`)

Lista de viajes como cards horizontales: foto `rounded-[16px]`, título, fechas, nº de paradas, barra de progreso (como en 8.7).

---

## 11. Voz y copy

- **Cálida, local, segura.** Kai habla como un amigo salvadoreño que sabe dónde está lo bueno.
- Frases cortas. Verbos de acción. Segunda persona ("you").
- Destaca la fuente humana: "Locals say…", "Carlos recommends…", "A favorite among surfers in El Zonte".
- Sin exageraciones de agencia ("paradise", "unforgettable", "hidden gem" están prohibidos). Concreto > adjetivos: "Black sand, warm water, sunsets at 5:40 pm" en lugar de "amazing beach".
- Botones con verbo: "Plan my trip", "Add to trip", "Ask Kai", "Save". Nunca "Submit" ni "Click here".
- Kai puede usar alguna palabra local con contexto ("pupusas", "chivo") pero sin caricatura.

---

## 12. Orden de construcción

1. Base: `app/globals.css` (sección 9) y `app/layout.tsx` con fuentes, `metadata` y `viewport`.
2. Datos mock en `lib/`: `destinations.ts` (con `localPick?: { name: string; role: string; quote: string }` e `image?: string`), `trips.ts`, `chat.ts`, `nav-items.ts`. Estado del chat y de "Saved" con zustand en `lib/store.ts`.
3. Navegación (8.9): `components/layout/logo.tsx`, `sidebar.tsx`, `mobile-header.tsx`, `bottom-nav.tsx`, y un `components/layout/app-shell.tsx` que las combine. El shell va en `app/layout.tsx` para que todas las pantallas lo compartan.
4. Componentes base reutilizables en `components/ui/`: botones, chip, badge "Local pick", card de destino.
5. Home (10.1).
6. Chat (10.2).
7. Itinerario con timeline y mapa (10.3).
8. Detalle de destino (10.4), Saved (10.5) y My Trips (10.6).
9. Revisión final contra la checklist de la sección 13.

---

## 13. Checklist de calidad (revisar antes de dar algo por terminado)

- [ ] Fondo de página `navy`; superficies `navy-800`/`navy-700`; nada de fondo blanco por defecto.
- [ ] Nunca texto/ícono azul `#1129d3` sobre navy (usar `blue-soft`). Nunca lima sobre fondo claro.
- [ ] Máximo **un** botón lima principal por vista.
- [ ] El logo es el PNG de `public/brand/`, nunca texto ni ícono de lucide.
- [ ] Cada recomendación con origen local muestra el badge **Local pick**.
- [ ] Botones, chips y tabs son pills (`rounded-full`); cards `rounded-[20px]`.
- [ ] Ninguna forma, máscara o decoración está construida a partir del logo.
- [ ] Objetivos táctiles ≥ 44 px; foco visible en lima en todos los interactivos.
- [ ] Funciona a 375 px de ancho sin scroll horizontal; bottom nav en móvil, sidebar en desktop.
- [ ] Solo íconos de `lucide-react`; sin dependencias nuevas; sin `tailwind.config.js`.
- [ ] `"use client"` solo donde hay estado/eventos; Leaflet con `ssr: false` dentro de un Client Component.
- [ ] Se cumplen las 9 reglas técnicas de la sección 2.1 (params como Promise + `generateStaticParams`, sin `new Date()`/`Math.random()` en el servidor, sin `useSearchParams`).
- [ ] `prefers-reduced-motion` respetado.
- [ ] Copy en inglés, con la voz de la sección 11.
