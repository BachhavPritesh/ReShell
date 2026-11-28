import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/common/IconButton';
import { useTheme } from '@/theme';

type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  scrollable?: boolean;
  maxHeightRatio?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  scrollable = false,
  maxHeightRatio = 0.86,
  contentContainerStyle,
}: BottomSheetProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      presentationStyle="overFullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.root}
      >
        <Animated.View
          entering={FadeIn.duration(180)}
          style={[styles.backdrop, { backgroundColor: colors.overlay }]}
        >
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close sheet"
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <Animated.View
          entering={SlideInDown.duration(240)}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              maxHeight: height * maxHeightRatio,
              backgroundColor: colors.surface,
              borderTopLeftRadius: radii.sheet,
              borderTopRightRadius: radii.sheet,
              paddingBottom: Math.max(insets.bottom, spacing.md),
            },
          ]}
        >
          <View
            style={[styles.handle, { backgroundColor: colors.borderStrong }]}
          />

          {title ? (
            <View
              style={[
                styles.header,
                {
                  paddingHorizontal: spacing.lg,
                  paddingBottom: spacing.md,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <View style={styles.headerText}>
                <Text style={[typography.h2, { color: colors.textPrimary }]}>
                  {title}
                </Text>
                {subtitle ? (
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <IconButton
                icon={<X size={20} color={colors.textSecondary} strokeWidth={2} />}
                label="Close"
                onPress={onClose}
              />
            </View>
          ) : null}

          {scrollable ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
                contentContainerStyle,
              ]}
            >
              {children}
            </ScrollView>
          ) : (
            <View
              style={[
                { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
                contentContainerStyle,
              ]}
            >
              {children}
            </View>
          )}

          {footer ? (
            <View
              style={[
                styles.footer,
                {
                  paddingHorizontal: spacing.lg,
                  paddingTop: spacing.md,
                  borderTopColor: colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              {footer}
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerText: { flex: 1, gap: 2 },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
});
