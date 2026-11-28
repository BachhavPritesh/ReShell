import { ArrowLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppLogo } from '@/components/common/AppLogo';
import { useTheme } from '@/theme';

type AppHeaderVariant = 'root' | 'back' | 'title' | 'overlay';

type AppHeaderProps = {
  title?: string;
  subtitle?: string;
  variant?: AppHeaderVariant;
  onBack?: () => void;
  right?: ReactNode;
  transparent?: boolean;
};

export function AppHeader({
  title,
  subtitle,
  variant = 'title',
  onBack,
  right,
  transparent = false,
}: AppHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radii } = useTheme();
  const isOverlay = variant === 'overlay' || transparent;

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    }
  };

  const backButton = (
    <Pressable
      onPress={handleBack}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={8}
      style={({ pressed }) => [
        styles.iconButton,
        {
          borderRadius: radii.full,
          backgroundColor: isOverlay
            ? colors.overlay
            : colors.surface,
          borderColor: isOverlay ? colors.overlayBorder : colors.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}
    >
      <ArrowLeft size={20} color={isOverlay ? colors.onImage : colors.textPrimary} />
    </Pressable>
  );

  return (
    <View
      style={[
        styles.header,
        {
          paddingHorizontal: 20,
          paddingTop: isOverlay ? insets.top + 4 : 0,
          backgroundColor: isOverlay ? 'transparent' : colors.background,
          borderBottomColor: isOverlay ? 'transparent' : colors.border,
        },
        isOverlay && styles.overlay,
      ]}
      pointerEvents="box-none"
    >
      {variant === 'root' ? (
        <>
          <AppLogo size={30} />
          <View style={styles.right}>{right}</View>
        </>
      ) : null}

      {variant === 'back' ? (
        <>
          <View style={styles.side}>{backButton}</View>
          <View style={styles.center}>
            {title ? (
              <Text
                numberOfLines={1}
                style={[
                  typography.title,
                  { color: isOverlay ? colors.onImage : colors.textPrimary },
                ]}
              >
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text
                numberOfLines={1}
                style={[typography.micro, { color: colors.textSecondary }]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          <View style={styles.right}>{right}</View>
        </>
      ) : null}

      {variant === 'overlay' ? (
        <>
          <View style={styles.side}>{backButton}</View>
          <View style={styles.right}>{right}</View>
        </>
      ) : null}

      {variant === 'title' ? (
        <>
          <View style={styles.titleBlock}>
            {title ? (
              <Text
                numberOfLines={1}
                style={[typography.h2, { color: colors.textPrimary }]}
              >
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text
                style={[typography.caption, { color: colors.textSecondary }]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          <View style={styles.right}>{right}</View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    borderBottomWidth: 0,
  },
  side: { width: 44, alignItems: 'flex-start' },
  right: { marginLeft: 'auto', alignItems: 'flex-end', minWidth: 44 },
  center: { flex: 1, alignItems: 'center' },
  titleBlock: { flex: 1 },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
});
