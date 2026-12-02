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
src/app/juego/        pantalla completa de cada juego
src/components/games/ juegos 2D: cámara en perspectiva, cancha, partículas, resultado
src/components/       interfaz (botones con respuesta al toque, tarjetas)
src/lib/api.ts        cliente de la API de la web
src/lib/auth.tsx      sesión (JWT guardado cifrado con expo-secure-store)
src/lib/games.ts      reglas de los juegos, idénticas a la web
src/theme.ts          colores y tipografías de la marca
```

## Juegos

Los dos juegos de la web, en 2D con perspectiva real (sin motor 3D) para que corran livianos en cualquier celular:

- **Racha de penaltis:** toca y mantén para apuntar y cargar; suelta para patear. El arquero usa la misma
  fórmula de la web (`penaltyKeeper`): lee el tiro o adivina según las zonas a las que más pateas.
- **El muro:** arrastra el dedo para mover los guantes; los remates aceleran y traen más efecto.

La lógica corre en un bucle propio y solo escribe valores compartidos de Reanimated, así React no se
vuelve a pintar en cada cuadro. Al terminar se valida la partida con `/api/games` (igual que la web) y,
con sesión iniciada, el cupón queda en la cuenta. El balón y el guante son los renders de la propia web
(`Sport-web/public/renders`).

## Calidad

```bash
npm run typecheck
npm run lint
npx expo-doctor
```
