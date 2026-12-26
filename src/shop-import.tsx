import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { fromEvidence, nameFor, PLAIN } from './analysis-domain';
import { COLORS, Garment } from './domain';
import { habits } from './habits';
import { downloadPicture, ShopHandle, ShopView } from './link-view';
import { localEvidence } from './local-analysis';
import { largerPictures, Purchase, readPurchases } from './order-read';
import { Big, Line, RoundButton, s as p } from './page-ui';
import { persistPhoto } from './photos';
import { findLink } from './product-link';
import { SafePage } from './safe-page';
import { isClosedShop, SHOPS } from './shops';
import { C, T, themed } from './theme';

/** Brings the picture of a purchase to the phone and makes a garment of it. Undefined when it turns out to be none. */
async function bringIn(purchase: Purchase): Promise<Garment | undefined> {
  let image: string | undefined, problem: unknown;
  for (const address of largerPictures(purchase.image)) { try { image = await downloadPicture(address); break; } catch (error) { problem = error; } }
  if (!image) throw problem;
  const evidence = await localEvidence(image).catch(() => ({} as Awaited<ReturnType<typeof localEvidence>>)), seen = fromEvidence(evidence);
  const category = purchase.category ?? seen.category;
  if (!category) return undefined;
  const subtype = purchase.category ? purchase.subtype : seen.subtype, colorName = purchase.colorName ?? seen.colorName;
  const color = COLORS.find(entry => entry.name === colorName) ?? COLORS[0];
  return { id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: purchase.name || seen.name || nameFor(colorName, PLAIN[category]), brand: purchase.brand, category, subtype, color: color.hex, colorName: color.name, fit: 'Düz', ...habits(subtype), backdrop: 'Krem', image: persistPhoto(image), worn: !!evidence.person || undefined };
}

/** Past purchases: the person signs in to a shop, opens their orders and picks what goes into the wardrobe. */
export function ShopImport({ items, onClose, onAdd, onDone }: { items: Garment[]; onClose: () => void; onAdd: (item: Garment) => void; onDone: (count: number) => void }) {
  const [shop, setShop] = useState<{ name: string; url: string }>(), [query, setQuery] = useState(''), [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false), [reading, setReading] = useState(false), [found, setFound] = useState<Purchase[]>(), [chosen, setChosen] = useState(new Set<string>());
  const [step, setStep] = useState(''), [added, setAdded] = useState(0);
  const view = useRef<ShopHandle>(null), place = useRef(''), alive = useRef(true), patience = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(patience.current); }; }, []);
  const needle = query.trim().toLocaleLowerCase('tr'), shops = SHOPS.filter(entry => entry.name.toLocaleLowerCase('tr').includes(needle));
  function open(next: { name: string; url: string }) {
    if (isClosedShop(next.url)) { setNotice('Amazon, sipariş bilgilerinin başka uygulamalarca okunmasına izin vermiyor. Ürün görselini kopyalayıp yapıştırarak ekleyebilirsin.'); return; }
    setNotice(''); place.current = next.url; setLoading(true); setShop(next);
  }
  function other() {
    const link = findLink(query.includes('/') ? query : `${query.trim()}/`) ?? findLink(`https://${query.trim()}`);
    if (link) open({ name: new URL(link).hostname.replace(/^(www|m|tr)\./, ''), url: link }); else setNotice('Listede yok. Mağazanın internet adresini yaz, örneğin network.com.tr');
  }
  function read() {
    if (reading) return;
    if (isClosedShop(place.current)) { setNotice('Bu sayfa okunmuyor.'); return; }
    setNotice(''); setReading(true); view.current?.read();
    clearTimeout(patience.current);
    patience.current = setTimeout(() => { setReading(false); setNotice('Sayfa cevap vermedi. Tam açılınca yeniden dene.'); }, 6000);
  }
  async function add() {
    const wanted = found?.filter(entry => chosen.has(entry.key)) ?? [];
    if (!wanted.length || step) return;
    let done = 0; const missed: string[] = [];
    for (const [index, purchase] of wanted.entries()) {
      setStep(`Ekleniyor · ${index + 1}/${wanted.length}`);
      try { const item = await bringIn(purchase); if (!alive.current) return; if (item) { onAdd(item); done++; } else missed.push(purchase.key); }
      catch { missed.push(purchase.key); }
      if (!alive.current) return;
    }
    setStep(''); setAdded(value => value + done);
    // What could not be brought in stays on the list, so it is clear what is missing.
    setChosen(new Set()); setFound(missed.length ? found!.filter(entry => missed.includes(entry.key)) : undefined);
    setNotice(missed.length ? `${done} parça eklendi. Aşağıdaki ${missed.length} ürünün görseli alınamadı veya kıyafet olduğu anlaşılamadı. Görselini kopyalayıp “Kıyafetlerimi ekle” bölümüne yapıştırabilirsin.` : `${done} parça eklendi. Başka siparişlerini de açabilirsin.`);
  }
  const leave = () => { if (step) return; if (found) { setFound(undefined); setNotice(''); } else if (added) onDone(added); else if (shop) { setShop(undefined); setNotice(''); } else onClose(); };
  return <Modal visible animationType="slide" onRequestClose={leave}><SafePage>
    <View style={p.bar}><RoundButton icon="chevron-back" label="Geri dön" onPress={leave} /><Text accessibilityRole="header" numberOfLines={1} style={[T.title(23), { color: C.ink, flex: 1 }]}>{found ? 'Hangileri senin?' : shop?.name ?? 'İnternetten aldıklarım'}</Text>{added > 0 && !step && <Pressable accessibilityRole="button" onPress={() => onDone(added)} style={s.done}><Text style={p.link}>Bitti</Text></Pressable>}</View>
    {!shop && <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={p.pageBody}>
      <Text style={p.muted}>Mağazana giriş yap, siparişlerim sayfasını aç. Oradaki kıyafetleri bulup sana gösterelim, istediklerini seç.</Text>
      <View style={s.tip}><Ionicons name="lock-closed-outline" size={19} color={C.green} /><Text style={[p.muted, { flex: 1 }]}>Girişin mağazanın kendi sayfasında olur. Şifreni görmeyiz, siparişlerin telefonundan çıkmaz. Pencereyi kapatınca oturum da kapanır.</Text></View>
      <TextInput accessibilityLabel="Mağaza ara" value={query} onChangeText={value => { setQuery(value); setNotice(''); }} onSubmitEditing={() => { if (shops.length === 1) open(shops[0]); else if (!shops.length) other(); }} placeholder="Mağaza ara veya adresini yaz" placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false} style={[p.input, { marginTop: 16, marginBottom: 6 }]} />
      {shops.map((entry, index) => <Line key={entry.name} icon="storefront-outline" title={entry.name} onPress={() => open(entry)} last={index === shops.length - 1} />)}
      {!shops.length && <View style={{ marginTop: 10 }}><Big label="Bu mağazayı aç" icon="globe-outline" onPress={other} /></View>}
      {!!notice && <Text accessibilityLiveRegion="polite" style={[s.notice, { marginTop: 12 }]}>{notice}</Text>}
    </ScrollView>}
    {shop && <View style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: C.panel }}><ShopView ref={view} url={shop.url} onLoading={setLoading} onPlace={url => { place.current = url; }} onFail={() => { setLoading(false); setNotice('Sayfa açılamadı. İnternetini kontrol edip geri dön ve yeniden dene.'); }} onEntries={entries => {
        clearTimeout(patience.current); setReading(false);
        const purchases = readPurchases(entries, shop.name, items);
        if (!purchases.length) { setNotice('Bu sayfada kıyafet bulamadım. Siparişlerim sayfasını veya bir siparişin ayrıntısını aç, görseller yüklenince yeniden dene.'); return; }
        setNotice(''); setChosen(new Set(purchases.filter(entry => entry.category && !entry.returned && !entry.owned).map(entry => entry.key))); setFound(purchases);
      }} /></View>
      <View accessibilityLiveRegion="polite" style={s.foot}>
        <Text style={notice ? s.notice : p.muted}>{notice || 'Giriş yap ve siparişlerim sayfasını aç. Sayfadaki görseller görününce düğmeye dokun.'}</Text>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><RoundButton icon="arrow-back" label="Önceki sayfa" onPress={() => view.current?.back()} /><Big flex={1} label={reading ? 'Okunuyor…' : loading ? 'Sayfa açılıyor…' : 'Bu sayfadaki kıyafetleri bul'} icon="shirt-outline" disabled={reading} onPress={read} /></View>
      </View>
      {found && <View style={[StyleSheet.absoluteFill, { backgroundColor: C.bg }]}>
        <ScrollView contentContainerStyle={p.pageBody}>
          <Text accessibilityLiveRegion="polite" style={notice ? s.notice : p.muted}>{notice || `${found.length} ürün bulundu. Sende olmayanların veya başkasına aldıklarının işaretini kaldır.`}</Text>
          {found.map(entry => { const on = chosen.has(entry.key), note = [entry.brand, entry.category, entry.colorName].filter(Boolean).join(' · '); return <Pressable key={entry.key} accessibilityRole="checkbox" accessibilityLabel={entry.name || 'Adı okunamayan ürün'} accessibilityState={{ checked: on, disabled: !!step }} disabled={!!step} onPress={() => setChosen(previous => { const next = new Set(previous); if (!next.delete(entry.key)) next.add(entry.key); return next; })} style={[s.row, !on && { opacity: .6 }]}>
            <Image source={{ uri: entry.image }} resizeMode="contain" style={s.thumb} />
            <View style={{ flex: 1 }}><Text style={p.lineTitle}>{entry.name || 'Adı okunamadı'}</Text><Text style={p.muted}>{note || 'Kıyafetse seç, türünü telefonun bulsun'}</Text>{(entry.returned || entry.owned) && <Text style={[p.muted, { color: C.coral }]}>{entry.returned ? 'İade veya iptal edilmiş görünüyor' : 'Aynı isimde bir parçan var'}</Text>}</View>
            <View style={[s.check, on && { backgroundColor: C.coral, borderColor: C.coral }]}>{on && <Ionicons name="checkmark" size={18} color={C.white} />}</View>
          </Pressable>; })}
        </ScrollView>
        <View style={s.foot}>{step ? <View style={s.busy}><ActivityIndicator color={C.coral} /><Text style={p.muted}>{step}</Text></View> : <Big label={chosen.size ? `${chosen.size} parçayı gardırobuma ekle` : 'Eklenecek parça seç'} icon="checkmark" disabled={!chosen.size} onPress={() => { void add(); }} />}</View>
      </View>}
    </View>}
  </SafePage></Modal>;
}
const s = themed(() => StyleSheet.create({
  tip: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginTop: 14, padding: 14, backgroundColor: C.panel, borderRadius: T.r(16) }, notice: { color: C.warningText, fontSize: 13, lineHeight: 19 }, done: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  foot: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 6, gap: 10, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg, width: '100%', maxWidth: 700, alignSelf: 'center' }, busy: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 50 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }, thumb: { width: 62, height: 80, borderRadius: T.r(10), backgroundColor: '#FFFFFF' },
  check: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, borderColor: C.muted, alignItems: 'center', justifyContent: 'center' },
}));
