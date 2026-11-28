import type { ReactElement, ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: readonly Edge[];
  footer?: ReactNode;
  footerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  refreshControl?: ReactElement;
  background?: 'default' | 'muted';
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
  testID?: string;
};

export function Screen({
  children,
  scroll = false,
  padded = true,
  edges = ['top', 'left', 'right'],
  footer,
  footerStyle,
  style,
  contentContainerStyle,
  refreshControl,
  background = 'default',
  keyboardShouldPersistTaps = 'handled',
  testID,
}: ScreenProps) {
  const { colors, layout } = useTheme();
  const backgroundColor =
    background === 'muted' ? colors.backgroundMuted : colors.background;
  const padding = padded ? { paddingHorizontal: layout.gutter } : undefined;

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.root, { backgroundColor }, style]}
      testID={testID}
    >
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { maxWidth: layout.maxContentWidth },
            padding,
            contentContainerStyle,
          ]}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.content,
            styles.flex,
            { maxWidth: layout.maxContentWidth },
            padding,
            contentContainerStyle,
          ]}
        >
          {children}
        </View>
      )}
      {footer ? <View style={footerStyle}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: {
    width: '100%',
    alignSelf: 'center',
  },
  scrollContent: {
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
  },
});
