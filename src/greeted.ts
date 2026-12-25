import AsyncStorage from '@react-native-async-storage/async-storage';
// The last day the person was greeted. It says nothing about them, so it stays out of backups.
const KEY = 'kombiqo-greeted';
export const greetedOn = () => AsyncStorage.getItem(KEY).catch(() => null);
export const setGreeted = (date: string) => AsyncStorage.setItem(KEY, date).catch(() => {});
