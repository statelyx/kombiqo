import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, View } from 'react-native';
/** Right keeps the outfit, left passes. `actions` gets the same two answers for its buttons. */
export function SwipeCard({ children, actions, onRate }: { children: React.ReactNode; actions: (rate: (liked: boolean) => void) => React.ReactNode; onRate: (liked: boolean) => void }) {
  const x = useRef(new Animated.Value(0)).current;
  const locked = useRef(false);
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => listener.remove();
  }, []);
  function rate(liked: boolean) {
    if (locked.current) return;
    locked.current = true;
    if (reduced) { onRate(liked); return; }
    Animated.timing(x, { toValue: liked ? 450 : -450, duration: 180, useNativeDriver: true }).start(({ finished }) => { if (finished) onRate(liked); });
  }
  const responder = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => !locked.current && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_, g) => x.setValue(g.dx),
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 80) rate(g.dx > 0); else Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(); },
    onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start(),
  });
  return <View><Animated.View {...responder.panHandlers} style={{ transform: [{ translateX: x }, { rotate: reduced ? '0deg' : x.interpolate({ inputRange: [-300, 0, 300], outputRange: ['-6deg', '0deg', '6deg'], extrapolate: 'clamp' }) }] }}>{children}</Animated.View>{actions(rate)}</View>;
}
