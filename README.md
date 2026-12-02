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
src/components/       interfaz (botones con respuesta al toque, tarjetas)
src/lib/api.ts        cliente de la API de la web
src/lib/auth.tsx      sesión (JWT guardado cifrado con expo-secure-store)
src/lib/games.ts      reglas de los juegos, idénticas a la web
src/theme.ts          colores y tipografías de la marca
```

## Calidad

```bash
npm run typecheck
npm run lint
npx expo-doctor
```
