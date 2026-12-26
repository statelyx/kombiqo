import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Theme } from './theme';

// The room behind the line: a wall and a floor, dressed differently for each style.
export function StageBackdrop({ stage, width, height, horizon = .66 }: { stage: Theme['stage']; width: number; height: number; horizon?: number }) {
  if (!width || !height) return null;
  const { wall, floor, detail, ink, pattern, glow } = stage, line = height * horizon, middle = width / 2, below = height - line, court = height > width * 1.6 ? .2 : .36;
  const rays = (count: number, spread: number, opacity: number, thick = 1) => Array.from({ length: count * 2 + 1 }, (_, i) => <Line key={`r${i}`} x1={middle + (i - count) * spread * .3} y1={line} x2={middle + (i - count) * spread * 1.5} y2={height} stroke={detail} strokeWidth={thick} strokeOpacity={opacity} />);
  const rows = (depths: number[], opacity: number, thick = 1) => depths.map(depth => <Line key={`d${depth}`} x1={0} x2={width} y1={line + below * depth} y2={line + below * depth} stroke={detail} strokeWidth={thick} strokeOpacity={opacity} />);
  return <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
    <Defs>
      <LinearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={floor} /><Stop offset="1" stopColor={pattern === 'kort' || pattern === 'rampa' ? floor : wall} /></LinearGradient>
      <RadialGradient id="glow" cx="38%" cy="40%" r="62%"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={glow} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></RadialGradient>
      <LinearGradient id="drape" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={detail} stopOpacity={.95} /><Stop offset=".45" stopColor={wall} /><Stop offset="1" stopColor={detail} stopOpacity={.55} /></LinearGradient>
    </Defs>
    <Rect width={width} height={height} fill={wall} />
    {pattern === 'çizgili' && Array.from({ length: Math.ceil(width / 13) }, (_, i) => <Rect key={i} x={i * 13} width={i % 3 ? 1 : 2.5} height={line} fill={detail} fillOpacity={.75} />)}
    {pattern === 'perde' && Array.from({ length: Math.ceil(width / 46) }, (_, i) => <Path key={i} d={`M${i * 46} 0 H${i * 46 + 46} V${line - 4} Q${i * 46 + 23} ${line + 12} ${i * 46} ${line - 4} Z`} fill="url(#drape)" />)}
    <Rect width={width} height={line} fill="url(#glow)" />
    {pattern !== 'perde' && <Rect y={line} width={width} height={below} fill="url(#floor)" />}
    {pattern === 'perde' && <Path d={`M0 ${line} ${Array.from({ length: Math.ceil(width / 46) }, (_, i) => `Q${i * 46 + 23} ${line + 14} ${i * 46 + 46} ${line - 2}`).join(' ')} V${height} H0 Z`} fill="url(#floor)" />}
    {pattern === 'stüdyo' && <G>{rays(6, width * .22, .8)}{rows([.1, .3, .62], .8)}</G>}
    {pattern === 'çizgili' && <G><Rect y={line - 13} width={width} height={13} fill={detail} /><Rect y={line - 1} width={width} height={1.5} fill={ink} fillOpacity={.18} />{rays(4, width * .3, .35)}</G>}
    {pattern === 'kort' && <G><Rect y={line - 5} width={width} height={5} fill={detail} />{rows([court], 1, 4)}<Line x1={middle - width * .3} y1={line} x2={middle - width * .75} y2={height} stroke={detail} strokeWidth={5} /><Line x1={middle + width * .3} y1={line} x2={middle + width * .75} y2={height} stroke={detail} strokeWidth={5} /><Line x1={middle} y1={line} x2={middle} y2={line + below * court} stroke={detail} strokeWidth={4} /></G>}
    {pattern === 'rampa' && <G><Path d={`M${width * .5} ${line} C${width * .74} ${line} ${width * .9} ${line - height * .1} ${width} ${line - height * .3} V${line} Z`} fill={floor} fillOpacity={.75} /><Path d={`M${width * .5} ${line} C${width * .74} ${line} ${width * .9} ${line - height * .1} ${width} ${line - height * .3}`} stroke={detail} strokeWidth={4} fill="none" /><Rect y={line - 1} width={width} height={2.5} fill={detail} />{rows([.45], .7, 2)}</G>}
  </Svg>;
}
