import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/common/PrimaryButton';
import { useTheme } from '@/theme';

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { colors, radii, spacing, typography } = useTheme();

  return (
    <View style={[styles.root, { paddingVertical: spacing.huge }]}>
      <View
        style={[
          styles.icon,
          {
            backgroundColor: colors.primarySoft,
            borderRadius: radii.full,
          },
        ]}
      >
        <Icon size={30} color={colors.primary} strokeWidth={1.8} />
      </View>
      <Text style={[typography.h2, styles.title, { color: colors.textPrimary }]}>
        {title}
      </Text>
      <Text
        style={[
          typography.body,
          styles.description,
          { color: colors.textSecondary },
        ]}
      >
        {description}
      </Text>
      {actionLabel && onAction ? (
        <PrimaryButton
          label={actionLabel}
          onPress={onAction}
          fullWidth={false}
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  icon: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center' },
  title: { textAlign: 'center', marginTop: 4 },
  description: { textAlign: 'center', maxWidth: 320 },
  button: { marginTop: 8, paddingHorizontal: 24 },
});
