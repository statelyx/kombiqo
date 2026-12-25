import { AccessoryWidgetBackground, HStack, Image, Rectangle, RoundedRectangle, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import { accessibilityElement, accessibilityLabel, containerBackground, clipShape, font, foregroundStyle, frame, kerning, lineLimit, minimumScaleFactor } from '@expo/ui/swift-ui/modifiers';
import { Directory } from 'expo-file-system';
import { createWidget, WidgetEnvironment, widgetsDirectory } from 'expo-widgets';
import { dailyLooks } from './daily';
import type { Forecast } from './day-planner';
import type { AppData } from './domain';
import type { Look } from './look';

type Props = { look: Look; city?: string; temperature?: string; low?: number; rain?: boolean };

// This function runs inside the widget on its own: it cannot use anything declared outside it.
// Lock screen layouts set no colors, because the system picks them there.
function DailyOutfitWidget(props: Props, environment: WidgetEnvironment) {
  'widget';
  const family = environment.widgetFamily;
  const look = props.look ?? [];
  const known = props.temperature !== undefined;
  const degrees = `${props.low ?? ''}°`;
  const symbol = !known ? 'tshirt.fill' : props.rain ? ((props.low ?? 0) <= 0 ? 'snowflake' : 'cloud.rain.fill') : 'thermometer.medium';
  const help = props.city ? 'Hava için uygulamayı aç.' : 'Uygulamada şehrini seç.';
  const spoken = accessibilityLabel(look.length ? `Bugün: ${look.map(row => row.text).join(', ')}. ${known ? `Hava ${props.temperature}${props.rain ? ', yağışlı' : ''}.` : help}` : `Kombiqo. ${help}`);
  const whole = [accessibilityElement('ignore'), spoken];

  if (family === 'accessoryInline') return <Text modifiers={[containerBackground('transparent', 'widget')]}>{look.length ? [known && degrees, ...look.slice(0, 2).map(row => row.text)].filter(Boolean).join(' · ') : 'Kombiqo'}</Text>;
  if (family === 'accessoryCircular') return (
    <ZStack modifiers={[containerBackground('transparent', 'widget'), ...whole]}>
      <AccessoryWidgetBackground />
      <VStack spacing={1}>
        <Image systemName={symbol} size={17} />
        <Text modifiers={[font({ size: 17, weight: 'bold', design: 'rounded' }), lineLimit(1), minimumScaleFactor(0.6)]}>{known ? degrees : 'Şehir'}</Text>
      </VStack>
    </ZStack>
  );
  if (family === 'accessoryRectangular') return look.length ? (
    <HStack spacing={8} modifiers={[containerBackground('transparent', 'widget'), frame({ maxWidth: 400, alignment: 'leading' }), ...whole]}>
      <VStack spacing={3} modifiers={[frame({ width: 36 })]}>
        <Image systemName={symbol} size={18} />
        {known && <Text modifiers={[font({ size: 19, weight: 'bold', design: 'rounded' }), lineLimit(1), minimumScaleFactor(0.6)]}>{degrees}</Text>}
      </VStack>
      <RoundedRectangle cornerRadius={1} modifiers={[foregroundStyle({ type: 'hierarchical', style: 'tertiary' }), frame({ width: 1.5, height: 54 })]} />
      <VStack alignment="leading" spacing={1}>
        {look.map((row, index) => <Text key={row.slot} modifiers={[font({ size: 12.5, weight: index < 2 ? 'semibold' : 'regular' }), lineLimit(1), minimumScaleFactor(0.7)]}>{row.text}</Text>)}
      </VStack>
    </HStack>
  ) : (
    <VStack alignment="leading" spacing={2} modifiers={[containerBackground('transparent', 'widget'), frame({ maxWidth: 400, alignment: 'leading' }), ...whole]}>
      <Text modifiers={[font({ size: 14, weight: 'semibold' })]}>Bugün ne giysem?</Text>
      <Text modifiers={[font({ size: 13 }), lineLimit(2)]}>{help}</Text>
    </VStack>
  );

  const dark = environment.colorScheme === 'dark';
  const ink = dark ? '#F6F2E9' : '#282F29', muted = dark ? '#B4B7AC' : '#62665D', coral = dark ? '#E8957C' : '#A84A32';
  const paper = containerBackground({ type: 'linearGradient', colors: dark ? ['#2D352E', '#171B18'] : ['#FCFAF5', '#EDE4D6'], startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } }, 'widget');
  const small = family === 'systemSmall';
  const tones = look.filter(row => row.color);
  if (!look.length) return (
    <VStack alignment="leading" spacing={6} modifiers={[paper, ...whole]}>
      <Image systemName="tshirt.fill" size={22} color={coral} />
      <Text modifiers={[font({ size: small ? 18 : 22, weight: 'semibold', design: 'serif' }), foregroundStyle(ink)]}>Bugün ne giysem?</Text>
      <Text modifiers={[font({ size: 12 }), foregroundStyle(muted)]}>{help}</Text>
    </VStack>
  );
  // The outfit as one color card: each tone takes an equal share, top piece first.
  const card = (width: number, height: number) => (
    <VStack spacing={0} modifiers={[frame({ width, height }), clipShape('roundedRectangle', small ? 8 : 14)]}>
      {tones.map(row => <Rectangle key={row.slot} modifiers={[foregroundStyle(row.color!), frame({ width, height: height / tones.length })]} />)}
    </VStack>
  );
  const weather = (
    <HStack spacing={5}>
      <Image systemName={symbol} size={small ? 14 : 15} color={coral} />
      <Text modifiers={[font({ size: small ? 20 : 22, weight: 'semibold', design: 'serif' }), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.7)]}>{props.temperature ?? 'Bugün'}</Text>
    </HStack>
  );
  if (small) return (
    <VStack alignment="leading" spacing={9} modifiers={[paper, ...whole]}>
      {weather}
      <HStack spacing={9}>
        {card(20, 84)}
        <VStack alignment="leading" spacing={5}>
          {look.map((row, index) => <Text key={row.slot} modifiers={[font({ size: 12.5, weight: index < 2 ? 'semibold' : 'regular' }), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.7)]}>{row.text}</Text>)}
        </VStack>
        <Spacer />
      </HStack>
    </VStack>
  );
  return (
    <HStack spacing={16} modifiers={[paper, ...whole]}>
      {card(62, 122)}
      <VStack alignment="leading" spacing={8}>
        <HStack spacing={8}>{weather}<Spacer /><Text modifiers={[font({ size: 12 }), foregroundStyle(muted), lineLimit(1), minimumScaleFactor(0.7)]}>{known ? props.city ?? '' : help}</Text></HStack>
        <VStack alignment="leading" spacing={5}>
          {look.map(row => (
            <HStack key={row.slot} spacing={8}>
              <Text modifiers={[font({ size: 9, weight: 'semibold' }), kerning(0.6), foregroundStyle(coral), lineLimit(1), frame({ width: 62, alignment: 'leading' })]}>{row.slot === 'Ayakkabı' ? 'AYAKKABI' : row.slot === 'Üst' ? 'ÜST' : row.slot === 'Alt' ? 'ALT' : row.slot === 'Mont' ? 'MONT' : 'ELBİSE'}</Text>
              <Text modifiers={[font({ size: 14, weight: 'medium' }), foregroundStyle(ink), lineLimit(1), minimumScaleFactor(0.7)]}>{row.text}</Text>
            </HStack>
          ))}
        </VStack>
      </VStack>
    </HStack>
  );
}

const widget = createWidget<Props>('GununKombini', DailyOutfitWidget);

export const widgetsAvailable = true;
export async function syncWidget(data: AppData, forecast?: Forecast): Promise<void> {
  widget.updateTimeline(dailyLooks(data, new Date(), forecast).map(({ date, look, weather }) => ({
    date, props: { look, city: data.weatherCity, temperature: weather?.temperature, low: weather?.low, rain: weather?.rain },
  })));
  // Versions up to 1.1.0 kept photo copies here for the widget.
  const photos = new Directory(widgetsDirectory, 'kombiqo');
  if (photos.exists) photos.delete();
}
