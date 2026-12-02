# KANCHA — app móvil (Android)

App de la tienda KANCHA hecha con **Expo (React Native + TypeScript)**. Consume la API de la web
(`https://kancha-iota.vercel.app/api/v1`) y usa la misma cuenta, cupones y reglas de juegos.

## Probar en el celular

1. Instala **Expo Go** desde Play Store.
2. En esta carpeta: `npm install` y luego `npx expo start`.
3. Escanea el QR con Expo Go (celular y PC en la misma red Wi-Fi).

## Estructura

```
src/app/(tabs)/       pestañas: inicio, tienda, juegos, cuenta
src/app/producto/     ficha de producto
src/app/juego/        juego 3D (WebView) o versión ligera 2D
src/app/personaliza   personalizador de camiseta
src/app/carrito, checkout, pedido/  compra completa
src/components/games/ juegos 2D: cámara en perspectiva, cancha, partículas, resultado
src/components/       interfaz (botones con respuesta al toque, tarjetas)
src/lib/api.ts        cliente de la API de la web
src/lib/auth.tsx      sesión (JWT guardado cifrado con expo-secure-store)
src/lib/games.ts      reglas de los juegos, idénticas a la web
src/theme.ts          colores y tipografías de la marca
```

## Juegos

- **Juego 3D (por defecto):** la app abre el juego de la web (mismo estadio, arquero, modelos y sonidos) en un WebView,
  a pantalla completa y con la sesión de la app (`/api/v1/embed`). La web avisa a la app cada gol, atajada y el
  resultado para vibrar y actualizar los cupones.
- **Versión ligera:** los mismos juegos en 2D nativo (`src/components/games`), con las mismas reglas, para celulares lentos.

## Compras

- **Personalizador:** la camiseta 3D de la web (`/embed/camiseta`) arriba y los controles nativos abajo; mismos colores,
  patrones, cuellos, nombre y número que la web.
- **Carrito** guardado en el celular y **pago** con contraentrega, Nequi, PSE o tarjeta contra `/api/checkout`.

## Calidad

```bash
npm run typecheck
npm run lint
npx expo-doctor
```
