import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { AppData, Garment, Outfit } from './domain';
import { DailyOutfit, DayWeather } from './daily';
import { DayPlan, heldUp, settledOutfit, turkeyDate, upcoming } from './day-planner';
import { HourlyWeather } from './hourly-weather';
import { Hour, outlook } from './hours';
import type { Look } from './look';
import { Big, Line, PageHead, Section, s } from './page-ui';
import { basketOf, washable, washNote } from './laundry';
import { OutfitRack } from './outfit-rack';
import { dayLog, editDay, guided, nextMeal, targets, toggleMeal, total, WATER_GLASSES, Wellness, weekday, workoutOn } from './wellness';
import { detailText, dosesOn } from './health';
import { MORNING_TIME } from './morning';
import { C, T } from './theme';
import { isEvening, nextMorning } from './tomorrow';
import type { WeatherProblem } from './use-weather';

type Props = {
  data: AppData; daily?: DailyOutfit; weather?: DayWeather; /** When the forecast was fetched. */ updated?: string; problem?: WeatherProblem; hours: Hour[]; look: Look; start?: React.ReactNode;
  onWellness: (change: (previous: Wellness) => Wellness) => void; onHealth: () => void; onDose: (key: string) => void; onWorn: (outfit: Outfit) => void; onUndress: (outfit: Outfit) => void; onBasket: () => void; onWashed: (outfit: Outfit) => void;
  onChange: (outfit?: Outfit) => void; onTomorrow: () => void; onReport: () => void; onGarment: (item: Garment) => void; onOpen: (outfit: Outfit) => void; onPlan: (plan?: DayPlan) => void;
  onMenu: () => void; onBalance: () => void; onSport: () => void; onCity: () => void; onRetry: () => void; onAdd: () => void; /** Answers whether to call every morning. */ onMorning?: (wanted: boolean) => void;
};
const NO_WEATHER: Record<WeatherProblem, [string, string, string]> = {
  net: ['Hava şu an alınamadı', 'Bağlantı gelince yenilenir.', 'Yeniden dene'],
  denied: ['Konum izni kapalı', 'İzin ver ya da şehrini seç.', 'Düzelt'],
  unknown: ['Yerin bulunamadı', 'Hava için şehrini seçebilirsin.', 'Şehir seç'],
};
const lower = (text: string) => text.toLocaleLowerCase('tr');
// The weather asks for shoes and a coat; say it in one sentence.
function advice(look: Look): string {
  const shoes = look.find(row => row.slot === 'Ayakkabı')?.text, coat = look.find(row => row.slot === 'Mont')?.text;
  if (!shoes || !coat) return '';
  return coat === 'Mont gerekmez' ? `${shoes} yeterli, mont gerekmez.` : `Dışarıda ${lower(coat)} ve ${lower(shoes)} iyi gider.`;
}

/** The day in one place: weather, outfit, the next meal, water, and what is planned. Everything else is one tap away. */
export function TodayPage({ data, daily, weather, updated, problem, hours, look, start, ...on }: Props) {
  const now = new Date(), date = turkeyDate(now), hour = new Date(now.getTime() + 10800000).getUTCHours(), w = data.wellness, full = !!w && guided(w);
  const worn = data.worn?.date === date, outfit = daily?.outfit, meal = full ? nextMeal(w, date, hour) : undefined;
  const plans = upcoming(data, now).filter(plan => plan.date === date && plan.id !== `gun-${date}`), workout = full ? workoutOn(w, date) : undefined;
  const left = full ? Math.round(targets(w).kcal - total(dayLog(w, date).entries).kcal) : 0, water = w ? dayLog(w, date).water : 0;
  const doses = data.health ? dosesOn(data.health, date) : [], dose = doses.find(entry => !entry.taken);
  const washing = basketOf(data.items).length, own = worn ? daily?.items ?? [] : [], tossed = own.some(item => item.laundry), dirty = !tossed && own.some(washable), held = heldUp(data, now);
  // In the evening, and around the end of the week, these come forward; at other times they wait at the end of the page.
  const evening = isEvening(now), weekend = [6, 0].includes(weekday(date)), ready = !!settledOutfit(data, nextMorning(now), now);
  const tomorrow = <Line icon="moon-outline" title={ready ? 'Yarın hazır' : 'Yarına hazırım'} detail={ready ? 'Havası, kombini ve öğünleri seni bekliyor' : 'Havası, kombini ve öğünleri tek ekranda'} onPress={on.onTomorrow} last={evening !== weekend} />, report = <Line icon="ribbon-outline" title="Haftalık karnem" detail="Giydiklerin ve düzenin tek kartta" onPress={on.onReport} last />;
  return <>
    <PageHead kicker={now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'Europe/Istanbul' })} title={worn ? 'Bugün tamam.' : outfit ? 'Bugün hazır.' : 'Güne başlayalım.'}>
      <Pressable accessibilityRole="button" accessibilityLabel={weather ? `${weather.label}. Şehrini değiştir` : 'Hava için şehrini seç'} onPress={on.onCity} style={{ alignItems: 'flex-end', minHeight: 44, justifyContent: 'center' }}>
        {weather ? <><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Ionicons name={weather.rain ? 'rainy-outline' : hours[0]?.night ? 'moon-outline' : 'partly-sunny-outline'} size={22} color={C.ink} /><Text style={[T.title(22), { color: C.ink }]}>{weather.temperature}</Text></View><Text style={s.muted}>{data.weatherCity}</Text></>
          : data.weatherCity === undefined ? <><Ionicons name="partly-sunny-outline" size={22} color={C.coral} /><Text style={s.link}>Şehrini seç</Text></> : data.weatherCity ? <Text style={s.muted}>{data.weatherCity}</Text> : null}
      </Pressable>
    </PageHead>
    {start ? <View style={{ marginTop: 16 }}>{start}</View> : (outfit ? <View style={{ marginTop: 16 }}>
      <OutfitRack parts={daily.items} height={300} onSelect={on.onGarment} />
      {!worn && <Text style={[s.muted, { marginTop: 10 }]}>{advice(look) || 'Bir parçaya dokun, sayfası açılsın.'}</Text>}
      {held && <Line icon="basket-outline" title={washNote(held, data.items)} detail="Bugün için seçtiğin kombinin yerine temiz bir öneri geldi" action="Yıkandı" actionLabel="Parça yıkandı, seçtiğim kombini geri getir" onAction={() => on.onWashed(held)} onPress={on.onBasket} last />}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        {worn ? <>{(dirty || tossed) && <Big flex={1} secondary label={tossed ? `Kirli sepeti · ${washing}` : 'Kirliye at'} icon="basket-outline" onPress={() => tossed ? on.onBasket() : on.onUndress(outfit)} />}<Big flex={1} secondary label="Yarına bak" icon="moon-outline" onPress={on.onTomorrow} /></>
          : <><Big flex={1.35} label="Bugün giydim" icon="checkmark" onPress={() => on.onWorn(outfit)} /><Big flex={1} secondary label="Değiştir" onPress={() => on.onChange(outfit)} /></>}
      </View>
    </View> : <View style={[s.panel, { marginTop: 16, gap: 12, padding: 20 }]}><Text style={[T.title(23), { color: C.ink }]}>Kombin için birkaç parça daha</Text><Text style={s.muted}>Günün kombini için temiz bir üst, bir alt (veya elbise) ve ayakkabı gerekiyor.</Text>{washing > 0 && <Big label={`Kirli sepetine bak · ${washing}`} icon="basket-outline" onPress={on.onBasket} />}<Big secondary={washing > 0} label="Parça ekle" icon="add" onPress={on.onAdd} /></View>)}
    {problem && !weather && <View style={[s.panel, { marginTop: 18, paddingVertical: 4 }]}><Line icon="cloud-offline-outline" title={NO_WEATHER[problem][0]} detail={NO_WEATHER[problem][1]} action={NO_WEATHER[problem][2]} onAction={problem === 'net' ? on.onRetry : on.onCity} last /></View>}
    {!start && !!outfit && on.onMorning && <View style={[s.panel, { marginTop: 16, gap: 10 }]}><Text style={[T.title(21), { color: C.ink }]}>Sabahları haber verelim mi?</Text><Text style={s.muted}>Her sabah {MORNING_TIME}’da günün kombinine çağıralım. Saatini Profil’den değiştirebilirsin.</Text><View style={{ flexDirection: 'row', gap: 10 }}><Big flex={1} label="Haber ver" icon="notifications-outline" onPress={() => on.onMorning!(true)} /><Big flex={1} secondary label="İstemiyorum" onPress={() => on.onMorning!(false)} /></View></View>}
    {!start && (evening || weekend) && <View style={[s.panel, { marginTop: 18, paddingVertical: 2 }]}>{evening && tomorrow}{weekend && report}</View>}
    {hours.length > 1 && <Section title="Saat saat hava" note={outlook(hours)}><View style={[s.panel, { padding: 6 }]}><HourlyWeather hours={hours} /></View></Section>}
    <Section title="Günün akışı">
      {!w ? <Line icon="restaurant-outline" title="Beslenme planını oluştur" detail="Kalorini, menünü ve suyunu burada gör. İsteğe bağlı." onPress={on.onBalance} />
        : <>{full && (meal ? <Line icon="restaurant-outline" title={`${meal.meal.slot}: ${meal.meal.name}`} detail={`Menünden · ${left >= 0 ? `bugün ${left.toLocaleString('tr-TR')} kcal kaldı` : `hedefin ${(-left).toLocaleString('tr-TR')} kcal üzerinde`}`} action="Yedim" actionLabel={`${meal.meal.name}, yedim`} onAction={() => on.onWellness(v => toggleMeal(v, date, meal))} onPress={on.onMenu} />
          : <Line icon="restaurant-outline" title="Menündeki öğünler tamam" detail={left >= 0 ? `Bugün ${left.toLocaleString('tr-TR')} kcal kaldı` : `Hedefin ${(-left).toLocaleString('tr-TR')} kcal üzerinde`} onPress={on.onBalance} />)}
          <Line icon="water-outline" title="Su" detail={water >= WATER_GLASSES ? `${water} bardak, tamam` : `${WATER_GLASSES} bardaktan ${water} tanesi tamam`} action={water < WATER_GLASSES ? '+ 1' : undefined} actionLabel="Bir bardak su ekle" onAction={() => on.onWellness(v => editDay(v, date, day => ({ ...day, water: Math.min(WATER_GLASSES, day.water + 1) })))} onPress={on.onBalance} />
          {workout && !workout.rest && <Line icon="walk-outline" title={workout.title} detail={workout.detail} action="Kombini" actionLabel="Spor kombinimi göster" onAction={on.onSport} onPress={on.onBalance} />}</>}
      {doses.length > 0 && (dose ? <Line icon="medkit-outline" title={`${dose.time} ${dose.item.name}`} detail={[detailText(dose.item), doses.length > 1 ? `bugün ${doses.length} dozdan ${doses.filter(entry => entry.taken).length} tanesi tamam` : ''].filter(Boolean).join(' · ')} action="Aldım" actionLabel={`${dose.item.name}, aldım`} onAction={() => on.onDose(dose.key)} onPress={on.onHealth} />
        : <Line icon="medkit-outline" title="İlaç ve vitaminlerin tamam" detail="Bugünkü dozların hepsini işaretledin" onPress={on.onHealth} />)}
      {plans.map(plan => <Line key={plan.id} icon="calendar-outline" title={`${plan.time} ${plan.title}`} detail={plan.outfit ? 'Kombinin hazır' : 'Kombini henüz seçilmedi'} onPress={() => on.onPlan(plan)} />)}
      <Line icon="add-outline" title="Güne plan ekle" detail="Yemek, iş, davet: kombini ona göre gelsin" onPress={() => on.onPlan()} last />
    </Section>
    {!start && !(evening && weekend) && <Section title="Yarın ve haftan">{!evening && tomorrow}{!weekend && report}</Section>}
    {weather && <Text accessibilityRole="link" onPress={() => { Linking.openURL('https://api.met.no/doc/License').catch(() => {}); }} style={[s.muted, { fontSize: 12, marginTop: 18 }]}>Hava: MET Norway, CC BY 4.0. {updated && now.getTime() - Date.parse(updated) > 5400000 ? `Bağlantı kurulamadı, son alınan tahmin: ${new Date(updated).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' })}.` : 'Tahmin gün içinde değişebilir.'}</Text>}
  </>;
}
