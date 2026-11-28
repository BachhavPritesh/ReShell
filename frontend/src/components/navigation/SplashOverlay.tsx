import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';

import { AppLogo } from '@/components/common';
import { useTheme } from '@/theme';

type SplashOverlayProps = {
  onFinish: () => void;
};

export function SplashOverlay({ onFinish }: SplashOverlayProps) {
  const { colors, spacing, typography } = useTheme();
  const [opacity] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => new Animated.Value(0.96));

  useEffect(() => {
    const useNativeDriver = Platform.OS !== 'web';
    Animated.timing(scale, {
      toValue: 1.04,
      duration: 1200,
      useNativeDriver,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 320,
        useNativeDriver,
      }).start(({ finished }) => {
        if (finished) onFinish();
      });
    }, 780);

    return () => {
      clearTimeout(timer);
      opacity.stopAnimation();
      scale.stopAnimation();
    };
  }, [opacity, scale, onFinish]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.root,
        { backgroundColor: colors.background, opacity },
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <AppLogo size={54} showWordmark={false} />
      </Animated.View>
      <Text
        style={[
          typography.display,
          styles.wordmark,
          { color: colors.textPrimary, marginTop: spacing.md },
        ]}
      >
        ReSell
      </Text>
      <Text
        style={[
          typography.body,
          { color: colors.textSecondary, marginTop: spacing.xs },
        ]}
      >
        Give great things a second life.
      </Text>
      <View style={styles.footer}>
        <View style={[styles.dot, { backgroundColor: colors.primary }]} />
        <View style={[styles.dot, { backgroundColor: colors.borderStrong }]} />
        <View style={[styles.dot, { backgroundColor: colors.border }]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', zIndex: 999 },
  wordmark: { letterSpacing: -1 },
  footer: { flexDirection: 'row', gap: 6, position: 'absolute', bottom: 56 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
