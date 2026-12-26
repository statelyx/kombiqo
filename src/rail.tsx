import React from 'react';
import Svg, { Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { mix } from './palettes';

/** How far the rail still has to climb at a place across the picture, from 1 on the left to 0 on the right. */
export const below = (part: number) => 1 - (.74 * part + .26 * part * part);
/** The rail of the wardrobe in still pictures: the same climbing piece of polished metal with its line of light. `rise` is how much higher it ends than it starts. */
export const Rail = React.memo(function Rail({ width, color, thick = 6, rise = 0, bare }: { width: number; color: string; thick?: number; rise?: number; /** Without the light it throws on a wall. */ bare?: boolean }) {
  const line = (dy: number) => `M-4 ${rise * below(0) + dy} Q${width * .5} ${rise * (below(0) - .37) + dy} ${width + 4} ${rise * below(1) + dy}`, y = thick, wash = thick * 7;
  const draw = (dy: number, size: number, ink: string, opacity = 1) => <Path d={line(y + dy)} stroke={ink} strokeWidth={size} strokeOpacity={opacity} fill="none" />;
  return <Svg width={width} height={rise + wash + thick * 2}>
    <Defs><LinearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFF1DA" stopOpacity={.34} /><Stop offset="1" stopColor="#FFF1DA" stopOpacity={0} /></LinearGradient></Defs>
    {bare ? null : rise === 0 ? <Rect y={y} width={width} height={wash} fill="url(#wash)" /> : <G>{Array.from({ length: 6 }, (_, i) => <G key={i}>{draw(thick * (.55 + i * .6), thick * (1.1 + i * 1.2), '#FFF1DA', .066)}</G>)}</G>}
    {draw(0, thick, mix(color, '#000000', .45))}{draw(-thick * .06, thick * .8, color)}{draw(thick * .2, thick * .26, mix(color, '#000000', .38))}{draw(-thick * .22, thick * .2, mix(color, '#FFFFFF', .85))}{draw(thick * .46, thick * .16, '#FFF6E6', .95)}
  </Svg>;
});
