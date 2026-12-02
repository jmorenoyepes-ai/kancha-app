import { NativeTabs } from "expo-router/native-tabs";
import { C, F } from "@/theme";

// Barra de pestañas nativa del sistema (sin animación entre pestañas: son pares, no niveles)
export default function TabsLayout() {
  return (
    <NativeTabs backgroundColor={C.night} indicatorColor={C.night3} iconColor={C.mute} tintColor={C.chalk} labelStyle={{ default: { fontFamily: F.semibold, color: C.mute }, selected: { fontFamily: F.semibold, color: C.chalk } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="home" sf={{ default: "house", selected: "house.fill" }} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tienda">
        <NativeTabs.Trigger.Label>Tienda</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="storefront" sf={{ default: "bag", selected: "bag.fill" }} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="juegos">
        <NativeTabs.Trigger.Label>Juegos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="sports_soccer" sf="soccerball" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="cuenta">
        <NativeTabs.Trigger.Label>Cuenta</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="person" sf={{ default: "person", selected: "person.fill" }} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
