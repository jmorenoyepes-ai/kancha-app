# Instrucciones para trabajar en la app KANCHA

App móvil de Expo/React Native. Prioriza patrones pensados para el celular, el rendimiento y que funcione en Android e iPhone.

## Expo cambia mucho: no confíes en lo que recuerdas

Cada versión del SDK trae cambios que rompen cosas. Antes de escribir código que use una API de Expo, EAS o React Native:

1. Mira la versión mayor de `expo` en `package.json` (hoy: SDK 58).
2. Consulta la documentación de esa versión: `https://docs.expo.dev/versions/v<mayor>.0.0/`
3. Para lo demás, usa https://docs.expo.dev/llms.txt (índice de toda la documentación).

## Comandos

```bash
npx expo install <paquete>  # SIEMPRE en vez de npm install: elige la versión compatible con el SDK
npx expo start              # servidor de desarrollo (se abre con Expo Go)
npm run lint                # linter
npm run typecheck           # TypeScript
npx expo-doctor             # revisa dependencias y configuración
npx expo install --fix      # corrige versiones incompatibles
```

Corre el linter y TypeScript antes de dar algo por terminado.

## Navegación

- Todo con **Expo Router**. Las pantallas viven en `src/app/`: cada archivo es una pantalla y los `_layout.tsx` definen la navegación.
  Lo que no es pantalla (componentes, hooks, utilidades) va fuera de `src/app/`.
- `Link`, `router` y `useLocalSearchParams` se importan de `expo-router`.

## Generar el APK

Con EAS (`npx eas-cli@latest build`) se compila en la nube sin Android Studio.

## Reglas

- Las carpetas `android/` e `ios/` se generan solas: nunca se editan a mano; lo nativo se configura en `app.json`.
- Expo Go solo trae sus módulos nativos incluidos. Si se agrega una librería con código nativo, hace falta un *development build*.
- Preferir los módulos oficiales de Expo antes que librerías de terceros.
- Todo en español: textos de la app, comentarios, documentación y mensajes de commit (autor `jmorenoyepes-ai`, sin coautores).
- Las reglas de los juegos (`src/lib/games.ts`) son copia exacta de la web (`Sport-web/src/lib/games.ts`): si cambian allá, se cambian aquí.
