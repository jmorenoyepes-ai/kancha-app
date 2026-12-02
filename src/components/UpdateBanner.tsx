import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import { Platform, StyleSheet, View } from "react-native";
import { PressableScale, T } from "@/components/ui";
import { api } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { C, F, R, S } from "@/theme";

type AppInfo = { android: { version: string | null; download: string | null }; page: string };

/** Compara versiones "1.2.0" por partes numéricas */
export function isNewer(remote: string, local: string) {
  const a = remote.split(".").map(Number), b = local.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

/** Aviso en el inicio cuando la web publica una versión del APK más nueva que la instalada */
export default function UpdateBanner() {
  const { data } = useFetch("app", () => api<AppInfo>("/api/v1/app"));
  const local = Constants.expoConfig?.version ?? "0.0.0";
  const remote = data?.android.version;
  if (Platform.OS !== "android" || !remote || !isNewer(remote, local)) return null;
  return (
    <PressableScale onPress={() => WebBrowser.openBrowserAsync(data.android.download ?? data.page)} accessibilityRole="link" style={st.box}>
      <View style={{ flex: 1 }}>
        <T style={{ fontFamily: F.bold, color: C.night }}>Hay una versión nueva ({remote})</T>
        <T style={{ color: C.night, fontSize: 13 }}>Toca para descargarla. Tienes la {local}.</T>
      </View>
      <T style={{ color: C.night, fontSize: 20 }}>↓</T>
    </PressableScale>
  );
}

const st = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: S.md, backgroundColor: C.gold, borderRadius: R.md, padding: S.md, marginHorizontal: S.md, marginBottom: S.lg },
});
