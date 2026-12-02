import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** Guarda el token de sesión: cifrado en el celular (SecureStore); en la versión web, localStorage */
const web = Platform.OS === "web";

export const tokenStore = {
  get: (k: string) => (web ? Promise.resolve(globalThis.localStorage?.getItem(k) ?? null) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) => (web ? Promise.resolve(globalThis.localStorage?.setItem(k, v)) : SecureStore.setItemAsync(k, v)),
  remove: (k: string) => (web ? Promise.resolve(globalThis.localStorage?.removeItem(k)) : SecureStore.deleteItemAsync(k)),
};
