import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { s as p } from './page-ui';
import type { Product } from './product-link';
import { C, T, themed } from './theme';

/** What was read about a shop's product: its picture, name, kind, colour and fabric. */
export function ProductRow({ product, picture }: { product: Omit<Product, 'images'>; picture?: string }) {
  const read = [product.brand, product.subtype ?? product.category, product.colorName, product.fabric].filter(Boolean).join(' · ');
  return <View style={s.row}>{!!picture && <Image source={{ uri: picture }} resizeMode="cover" style={s.thumb} />}<View style={{ flex: 1 }}><Text numberOfLines={2} style={p.lineTitle}>{product.name ?? 'Ürün bulundu'}</Text>{!!read && <Text numberOfLines={1} style={p.muted}>{read}</Text>}</View></View>;
}
const s = themed(() => StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, thumb: { width: 46, height: 58, borderRadius: T.r(10), backgroundColor: C.panel } }));
