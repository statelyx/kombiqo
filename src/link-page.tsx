import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { downloadPicture, LinkView } from './link-view';
import { Big, RoundButton, s as p } from './page-ui';
import { findLink, Product, readProduct } from './product-link';
import { SafePage } from './safe-page';
import { C, T, themed } from './theme';

const COPY = 'Sayfadaki ürün görselinin üzerine basılı tut, Kopyala de. Sonra geri dönüp Yapıştır’a dokun.';
/** Opens a product's page in the shop, shows the pictures found there and brings the chosen one into the wardrobe. */
export function LinkPage({ start, onClose, onPick }: { start?: string; onClose: () => void; onPick: (image: string, product: Product) => void }) {
  const [address, setAddress] = useState(start ?? ''), [url, setUrl] = useState(start), [loading, setLoading] = useState(!!start);
  const [product, setProduct] = useState<Product>(), [looked, setLooked] = useState(false), [chosen, setChosen] = useState(0), [taking, setTaking] = useState(false), [notice, setNotice] = useState('');
  function open() {
    const link = findLink(address);
    if (!link) { setNotice('Bu bir ürün linki gibi görünmüyor. Mağazada ürünü açıp adresini kopyala.'); return; }
    setNotice(''); setProduct(undefined); setLooked(false); setChosen(0); setLoading(true); setUrl(link);
  }
  async function take() {
    if (!product || taking) return;
    setTaking(true); setNotice('');
    try { onPick(await downloadPicture(product.images[chosen]), product); }
    catch (error) { setTaking(false); setNotice(error instanceof Error && /çok küçük/.test(error.message) ? error.message : `Mağaza bu görselin indirilmesine izin vermedi. ${COPY}`); }
  }
  return <Modal visible animationType="slide" onRequestClose={onClose}><SafePage>
    <View style={p.bar}><RoundButton icon="chevron-back" label="Geri dön" onPress={onClose} /><Text accessibilityRole="header" style={[T.title(23), { color: C.ink, flex: 1 }]}>Ürün linki</Text></View>
    <View style={s.address}><TextInput accessibilityLabel="Ürün linki" value={address} onChangeText={setAddress} onSubmitEditing={open} placeholder="Mağazadaki ürünün linki" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} keyboardType="url" returnKeyType="go" selectTextOnFocus style={[p.input, { flex: 1 }]} /><RoundButton filled icon="arrow-forward" label="Ürünü getir" onPress={open} /></View>
    <View style={{ flex: 1, backgroundColor: C.panel }}>{url ? <LinkView key={url} url={url} onLoading={setLoading} onFail={() => { setLoading(false); setLooked(true); setNotice('Sayfa açılamadı. Linki ve internetini kontrol et.'); }} onFacts={facts => {
      setLooked(true);
      const found = readProduct(facts);
      // Later readings of the same page only add to the first one.
      setProduct(previous => found && (!previous || found.images.length >= previous.images.length) ? found : previous);
    }} /> : <View style={s.empty}><Ionicons name="link-outline" size={34} color={C.green} /><Text style={[p.muted, { textAlign: 'center' }]}>Zara, Boyner, Mavi veya başka bir mağazadaki ürünün linkini yapıştır. Sayfa burada açılır, ürünün görselini ve adını oradan alırız.</Text></View>}</View>
    {(!!url || !!notice) && <View accessibilityLiveRegion="polite" style={s.found}>
      {product ? <>
        <Text numberOfLines={2} style={p.lineTitle}>{[product.brand, product.name].filter(Boolean).join(' · ') || 'Ürün bulundu'}</Text>
        {product.images.length > 1 && <Text style={p.muted}>Ürünün tek başına göründüğü görseli seç.</Text>}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{product.images.map((image, index) => <Pressable key={image} accessibilityRole="button" accessibilityLabel={`${index + 1}. görsel`} accessibilityState={{ selected: chosen === index }} onPress={() => setChosen(index)} style={[s.thumb, chosen === index && { borderColor: C.coral }]}><Image source={{ uri: image }} resizeMode="contain" style={{ width: '100%', height: '100%' }} /></Pressable>)}</ScrollView>
        <Big label={taking ? 'Görsel alınıyor…' : 'Bu görselle devam et'} icon="checkmark" disabled={taking} onPress={() => { void take(); }} />
      </> : url && (loading || !looked) ? <View style={s.row}><ActivityIndicator color={C.coral} /><Text style={p.muted}>Ürün sayfası okunuyor…</Text></View> : url && !notice ? <Text style={p.muted}>Bu sayfadan ürün bilgisi alınamadı. {COPY}</Text> : null}
      {!!notice && <Text style={[p.muted, { color: C.warningText }]}>{notice}</Text>}
    </View>}
  </SafePage></Modal>;
}
const s = themed(() => StyleSheet.create({
  address: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingBottom: 12, width: '100%', maxWidth: 700, alignSelf: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 34 }, row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  found: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6, gap: 10, borderTopWidth: 1, borderColor: C.line, width: '100%', maxWidth: 700, alignSelf: 'center' },
  thumb: { width: 84, height: 108, borderRadius: T.r(12), borderWidth: 2, borderColor: C.line, backgroundColor: '#FFFFFF', overflow: 'hidden' },
}));
