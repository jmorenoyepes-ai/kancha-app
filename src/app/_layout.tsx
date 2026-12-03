import { BigShoulders_800ExtraBold, BigShoulders_900Black } from "@expo-google-fonts/big-shoulders";
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, useFonts } from "@expo-google-fonts/manrope";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { C, F } from "@/theme";

SplashScreen.preventAutoHideAsync();

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.night, card: C.night, text: C.chalk, border: C.line, primary: C.lime } };

export default function RootLayout() {
  const [loaded] = useFonts({ BigShoulders_800ExtraBold, BigShoulders_900Black, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold });
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.night }}>
      <ThemeProvider value={theme}>
        <AuthProvider>
          <CartProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: C.night },
              headerStyle: { backgroundColor: C.night },
              headerTintColor: C.chalk,
              headerTitleStyle: { fontFamily: F.semibold },
              headerShadowVisible: false,
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="producto/[slug]" options={{ title: "", headerTransparent: true }} />
            {/* los juegos ocupan toda la pantalla; sin gesto de volver para no salir sin querer al arrastrar */}
            <Stack.Screen name="juego/[id]" options={{ headerShown: false, gestureEnabled: false, animation: "fade" }} />
            <Stack.Screen name="personaliza" options={{ headerShown: false }} />
            <Stack.Screen name="carrito" options={{ title: "Carrito" }} />
            <Stack.Screen name="checkout" options={{ title: "Pagar" }} />
            <Stack.Screen name="ingresar" options={{ title: "Tu cuenta", presentation: "modal" }} />
            <Stack.Screen name="pedido/[number]" options={{ headerShown: false, gestureEnabled: false, animation: "fade" }} />
          </Stack>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
