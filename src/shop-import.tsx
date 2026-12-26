import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TextInput } from './controls';
import Ionicons from '@expo/vector-icons/Ionicons';
import { bringIn } from './bring-in';
import { Garment } from './domain';
import { ShopHandle, ShopView } from './link-view';
import { Purchase, readPurchases } from './order-read';
import { Big, Line, RoundButton, s as p } from './page-ui';
import { findPicture } from './product-finder';
import { findLink, PageFacts, Product, readProduct } from './product-link';
import { ProductRow } from './product-row';
import { SafePage } from './safe-page';
import { ShopFrame } from './shop-frame';
import { isClosedShop, SHOPS } from './shops';
import { C, T, themed } from './theme';

const ACCOUNT = /sipari[sş]|order|hesab|account|profil/i;
/** A product's own page inside the shop, as opposed to a list of purchases. */
function productHere(facts?: PageFacts): Product | undefined {
  const product = facts && !ACCOUNT.test(new URL(facts.url).pathname) ? readProduct(facts) : undefined;
  return product?.category ? product : undefined;
}

/** Past purchases: the person signs in to a shop, opens their orders and picks what goes into the wardrobe. */
export function ShopImport({ items, onClose, onAdd, onDone }: { items: Garment[]; onClose: () => void; onAdd: (item: Garment) => void; onDone: (count: number) => void }) {
  const [shop, setShop] = useState<{ name: string; url: string }>(), [query, setQuery] = useState(''), [notice, setNotice] = useState(''), [good, setGood] = useState('');
  const [loading, setLoading] = useState(false), [reading, setReading] = useState(false), [found, setFound] = useState<Purchase[]>(), [chosen, setChosen] = useState(new Set<string>());
  const [step, setStep] = useState(''), [product, setProduct] = useState<Product>(), [added, setAdded] = useState(0);
  const view = useRef<ShopHandle>(null), place = useRef(''), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const needle = query.trim().toLocaleLowerCase('tr'), shops = SHOPS.filter(entry => entry.name.toLocaleLowerCase('tr').includes(needle));
  function open(next: { name: string; url: string }) {
    if (isClosedShop(next.url)) { setNotice('Amazon, sipariş bilgilerinin başka uygulamalarca okunmasına izin vermiyor. Ürün görselini kopyalayıp yapıştırarak ekleyebilirsin.'); return; }
    setNotice(''); place.current = next.url; setProduct(undefined); setLoading(true); setShop(next); Keyboard.dismiss();
  }
  function other() {
    const link = findLink(query.includes('/') ? query : `${query.trim()}/`) ?? findLink(`https://${query.trim()}`);
    if (link) open({ name: new URL(link).hostname.replace(/^(www|m|tr)\./, ''), url: link }); else setNotice('Listede yok. Mağazanın internet adresini yaz, örneğin network.com.tr');
  }
  async function read() {
    if (reading || step) return;
    if (isClosedShop(place.current)) { setNotice('Bu sayfa okunmuyor.'); return; }
    setNotice(''); setGood(''); setProduct(undefined); setReading(true);
    const page = await view.current?.read();
    if (!alive.current) return;
    setReading(false);
    if (!page) { setNotice('Sayfa cevap vermedi. Tam açılınca yeniden dene.'); return; }
    const own = productHere(page.facts), purchases = own ? [] : readPurchases(page.entries, shop!.name, items);
    if (own) { setProduct(own); return; }
    if (!purchases.length) { setNotice('Bu sayfada kıyafet bulamadım. Siparişlerim sayfasını veya bir ürünün kendi sayfasını aç, görseller yüklenince yeniden dene.'); return; }
    setChosen(new Set(purchases.filter(entry => entry.category && !entry.returned && !entry.owned).map(entry => entry.key))); setFound(purchases);
  }
  async function addProduct() {
    if (!product || step) return;
    setNotice(''); setStep('Stüdyo fotoğrafı aranıyor…');
    try {
      const item = await bringIn(product, await findPicture(product, () => alive.current));
      if (!alive.current) return;
      if (item) { onAdd(item); setAdded(value => value + 1); setProduct(undefined); setGood(`${item.name} gardırobuna eklendi. Başka ürün de açabilirsin.`); }
      else setNotice('Bunun bir kıyafet olduğunu anlayamadım.');
    } catch { if (alive.current) setNotice('Mağaza görsellerin indirilmesine izin vermedi. Görseli kopyalayıp “Kıyafetlerimi ekle” bölümüne yapıştırabilirsin.'); }
    if (alive.current) setStep('');
  }
  async function add() {
    const wanted = found?.filter(entry => chosen.has(entry.key)) ?? [];
    if (!wanted.length || step) return;
    let done = 0; const missed: string[] = [];
    for (const [index, purchase] of wanted.entries()) {
      setStep(`Ekleniyor · ${index + 1}/${wanted.length}`);
      try { const item = await bringIn({ ...purchase, name: purchase.name || undefined }, await findPicture({ images: [purchase.image], category: purchase.category }, () => alive.current)); if (!alive.current) return; if (item) { onAdd(item); done++; } else missed.push(purchase.key); }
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
      <ShopFrame loading={loading} guide={step || reading || notice || good || product ? undefined : 'Bir ürünü veya siparişlerim sayfanı aç. Kıyafeti dolabına şuradan ekleyebilirsin.'}
        page={<ShopView ref={view} url={shop.url} onLoading={setLoading} onPlace={url => { if (url !== place.current) setProduct(undefined); place.current = url; }} onFail={() => { setLoading(false); setNotice('Sayfa açılamadı. İnternetini kontrol edip geri dön ve yeniden dene.'); }} />}
        panel={step && !found ? <View style={s.busy}><ActivityIndicator color={C.coral} /><Text style={p.muted}>{step}</Text></View> : <>
          {product ? <ProductRow product={product} picture={product.images[0]} /> : <Text style={notice ? s.notice : good ? p.text : p.muted}>{notice || good || 'Bir ürünün sayfasını veya giriş yapıp siparişlerini aç, sonra düğmeye dokun.'}</Text>}
          {!!product && !!notice && <Text style={s.notice}>{notice}</Text>}
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><RoundButton icon="arrow-back" label="Önceki sayfa" onPress={() => view.current?.back()} />{product ? <Big flex={1} label="Gardırobuma ekle" icon="add" onPress={() => { void addProduct(); }} /> : <Big flex={1} label={reading ? 'Okunuyor…' : loading ? 'Sayfa açılıyor…' : 'Bu sayfadaki kıyafetleri bul'} icon="shirt-outline" disabled={reading} onPress={() => { void read(); }} />}</View>
        </>} />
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
