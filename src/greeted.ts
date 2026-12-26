import AsyncStorage from '@react-native-async-storage/async-storage';
// The last day the person was greeted. It says nothing about them, so it stays out of backups.
const KEY = 'kombiqo-greeted';
export const greetedOn = () => AsyncStorage.getItem(KEY).catch(() => null);
export const setGreeted = (date: string) => AsyncStorage.setItem(KEY, date).catch(() => {});
// Whether the welcome pages were shown on this phone. A backup that is opened on a new phone does not carry it either.
const WELCOME = 'kombiqo-welcome';
export const welcomed = () => AsyncStorage.getItem(WELCOME).then(value => value !== null, () => false);
export const setWelcomed = () => AsyncStorage.setItem(WELCOME, '1').catch(() => {});
// Whether it was shown where a product is added from a shop's page.
const SHOP = 'kombiqo-shop-guide';
export const shopGuided = () => AsyncStorage.getItem(SHOP).then(value => value !== null, () => true);
export const setShopGuided = () => AsyncStorage.setItem(SHOP, '1').catch(() => {});
