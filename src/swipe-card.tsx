import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Dimensions, PanResponder, View } from 'react-native';

type Entry = { key: string; view: React.ReactNode };
/** Right keeps the card, left passes. The next card already lies underneath, so there is never a gap. `actions` gets the same two answers for its buttons. */
export function SwipeDeck({ top, under, actions, onRate }: { top: Entry; under?: Entry; actions: (rate: (liked: boolean) => void) => React.ReactNode; onRate: (liked: boolean) => void }) {
  const x = useRef(new Animated.Value(0)).current, leaving = useRef(false), [reduced, setReduced] = useState(true);
  const rated = useRef(onRate); rated.current = onRate;
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => listener.remove();
  }, []);
  // A new card on top starts in the middle.
  const shown = useRef(top.key);
  if (shown.current !== top.key) { shown.current = top.key; leaving.current = false; x.setValue(0); }
  function rate(liked: boolean, speed = 0) {
    if (leaving.current) return;
    if (reduced) { rated.current(liked); return; }
    leaving.current = true;
    Animated.timing(x, { toValue: (liked ? 1 : -1) * (Dimensions.get('window').width + 60), duration: Math.max(130, 230 - Math.abs(speed) * 60), useNativeDriver: false }).start(() => rated.current(liked));
  }
  const back = () => Animated.spring(x, { toValue: 0, friction: 7, useNativeDriver: false }).start();
  const responder = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => !leaving.current && Math.abs(g.dx) > 9 && Math.abs(g.dx) > Math.abs(g.dy) * 1.3,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { if (!leaving.current) x.setValue(g.dx); },
    onPanResponderRelease: (_, g) => { if (Math.abs(g.dx) > 80 || Math.abs(g.vx) > .8) rate(g.dx > 0, g.vx); else back(); },
    onPanResponderTerminate: back,
  });
  const rotate = reduced ? '0deg' : x.interpolate({ inputRange: [-300, 0, 300], outputRange: ['-6deg', '0deg', '6deg'], extrapolate: 'clamp' });
  const scale = x.interpolate({ inputRange: [-200, 0, 200], outputRange: [1, .955, 1], extrapolate: 'clamp' }), opacity = x.interpolate({ inputRange: [-60, 0, 60], outputRange: [1, 0, 1], extrapolate: 'clamp' });
  // Both cards share one list, so the one underneath keeps its loaded pictures when it moves to the top.
  const cards = [...(under && under.key !== top.key ? [under] : []), top];
  return <View><View>{cards.map(card => { const front = card.key === top.key; return <Animated.View key={card.key} {...(front ? responder.panHandlers : {})} pointerEvents={front ? 'auto' : 'none'} accessibilityElementsHidden={!front} importantForAccessibility={front ? 'auto' : 'no-hide-descendants'} aria-hidden={!front} style={front ? { transform: [{ translateX: x }, { rotate }] } : { position: 'absolute', top: 0, left: 0, right: 0, opacity, transform: [{ scale }] }}>{card.view}</Animated.View>; })}</View>{actions(rate)}</View>;
}
