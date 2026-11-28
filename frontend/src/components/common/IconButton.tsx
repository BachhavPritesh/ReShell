import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

type IconButtonAppearance = 'ghost' | 'surface' | 'primary' | 'overlay';

type IconButtonProps = {
  icon: ReactNode;
  label: string;
  onPress: () => void;
  appearance?: IconButtonAppearance;
  size?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  hitSlop?: number;
};

export function IconButton({
  icon,
  label,
  onPress,
  appearance = 'ghost',
  size = 44,
  disabled = false,
  style,
  hitSlop = 8,
}: IconButtonProps) {
  const { colors, radii } = useTheme();

  const background =
    appearance === 'primary'
      ? colors.primary
      : appearance === 'surface'
        ? colors.surface
        : appearance === 'overlay'
          ? colors.overlay
          : 'transparent';
  const borderColor =
    appearance === 'surface'
      ? colors.border
      : appearance === 'overlay'
        ? colors.overlayBorder
        : 'transparent';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={hitSlop}
      style={({ pressed }) => [
        styles.button,
        {
          width: size,
          height: size,
          borderRadius: radii.full,
          backgroundColor: background,
          borderColor,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        },
        appearance === 'surface' || appearance === 'overlay'
          ? styles.bordered
          : null,
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  bordered: { borderWidth: StyleSheet.hairlineWidth },
});
