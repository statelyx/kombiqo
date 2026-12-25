import { HStack, Image, RoundedRectangle, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { accessibilityElement, accessibilityLabel, aspectRatio, containerBackground, font, foregroundStyle, frame, lineLimit, resizable } from '@expo/ui/swift-ui/modifiers';
import { Directory, File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { createWidget, WidgetEnvironment, widgetsDirectory } from 'expo-widgets';
import { dailyOutfits } from './daily';
import type { AppData, Garment } from './domain';
import { PHOTO_PREFIX, photoExists, photoUri } from './photos';

type Tile = { name: string; color: string; image?: string };
type Props = { title: string; tiles: Tile[] };

// This function runs inside the widget on its own: it cannot use anything declared outside it.
function DailyOutfitWidget(props: Props, environment: WidgetEnvironment) {
  'widget';
  const small = environment.widgetFamily === 'systemSmall';
  const tiles = props.tiles ?? [];
  const names = tiles.map(tile => tile.name).join(', ');
  const height = small ? 62 : 74;
  return (
    <VStack alignment="leading" spacing={6} modifiers={[containerBackground('#F8F6F1', 'widget'), accessibilityElement('ignore'), accessibilityLabel(tiles.length ? `Günün kombini: ${names}` : 'Kombiqo: dolabına üst, alt ve ayakkabı ekle')]}>
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle('#A84A32'), lineLimit(1)]}>GÜNÜN KOMBİNİ</Text>
      {tiles.length > 0 ? (
        <HStack spacing={6}>
          {tiles.map((tile, index) => tile.image
            ? <Image key={index} uiImage={tile.image} modifiers={[resizable(), aspectRatio({ contentMode: 'fit' }), frame({ maxWidth: 200, height })]} />
            : <RoundedRectangle key={index} cornerRadius={10} modifiers={[foregroundStyle(tile.color), frame({ maxWidth: 200, height })]} />)}
        </HStack>
      ) : <Spacer />}
      <Text modifiers={[font({ size: small ? 12 : 14, weight: 'medium' }), foregroundStyle('#282F29'), lineLimit(2)]}>{tiles.length ? (small ? props.title : names) : 'Dolabına bir üst, bir alt ve ayakkabı ekle.'}</Text>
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

let queue = Promise.resolve();
export function syncWidget(data: AppData): Promise<void> {
  // One update at a time, so an older wardrobe can never overwrite a newer one.
  queue = queue.catch(() => {}).then(async () => {
    const folder = new Directory(widgetsDirectory, 'kombiqo');
    folder.create({ idempotent: true, intermediates: true });
    const days = dailyOutfits(data, new Date());
    const images = new Map<string, string | undefined>();
    for (const item of days.flatMap(day => day.items)) if (!images.has(item.id)) images.set(item.id, await thumbnail(item, folder).catch(() => undefined));
    widget.updateTimeline(days.length
      ? days.map(({ date, outfit, items }) => ({ date, props: { title: outfit.title, tiles: items.slice(0, 4).map(item => ({ name: item.name, color: item.color, image: images.get(item.id) })) } }))
      : [{ date: new Date(), props: { title: '', tiles: [] } }]);
    const used = new Set(images.values());
    for (const entry of folder.list()) if (entry instanceof File && !used.has(entry.uri)) entry.delete();
  });
  return queue;
}
