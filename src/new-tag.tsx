import React from 'react';
import { Image } from 'react-native';

/** The shop tag of a piece that has just come into the wardrobe, for lists and small pictures. The rail draws its own. */
export const NewTag = ({ width, right = 6, top = 4 }: { width: number; right?: number; top?: number }) =>
  <Image source={require('../assets/tag-new.png')} accessible={false} style={{ position: 'absolute', right, top, width, height: width * 1.6, transform: [{ rotate: '8deg' }] }} />;
