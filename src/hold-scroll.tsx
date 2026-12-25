import React, { useImperativeHandle, useRef, useState } from 'react';
import { ScrollView, ScrollViewProps } from 'react-native';

export type Hold = {
  scrollTo: (y: number, animated?: boolean) => void;
  /** Keeps the page still while a finger explores something inside it. */
  hold: (holding: boolean) => void;
  /** Moves the held page along with the finger, for a touch that turned out to be a scroll. `speed` lets it glide on. */
  drag: (dy: number, speed?: number) => void;
};
/** A page that something inside it can hold still. Holding re-renders only this component, not the page. */
export const HoldScroll = React.forwardRef<Hold, ScrollViewProps>(function HoldScroll({ children, ...props }, ref) {
  const [held, setHeld] = useState(false), view = useRef<ScrollView>(null), at = useRef(0), from = useRef(0), room = useRef({ page: 0, view: 0 });
  useImperativeHandle(ref, () => ({
    scrollTo: (y, animated = false) => view.current?.scrollTo({ y, animated }),
    hold: holding => { if (holding) from.current = at.current; setHeld(holding); },
    drag: (dy, speed) => view.current?.scrollTo({ y: Math.max(0, Math.min(room.current.page - room.current.view, from.current - dy - (speed ?? 0) * 260)), animated: speed !== undefined }),
  }), []);
  return <ScrollView {...props} ref={view} scrollEnabled={!held} scrollEventThrottle={16} onScroll={event => { at.current = event.nativeEvent.contentOffset.y; }} onLayout={event => { room.current.view = event.nativeEvent.layout.height; }} onContentSizeChange={(_, height) => { room.current.page = height; }}>{children}</ScrollView>;
});
