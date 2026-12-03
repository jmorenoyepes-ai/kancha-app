import { Image } from "expo-image";
import { View } from "react-native";
import type { GameId } from "@/lib/games";

const BALL = require("@/../assets/games/balon.png");
const GLOVE = require("@/../assets/games/guante-palma.png");

/** Imagen de cada juego. La tanda junta balón y guante: ahí se patea y se ataja */
export default function GameArt({ id, size }: { id: GameId; size: number }) {
  if (id !== "tanda") return <Image source={id === "penaltis" ? BALL : GLOVE} style={{ width: size, height: size }} contentFit="contain" />;
  return (
    <View style={{ width: size, height: size }}>
      <Image source={GLOVE} style={{ position: "absolute", right: 0, top: 0, width: size * 0.72, height: size * 0.72, transform: [{ rotate: "14deg" }] }} contentFit="contain" />
      <Image source={BALL} style={{ position: "absolute", left: 0, bottom: 0, width: size * 0.62, height: size * 0.62 }} contentFit="contain" />
    </View>
  );
}
