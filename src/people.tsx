import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

const SKIN = '#E2B597', SHADE = '#CB9775', HAIR = '#38261E', LIGHT = '#543A2D';
/** Two calm, faceless portraits for the first questions: a woman and a man, drawn alike so neither looks like the default. */
export const Woman = React.memo(function Woman({ width }: { width: number }) {
  return <Svg width={width} height={width * 1.1} viewBox="0 0 200 220">
    <Circle cx="100" cy="96" r="84" fill="#FFFFFF" fillOpacity={.2} />
    <Path d="M100 22C64 20 48 48 50 82C51 108 46 124 38 142C34 152 40 164 54 166C74 170 126 170 146 166C160 164 166 152 162 142C154 124 149 108 150 82C152 48 136 20 100 22Z" fill={HAIR} />
    <Path d="M22 220C24 184 44 169 78 162C88 171 112 171 122 162C156 169 176 184 178 220Z" fill="#B4513F" />
    <Path d="M84 128V160Q100 206 116 160V128Z" fill={SKIN} /><Path d="M84 134Q100 154 116 134V144Q100 162 84 144Z" fill={SHADE} />
    <Path d="M80 158Q88 196 100 208Q112 196 120 158L126 163Q118 206 100 220Q82 206 74 163Z" fill="#8F3C2E" />
    <Path d="M69 84C69 58 82 48 100 48C118 48 131 58 131 84C131 116 116 138 100 138C84 138 69 116 69 84Z" fill={SKIN} />
    <Path d="M106 38C84 38 66 54 64 88C63 104 61 114 57 126C68 118 73 104 74 90C90 84 104 72 110 56C114 74 122 84 128 92C129 106 133 118 143 126C139 114 137 104 136 88C134 54 124 38 106 38Z" fill={HAIR} />
    <Path d="M60 60C68 40 84 32 102 32M50 130C54 118 56 108 57 96M150 130C146 118 144 108 143 96" stroke={LIGHT} strokeWidth="3" strokeLinecap="round" fill="none" />
    <Circle cx="71" cy="116" r="3.6" fill="#E7C27D" /><Circle cx="129" cy="116" r="3.6" fill="#E7C27D" />
  </Svg>;
});
export const Man = React.memo(function Man({ width }: { width: number }) {
  return <Svg width={width} height={width * 1.1} viewBox="0 0 200 220">
    <Circle cx="100" cy="96" r="84" fill="#FFFFFF" fillOpacity={.2} />
    <Path d="M10 220C12 184 34 170 76 160L100 176L124 160C166 170 188 184 190 220Z" fill="#26354F" />
    <Path d="M78 158L100 220L122 158L112 150H88Z" fill="#F4EFE6" />
    <Path d="M80 122V156Q100 184 120 156V122Z" fill={SKIN} /><Path d="M80 132Q100 154 120 132V143Q100 164 80 143Z" fill={SHADE} />
    <Path d="M79 151L70 162L88 188L100 174ZM121 151L130 162L112 188L100 174Z" fill="#FFFFFF" />
    <Path d="M70 161L58 168L70 196L64 202L92 220H100L84 186ZM130 161L142 168L130 196L136 202L108 220H100L116 186Z" fill="#1A2740" />
    <Ellipse cx="66" cy="92" rx="6" ry="10" fill={SHADE} /><Ellipse cx="134" cy="92" rx="6" ry="10" fill={SHADE} />
    <Path d="M67 78C67 54 82 46 100 46C118 46 133 54 133 78V98C133 122 116 138 100 138C84 138 67 122 67 98Z" fill={SKIN} />
    <Path d="M66 88C58 58 66 36 88 32C96 22 128 22 136 42C144 52 141 72 134 88C133 78 131 70 126 64C110 68 92 66 80 58C74 66 68 76 66 88Z" fill={HAIR} />
    <G stroke={LIGHT} strokeWidth="3" strokeLinecap="round" fill="none"><Path d="M80 46C92 54 108 56 124 52" /><Path d="M92 36C102 42 114 44 128 42" /></G>
  </Svg>;
});
