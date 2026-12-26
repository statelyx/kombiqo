import React from 'react';
import { Switch as PhoneSwitch, SwitchProps, TextInput as PhoneInput, TextInputProps } from 'react-native';
import { C } from './theme';

/** A switch in the middle of its row. On iPhone React Native pins it to the top, which a row of two lines shows. */
export const Switch = ({ style, ...props }: SwitchProps) => <PhoneSwitch trackColor={{ true: C.track, false: C.line }} thumbColor={C.thumb} {...props} style={[{ alignSelf: 'center' }, style]} />;
/** A text field with the app's own colour for the cursor. The spacing is set because iPhone squeezes the placeholder without it. */
export const TextInput = ({ style, ...props }: TextInputProps) => <PhoneInput selectionColor={C.coral} cursorColor={C.coral} {...props} style={[{ letterSpacing: 0 }, style]} />;
