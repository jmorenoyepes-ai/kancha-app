import { Redirect, router, useLocalSearchParams } from "expo-router";
import Muro from "@/components/games/Muro";
import Penalties from "@/components/games/Penalties";
import WebGame from "@/components/games/WebGame";

/**
 * Pantalla completa de cada juego. Por defecto el juego 3D de la web; con ?modo=ligero, la versión 2D
 * nativa (para celulares lentos o sin buena conexión).
 */
export default function Juego() {
  const { id, modo } = useLocalSearchParams<{ id: string; modo?: string }>();
  if (id !== "penaltis" && id !== "portero") return <Redirect href="/juegos" />;
  if (modo === "ligero") return id === "penaltis" ? <Penalties /> : <Muro />;
  return <WebGame game={id} onLight={() => router.setParams({ modo: "ligero" })} />;
}
