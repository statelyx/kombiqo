import React, { useEffect, useState } from 'react';
import { AppState, Linking, Text, View } from 'react-native';
import { Action, f } from './feature-ui';
import { remindersAllowed, remindersAvailable } from './reminders';
import { C } from './theme';

/** Says that a reminder the person counts on cannot arrive, and leads to the phone's settings. Shows nothing while notifications are allowed. */
export function RemindersOff({ text, onNotice }: { text: string; onNotice: (text: string) => void }) {
  const [allowed, setAllowed] = useState(true);
  useEffect(() => {
    if (!remindersAvailable) return;
    const check = () => { remindersAllowed().then(setAllowed).catch(() => {}); };
    // The phone's own question may be answered over the open page, which also brings the app back to the front.
    check();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') check(); });
    return () => listener.remove();
  }, []);
  if (allowed) return null;
  return <View style={[f.panel, { backgroundColor: C.warningBg }]}><Text style={[f.text, { color: C.warningText, fontWeight: '600' }]}>{text}</Text><Action label="Telefonun ayarlarını aç" onPress={() => { Linking.openSettings().catch(() => onNotice('Ayarlar açılamadı. Telefonunun Ayarlar bölümünden Kombiqo’ya izin ver.')); }} /></View>;
}
