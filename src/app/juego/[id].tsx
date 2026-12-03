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
  if (id !== "penaltis" && id !== "portero" && id !== "tanda") return <Redirect href="/juegos" />;
  // la tanda solo existe en 3D (no tiene versión ligera)
  if (id === "tanda") return <WebGame game={id} />;
  if (modo === "ligero") return id === "penaltis" ? <Penalties /> : <Muro />;
  return <WebGame game={id} onLight={() => router.setParams({ modo: "ligero" })} />;
}
