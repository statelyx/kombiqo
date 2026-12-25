import { HStack, Image, RoundedRectangle, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { accessibilityElement, accessibilityLabel, aspectRatio, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor, resizable } from '@expo/ui/swift-ui/modifiers';
import { Directory, File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { createWidget, WidgetEnvironment, widgetsDirectory } from 'expo-widgets';
import { dailyOutfits } from './daily';
import type { Forecast } from './day-planner';
import type { AppData, Garment } from './domain';
import { PHOTO_PREFIX, photoExists, photoUri } from './photos';

type Tile = { name: string; color: string; image?: string };
type Props = { tiles: Tile[]; temperature?: string; rain?: boolean };

// This function runs inside the widget on its own: it cannot use anything declared outside it.
// Lock screen layouts set no colors, because the system picks them there.
function DailyOutfitWidget(props: Props, environment: WidgetEnvironment) {
  'widget';
  const family = environment.widgetFamily;
  const tiles = props.tiles ?? [];
  const names = tiles.map(tile => tile.name).join(', ');
  const weather = props.temperature ? `${props.temperature}${props.rain ? ' yağışlı' : ''}` : '';
  const symbol = props.temperature ? (props.rain ? 'umbrella.fill' : 'thermometer.medium') : 'tshirt.fill';
  const empty = 'Dolabına bir üst, bir alt ve ayakkabı ekle.';
  const spoken = accessibilityLabel(tiles.length ? `Günün kombini: ${names}${weather ? `. Hava ${weather}` : ''}` : `Kombiqo. ${empty}`);

  if (family === 'accessoryInline') return <Text modifiers={[containerBackground('transparent', 'widget')]}>{tiles.length ? [props.temperature, tiles[0].name, tiles[1]?.name].filter(Boolean).join(' · ') : 'Kombiqo'}</Text>;
  if (family === 'accessoryCircular') return (
    <VStack spacing={2} modifiers={[containerBackground('transparent', 'widget'), accessibilityElement('ignore'), spoken]}>
      <Image systemName={symbol} size={18} />
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.6)]}>{props.temperature ?? 'Kombin'}</Text>
    </VStack>
  );
  if (family === 'accessoryRectangular') return (
    <VStack alignment="leading" spacing={1} modifiers={[containerBackground('transparent', 'widget'), frame({ maxWidth: 400, alignment: 'leading' }), accessibilityElement('ignore'), spoken]}>
      <HStack spacing={4}><Image systemName={symbol} size={12} /><Text modifiers={[font({ size: 13, weight: 'semibold' }), lineLimit(1)]}>{weather || 'Günün kombini'}</Text></HStack>
      <Text modifiers={[font({ size: 13 }), lineLimit(2)]}>{tiles.length ? names : empty}</Text>
    </VStack>
  );

  const small = family === 'systemSmall';
  const height = small ? 62 : 74;
  return (
    <VStack alignment="leading" spacing={6} modifiers={[containerBackground('#F8F6F1', 'widget'), accessibilityElement('ignore'), spoken]}>
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle('#A84A32'), lineLimit(1), minimumScaleFactor(0.7)]}>{weather && small ? weather : weather ? `GÜNÜN KOMBİNİ · ${weather}` : 'GÜNÜN KOMBİNİ'}</Text>
      {tiles.length > 0 ? (
        <HStack spacing={6}>
          {tiles.map((tile, index) => tile.image
            ? <Image key={index} uiImage={tile.image} modifiers={[resizable(), aspectRatio({ contentMode: 'fit' }), frame({ maxWidth: 200, height })]} />
            : <RoundedRectangle key={index} cornerRadius={10} modifiers={[foregroundStyle(tile.color), frame({ maxWidth: 200, height })]} />)}
        </HStack>
      ) : <Spacer />}
      <Text modifiers={[font({ size: small ? 12 : 14, weight: 'medium' }), foregroundStyle('#282F29'), lineLimit(2)]}>{tiles.length ? names : empty}</Text>
    </VStack>
  );
}

const widget = createWidget<Props>('GununKombini', DailyOutfitWidget);

// Widgets cannot read the app's own files, so small copies go into the shared folder.
async function thumbnail(item: Garment, folder: Directory): Promise<string | undefined> {
  const second = item.preferredAngle === 'second' && item.secondImage;
  const image = second ? item.secondImage : item.image;
  if (!image?.startsWith(PHOTO_PREFIX) || !photoExists(image)) return undefined;
  const file = new File(folder, `${image.slice(PHOTO_PREFIX.length).replace(/\.\w+$/, '')}.png`);
  if (!file.exists) {
    const context = ImageManipulator.manipulate(photoUri(image));
    context.resize({ height: 240 });
    const rendered = await context.renderAsync();
    const saved = new File((await rendered.saveAsync({ format: SaveFormat.PNG })).uri);
    await saved.copy(file);
    saved.delete();
  }
  return file.uri;
}

export const widgetsAvailable = true;
let queue = Promise.resolve();
export function syncWidget(data: AppData, forecast?: Forecast): Promise<void> {
  // One update at a time, so an older wardrobe can never overwrite a newer one.
  queue = queue.catch(() => {}).then(async () => {
    const folder = new Directory(widgetsDirectory, 'kombiqo');
    folder.create({ idempotent: true, intermediates: true });
    const days = dailyOutfits(data, new Date(), forecast);
    const images = new Map<string, string | undefined>();
    for (const item of days.flatMap(day => day.items)) if (!images.has(item.id)) images.set(item.id, await thumbnail(item, folder).catch(() => undefined));
    widget.updateTimeline(days.length
      ? days.map(({ date, items, weather }) => ({ date, props: { temperature: weather?.temperature, rain: weather?.rain, tiles: items.slice(0, 4).map(item => ({ name: item.name, color: item.color, image: images.get(item.id) })) } }))
      : [{ date: new Date(), props: { tiles: [] } }]);
    const used = new Set(images.values());
    for (const entry of folder.list()) if (entry instanceof File && !used.has(entry.uri)) entry.delete();
  });
  return queue;
}
