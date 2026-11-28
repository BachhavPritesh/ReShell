import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/common/PrimaryButton';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { useTheme } from '@/theme';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const { colors, radii, spacing, typography, shadows } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close dialog"
        />
        <View
          style={[
            styles.card,
            shadows.floating,
            {
              backgroundColor: colors.surfaceElevated,
              borderRadius: radii.sheet,
              padding: spacing.lg,
            },
          ]}
        >
          <Text style={[typography.h2, { color: colors.textPrimary }]}>{title}</Text>
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, marginTop: spacing.xs },
            ]}
          >
            {message}
          </Text>
          <View style={[styles.actions, { marginTop: spacing.lg }]}>
            <SecondaryButton
              label={cancelLabel}
              onPress={onClose}
              style={styles.action}
            />
            <PrimaryButton
              label={confirmLabel}
              onPress={() => {
                onConfirm();
                onClose();
              }}
              loading={loading}
              style={[
                styles.action,
                destructive
                  ? { backgroundColor: colors.danger, borderColor: colors.danger }
                  : null,
              ]}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: { width: '100%', maxWidth: 380 },
  actions: { flexDirection: 'row', gap: 12 },
  action: { flex: 1, minHeight: 48 },
});
