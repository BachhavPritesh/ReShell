import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppHeader, AppLogo, Screen } from '@/components/common';
import { useTheme } from '@/theme';

type AuthScaffoldProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  showBack?: boolean;
  headerTitle?: string;
};

export function AuthScaffold({
  title,
  subtitle,
  children,
  showBack = false,
  headerTitle,
}: AuthScaffoldProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <Screen
      scroll
      padded={false}
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
    >
      {showBack ? (
        <AppHeader variant="back" title={headerTitle} />
      ) : (
        <View style={styles.brandRow}>
          <AppLogo size={30} />
        </View>
      )}

      <View style={styles.content}>
        <Text style={[typography.display, styles.title, { color: colors.textPrimary }]}>
          {title}
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, marginTop: spacing.xs, maxWidth: 440 },
          ]}
        >
          {subtitle}
        </Text>
        <View style={[styles.body, { marginTop: spacing.xl }]}>{children}</View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 36 },
  brandRow: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  title: { letterSpacing: -0.8, marginTop: 20 },
  body: { gap: 16 },
});
