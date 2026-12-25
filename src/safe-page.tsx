import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from './theme';

// The root of every full-screen Modal. SafeAreaView measures itself while the modal is still sliding in and
// can end up with no top inset on iPhone, which puts titles under the clock. The app's own insets are
// already known and a full-screen modal covers the same window, so they are applied directly.
export function SafePage({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { top, right, bottom, left } = useSafeAreaInsets();
  return <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: top, paddingRight: right, paddingBottom: bottom, paddingLeft: left }}><View style={[{ flex: 1 }, style]}>{children}</View></View>;
}
