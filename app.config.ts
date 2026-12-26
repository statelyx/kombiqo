import type { ExpoConfig, ConfigContext } from 'expo/config';
import { withEntitlementsPlist } from 'expo/config-plugins';
import { version } from './package.json';
// Reminders are local only. Without this, expo-notifications requests the push capability,
// which the signing profile does not have.
const withoutPush = (config: ExpoConfig): ExpoConfig => withEntitlementsPlist(config, next => { delete next.modResults['aps-environment']; return next; });

// expo-location carries motion code that we never call. Apple still refuses an upload without this text (ITMS-90683), and only tells by e-mail.
const MOTION = 'Kombiqo hareketini izlemez. Bu izin yalnızca kullanılan konum bileşeni içerdiği için tanımlıdır.';

export default ({ config }: ConfigContext): ExpoConfig => withoutPush({
  ...config,
  name: 'Kombiqo', slug: 'kombiqo', version, scheme: 'kombiqo',
  orientation: 'portrait', userInterfaceStyle: 'automatic', icon: './assets/icon.png',
  ios: { supportsTablet: false, bundleIdentifier: 'com.kombiqo.app', buildNumber: process.env.BUILD_NUMBER || '1', infoPlist: { ITSAppUsesNonExemptEncryption: false, CADisableMinimumFrameDurationOnPhone: true, CFBundleDevelopmentRegion: 'tr', CFBundleLocalizations: ['tr'], NSLocationDefaultAccuracyReduced: true } },
  android: { package: 'com.kombiqo.app', versionCode: Number(process.env.BUILD_NUMBER || 1), adaptiveIcon: { foregroundImage: './assets/android-icon-foreground.png', monochromeImage: './assets/android-icon-monochrome.png', backgroundColor: '#C35F45' } },
  plugins: [['expo-widgets', { bundleIdentifier: 'com.kombiqo.app.widget', groupIdentifier: 'group.com.kombiqo.app', widgets: [{ name: 'GununKombini', displayName: 'Günün kombini', description: 'Havaya göre renkler, ayakkabı ve mont.', ios: { supportedFamilies: ['systemSmall', 'systemMedium', 'accessoryRectangular', 'accessoryCircular', 'accessoryInline'] } }] }], 'expo-font', 'expo-sharing', 'expo-background-task', ['expo-notifications', { sounds: ['./assets/sounds/kombiqo_ding.wav'] }], ['expo-calendar', { calendarPermission: 'Seçtiğin etkinliği gün planına aktarmak için takvim erişimi gerekir.', remindersPermission: false }], ['expo-location', { locationWhenInUsePermission: 'Bulunduğun yerin havasını göstermek ve kombinini ona göre hazırlamak için yaklaşık konumun kullanılır.', locationAlwaysAndWhenInUsePermission: false, locationAlwaysPermission: false, motionUsagePermission: MOTION }], ['expo-file-system', { supportsOpeningDocumentsInPlace: true, enableFileSharing: true }], ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 160, backgroundColor: '#F8F6F1' }], ['expo-image-picker', { photosPermission: 'Kıyafet fotoğraflarını gardırobuna eklemek ve istersen yakışan renkleri kendi fotoğrafında denemek için fotoğraf erişimi gerekir.', cameraPermission: 'Kıyafetlerini fotoğraflayıp gardırobuna eklemek ve istersen yakışan renkleri kendi yüzünde denemek için kamera erişimi gerekir.', microphonePermission: false }]],
  web: { favicon: './assets/favicon.png', name: 'Kombiqo', shortName: 'Kombiqo' },
});
