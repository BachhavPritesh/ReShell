import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

type AppLogoProps = {
  size?: number;
  showWordmark?: boolean;
  onPress?: () => void;
  light?: boolean;
};

export function AppLogo({
  size = 30,
  showWordmark = true,
  onPress,
  light = false,
}: AppLogoProps) {
  const { colors, typography } = useTheme();
  const wordmarkColor = light ? colors.onImage : colors.textPrimary;
  const accentColor = light ? colors.onImage : colors.primary;

  const content = (
    <View style={styles.row}>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        accessibilityLabel="ReSell logo mark"
      >
        <Defs>
          <LinearGradient id="resellLogoGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={colors.primary} />
            <Stop offset="100%" stopColor={colors.primaryPressed} />
          </LinearGradient>
        </Defs>
        <Rect
          x={1}
          y={1}
          width={38}
          height={38}
          rx={11}
          fill="url(#resellLogoGrad)"
        />
        {/* Outer circular exchange arc */}
        <Path
          d="M28.5 16.5A9.5 9.5 0 0 0 11.8 14"
          stroke={colors.onPrimary}
          strokeWidth={2.8}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M25.5 16.8L29 17.5L29.6 14"
          stroke={colors.onPrimary}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Lower return arc */}
        <Path
          d="M11.5 23.5A9.5 9.5 0 0 0 28.2 26"
          stroke={colors.onPrimary}
          strokeOpacity={0.82}
          strokeWidth={2.8}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M14.5 23.2L11 22.5L10.4 26"
          stroke={colors.onPrimary}
          strokeOpacity={0.82}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Center tag/gem accent */}
        <Path
          d="M20 15.5L24.2 20L20 24.5L15.8 20Z"
          fill={colors.onPrimary}
        />
      </Svg>

      {showWordmark ? (
        <Text
          style={[
            typography.h2,
            styles.wordmark,
            { color: wordmarkColor, fontSize: size * 0.68 },
          ]}
        >
          Re
          <Text style={{ color: accentColor }}>Sell</Text>
        </Text>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="ReSell home"
        hitSlop={8}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wordmark: { letterSpacing: -0.6 },
});
