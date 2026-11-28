import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

type DividerProps = {
  spacing?: number;
  inset?: number;
};

export function Divider({ spacing = 0, inset = 0 }: DividerProps) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border,
        marginVertical: spacing,
        marginLeft: inset,
      }}
    />
  );
}
