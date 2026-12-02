import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import CartButton from "@/components/CartButton";
import ProductCard from "@/components/ProductCard";
import { Chip, Display, ErrorView, Skeleton, T } from "@/components/ui";
import { getCategories, getProducts, type Product } from "@/lib/api";
import { useFetch } from "@/lib/useFetch";
import { C, F, R, S } from "@/theme";

const PAGE = 20;

export default function Tienda() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const colW = (width - S.md * 3) / 2;
  const cats = useFetch("categorias", getCategories).data?.categories ?? [];
  const [cat, setCat] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  // búsqueda con espera de 350 ms para no pedir en cada letra
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);
  const key = `${cat ?? ""}|${query}`;
  const first = useFetch(key, () => getProducts({ category: cat ?? undefined, q: query || undefined, limit: PAGE, offset: 0 }));
  // páginas siguientes, ligadas a la búsqueda actual (si cambia la búsqueda se descartan solas)
  const [more, setMore] = useState<{ key: string; items: Product[] }>({ key: "", items: [] });
  const [loadingMore, setLoadingMore] = useState(false);
  const extra = more.key === key ? more.items : [];
  const items = first.loading ? [] : [...(first.data?.items ?? []), ...extra];
  const total = first.data?.total ?? 0;
  const loading = first.loading || loadingMore;
  const error = first.error ?? "";

  async function loadMore() {
    if (loading || items.length >= total) return;
    setLoadingMore(true);
    try {
      const r = await getProducts({ category: cat ?? undefined, q: query || undefined, limit: PAGE, offset: items.length });
      setMore({ key, items: [...extra, ...r.items] });
    } catch {
      // sin red: se intentará de nuevo al seguir bajando
    } finally {
      setLoadingMore(false);
    }
  }


  return (
    <View style={{ flex: 1, backgroundColor: C.night, paddingTop: insets.top + S.md }}>
      <View style={{ paddingHorizontal: S.md }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Display size={44}>Tienda</Display>
          <CartButton />
        </View>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Buscar guayos, balones, camisetas…"
          placeholderTextColor={C.mute}
          style={st.search}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Buscar productos"
        />
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.chips}>
          <Chip label="Todo" on={!cat} onPress={() => setCat(null)} />
          {cats.map((c) => (
            <Chip key={c.id} label={c.label} on={cat === c.id} onPress={() => setCat(c.id)} />
          ))}
        </ScrollView>
      </View>
      {error && items.length === 0 ? (
        <ErrorView message={error} onRetry={first.reload} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(p) => p.id}
          numColumns={2}
          columnWrapperStyle={{ gap: S.md }}
          contentContainerStyle={{ padding: S.md, gap: S.lg, paddingBottom: S.xl * 2 }}
          renderItem={({ item }) => <ProductCard p={item} width={colW} />}
          onEndReachedThreshold={0.6}
          onEndReached={loadMore}
          ListHeaderComponent={<T style={{ color: C.mute, fontSize: 13 }}>{loading && items.length === 0 ? "Cargando…" : `${total} productos`}</T>}
          ListEmptyComponent={
            !loading ? (
              <T style={{ color: C.chalk2, textAlign: "center", marginTop: S.xl }}>No encontramos productos con esa búsqueda.</T>
            ) : (
              // mientras carga, la forma de la cuadrícula (sin saltos cuando llegan los productos)
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: S.md }}>
                {[0, 1, 2, 3].map((i) => (
                  <View key={i} style={{ width: colW }}>
                    <Skeleton style={{ aspectRatio: 1 }} />
                    <Skeleton style={{ height: 14, width: "75%", marginTop: 10, borderRadius: 6 }} />
                  </View>
                ))}
              </View>
            )
          }
          ListFooterComponent={loading && items.length > 0 ? <ActivityIndicator color={C.chalk} style={{ marginTop: S.md }} /> : undefined}
          keyboardDismissMode="on-drag"
        />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  search: { marginTop: S.md, minHeight: 48, borderRadius: R.pill, borderWidth: 1, borderColor: C.line, paddingHorizontal: S.md + 4, color: C.chalk, fontFamily: F.body, fontSize: 16, backgroundColor: C.night2 },
  chips: { gap: S.sm, paddingHorizontal: S.md, paddingVertical: S.md },
});
