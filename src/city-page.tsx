import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Text, View } from 'react-native';
import { TextInput } from './controls';
import { allowLocation, lastHere, loadPlaces, locate, PlaceError } from './location';
import { Big, FullPage, Line, s } from './page-ui';
import { CITIES } from './cities';
import { C, T } from './theme';
import { anyPlaceWorks } from './weather-client';

const plain = (text: string) => text.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
type Props = { city?: string; here: boolean; onChoose: (city: string, here: boolean) => void; onClose: () => void };

/** Where the weather comes from: the place the phone is at, or one of the 81 provinces. */
export function CityPage({ city, here, onChoose, onClose }: Props) {
  const [query, setQuery] = useState(''), [busy, setBusy] = useState(false), [problem, setProblem] = useState<'denied' | 'unknown' | 'service'>();
  const needle = plain(query.trim()), found = CITIES.filter(entry => plain(entry.name).startsWith(needle) || (needle.length > 2 && plain(entry.name).includes(needle)));
  // Asked before anyone taps, so that the answer is there.
  useEffect(() => { void anyPlaceWorks(); }, []);
  async function takeHere() {
    if (busy) return;
    await loadPlaces();
    const last = lastHere();
    // Where the phone was last is enough to go on with; where it is now follows on its own.
    if (last && await allowLocation()) { onChoose(last.name, true); return; }
    setBusy(true); setProblem(undefined);
    if (!await anyPlaceWorks()) { setProblem('service'); setBusy(false); return; }
    try { onChoose((await locate(true)).name, true); }
    catch (error) { setProblem(error instanceof PlaceError ? error.reason : 'unknown'); }
    finally { setBusy(false); }
  }
  return <FullPage title="Hava nereden?" onClose={onClose}>
    <Text style={s.muted}>Kombinin ve araç takımın bu yerin havasına göre hazırlanır.</Text>
    <View style={[s.panel, { marginTop: 14, paddingVertical: 4 }]}><Line icon="navigate-outline" title="Bulunduğum yer" detail={busy ? 'Yerin bulunuyor…' : here && city ? `Seçili · ${city}` : 'Gittiğin yerin havası kendiliğinden gelir'} onPress={() => { void takeHere(); }} last>{busy ? <ActivityIndicator color={C.coral} /> : undefined}</Line></View>
    {problem ? <View accessibilityLiveRegion="polite" style={{ marginTop: 12, gap: 10 }}><Text style={s.text}>{problem === 'denied' ? 'Konum izni kapalı. Telefonunun ayarlarından açabilir ya da aşağıdan şehrini seçebilirsin.' : problem === 'service' ? 'Bulunduğun yerin havası şu an alınamıyor. Şimdilik aşağıdan şehrini seç.' : 'Yerin şu an bulunamadı. Biraz sonra yeniden dene ya da aşağıdan şehrini seç.'}</Text>{problem === 'denied' && <Big secondary label="Telefon ayarlarını aç" icon="settings-outline" onPress={() => { Linking.openSettings().catch(() => {}); }} />}</View>
      : <Text style={[s.muted, { marginTop: 10 }]}>Yalnızca yaklaşık konumun kullanılır, yaklaşık 5 kilometreye yuvarlanarak ve adın olmadan gönderilir.</Text>}
    <Text accessibilityRole="header" style={[T.title(23), { color: C.ink, marginTop: 28, marginBottom: 10 }]}>Ya da şehrini seç</Text>
    <TextInput value={query} onChangeText={setQuery} placeholder="Şehir ara" placeholderTextColor={C.muted} accessibilityLabel="Şehir ara" autoCorrect={false} maxLength={30} style={s.input} />
    {found.map(entry => <Line key={entry.name} title={entry.name} detail={!here && city === entry.name ? 'Seçili' : undefined} onPress={() => onChoose(entry.name, false)} />)}
    {!found.length && <Text style={[s.muted, { marginTop: 14 }]}>Bu adla bir il yok. İlçe yerine bağlı olduğu ili yazabilirsin.</Text>}
    {!needle && <Line title="Havayı kullanma" detail={city === '' ? 'Seçili' : undefined} onPress={() => onChoose('', false)} last />}
  </FullPage>;
}
