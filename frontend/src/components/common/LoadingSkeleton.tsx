import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

type SkeletonVariant = 'card' | 'row' | 'detail' | 'chat';

type LoadingSkeletonProps = {
  variant?: SkeletonVariant;
  count?: number;
  style?: StyleProp<ViewStyle>;
};

function Block({
  width = '100%',
  height,
  radius = 8,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        { width, height, borderRadius: radius, backgroundColor: colors.skeleton },
        style,
      ]}
    />
  );
}

function CardSkeleton() {
  const { radii, spacing } = useTheme();
  return (
    <View style={styles.card}>
      <Block height={150} radius={radii.card} />
      <Block width="80%" height={14} style={{ marginTop: spacing.sm }} />
      <Block width="45%" height={18} style={{ marginTop: spacing.xs }} />
      <Block width="65%" height={12} style={{ marginTop: spacing.xs }} />
    </View>
  );
}

function RowSkeleton() {
  const { radii, spacing } = useTheme();
  return (
    <View style={styles.row}>
      <Block width={52} height={52} radius={radii.full} />
      <View style={styles.rowText}>
        <Block width="70%" height={14} />
        <Block width="50%" height={12} />
      </View>
      <Block width={40} height={12} />
      <View style={{ width: spacing.xs }} />
    </View>
  );
}

function DetailSkeleton() {
  const { radii, spacing } = useTheme();
  return (
    <View style={styles.card}>
      <Block height={260} radius={radii.card} />
      <Block width="55%" height={22} style={{ marginTop: spacing.md }} />
      <Block width="35%" height={26} style={{ marginTop: spacing.sm }} />
      <Block width="90%" height={14} style={{ marginTop: spacing.md }} />
      <Block width="80%" height={14} style={{ marginTop: spacing.xs }} />
    </View>
  );
}

function ChatSkeleton() {
  const { radii, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <Block width="55%" height={44} radius={radii.card} />
      <Block width="40%" height={40} radius={radii.card} style={{ alignSelf: 'flex-end' }} />
      <Block width="65%" height={60} radius={radii.card} />
      <Block width="35%" height={40} radius={radii.card} style={{ alignSelf: 'flex-end' }} />
    </View>
  );
}

export function LoadingSkeleton({
  variant = 'card',
  count = 1,
  style,
}: LoadingSkeletonProps) {
  const reducedMotion = useReducedMotion();
  const opacity = useSharedValue(0.5);

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 0.7;
      return;
    }
    opacity.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const renderOne = () => {
    switch (variant) {
      case 'row':
        return <RowSkeleton />;
      case 'detail':
        return <DetailSkeleton />;
      case 'chat':
        return <ChatSkeleton />;
      default:
        return <CardSkeleton />;
    }
  };

  return (
    <Animated.View
      style={[styles.container, animatedStyle, style]}
      accessibilityLabel="Loading"
      accessibilityRole="progressbar"
    >
      {Array.from({ length: count }, (_, index) => (
        <View key={index}>{renderOne()}</View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%', gap: 16 },
  card: { width: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%' },
  rowText: { flex: 1, gap: 8 },
});
