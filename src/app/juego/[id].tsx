import { Redirect, useLocalSearchParams } from "expo-router";
import Muro from "@/components/games/Muro";
import Penalties from "@/components/games/Penalties";

/** Pantalla completa de cada juego */
export default function Juego() {
  const { id } = useLocalSearchParams<{ id: string }>();
  if (id === "penaltis") return <Penalties />;
  if (id === "portero") return <Muro />;
  return <Redirect href="/juegos" />;
}
