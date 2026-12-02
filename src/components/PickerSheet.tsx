import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Display, PressableScale, T } from "@/components/ui";
import { C, F, R, S } from "@/theme";

/** Lista para elegir una opción (departamento, ciudad, banco) en una hoja que sube desde abajo */
export default function PickerSheet({ open, title, options, value, onPick, onClose }: { open: boolean; title: string; options: string[]; value?: string; onPick: (v: string) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={st.scrim} onPress={onClose} accessibilityLabel="Cerrar" />
      <View style={[st.sheet, { paddingBottom: insets.bottom + S.md }]}>
        <View style={st.grab} />
        <Display size={26} style={{ paddingHorizontal: S.md, marginBottom: S.sm }}>
          {title}
        </Display>
        <FlatList
          data={options}
          keyExtractor={(o) => o}
          renderItem={({ item }) => (
            <PressableScale onPress={() => { onPick(item); onClose(); }} style={[st.opt, item === value && { backgroundColor: C.night3 }]} accessibilityState={{ selected: item === value }}>
              <T style={{ fontFamily: item === value ? F.bold : F.body }}>{item}</T>
              {item === value ? <T style={{ color: C.lime }}>✓</T> : null}
            </PressableScale>
          )}
        />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "rgba(4,8,6,0.6)" },
  sheet: { maxHeight: "70%", backgroundColor: C.night2, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg, paddingTop: S.sm },
  grab: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, marginBottom: S.md },
  opt: { flexDirection: "row", justifyContent: "space-between", minHeight: 52, alignItems: "center", paddingHorizontal: S.md, borderRadius: R.sm, marginHorizontal: S.sm },
});
