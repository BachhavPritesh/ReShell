import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import {
  ArrowRight,
  BadgeCheck,
  ScanLine,
  ShieldCheck,
  Sparkles,
} from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppLogo, PrimaryButton } from '@/components/common';
import { useAuthStore } from '@/store/authStore';
import { useTheme } from '@/theme';

type Slide = {
  id: string;
  kicker: string;
  title: string;
  description: string;
  images: [string, string, string];
};

const SLIDES: Slide[] = [
  {
    id: 'discover',
    kicker: 'Buy pre-loved',
    title: 'Discover pre-loved products',
    description:
      'Phones, furniture, fashion, and more — thoughtfully used, fairly priced, and close to home.',
    images: [
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80',
    ],
  },
  {
    id: 'resell',
    kicker: 'Sell simply',
    title: 'Give products a second life',
    description:
      'List in minutes with photos and honest details. Turn things you no longer need into someone’s next favourite.',
    images: [
      'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?auto=format&fit=crop&w=600&q=80',
    ],
  },
  {
    id: 'trust',
    kicker: 'Trade with confidence',
    title: 'Buy and sell with confidence',
    description:
      'Verified profiles, transparent ratings, and direct chat help you make safe, informed deals.',
    images: [
      'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1556745757-8d76bdb6984b?auto=format&fit=crop&w=600&q=80',
    ],
  },
];

const MAX_WIDTH = 560;

export function OnboardingScreen() {
  const { colors, spacing, typography, shadows, radii } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const completeOnboarding = useAuthStore((state) => state.completeOnboarding);

  const slideWidth = Math.min(width, MAX_WIDTH);
  const heroHeight = Math.min(340, Math.max(220, height * 0.37));

  const listRef = useRef<FlatList<Slide>>(null);
  const [scrollX] = useState(() => new Animated.Value(0));
  const [index, setIndex] = useState(0);

  const finish = useCallback(() => {
    completeOnboarding();
    router.replace('/login');
  }, [completeOnboarding, router]);

  const next = () => {
    if (index === SLIDES.length - 1) {
      finish();
      return;
    }
    const nextIndex = index + 1;
    listRef.current?.scrollToOffset({
      offset: nextIndex * slideWidth,
      animated: true,
    });
    setIndex(nextIndex);
  };

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = event.nativeEvent.contentOffset.x;
    setIndex(Math.round(offset / slideWidth));
  };

  return (
    <View style={[styles.outer, { backgroundColor: colors.backgroundMuted }]}>
      <SafeAreaView
        edges={['top', 'left', 'right', 'bottom']}
        style={[styles.shell, { backgroundColor: colors.background }]}
      >
        <View style={styles.header}>
          <AppLogo size={30} />
          {index < SLIDES.length - 1 ? (
            <Pressable
              onPress={finish}
              accessibilityRole="button"
              accessibilityLabel="Skip onboarding"
              hitSlop={8}
              style={({ pressed }) => [
                styles.skip,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <Text style={[typography.captionStrong, { color: colors.textSecondary }]}>
                Skip
              </Text>
            </Pressable>
          ) : (
            <View style={styles.skip} />
          )}
        </View>

        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(slide) => slide.id}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: false },
          )}
          scrollEventThrottle={16}
          onMomentumScrollEnd={onMomentumEnd}
          getItemLayout={(_, itemIndex) => ({
            length: slideWidth,
            offset: slideWidth * itemIndex,
            index: itemIndex,
          })}
          renderItem={({ item, index: slideIndex }) => (
            <View style={{ width: slideWidth, paddingHorizontal: spacing.lg }}>
              <View style={{ height: heroHeight }}>
                {slideIndex === 0 ? (
                  <DiscoverArt
                    images={item.images}
                    height={heroHeight}
                    colors={colors}
                    shadows={shadows}
                  />
                ) : (
                  <SingleArt
                    slide={item}
                    height={heroHeight}
                    colors={colors}
                    shadows={shadows}
                    variant={slideIndex === 1 ? 'sell' : 'trust'}
                  />
                )}
              </View>

              <View style={[styles.copy, { marginTop: spacing.lg }]}>
                <Text
                  style={[
                    typography.captionStrong,
                    styles.kicker,
                    { color: colors.primary },
                  ]}
                >
                  {item.kicker.toUpperCase()}
                </Text>
                <Text
                  style={[
                    typography.display,
                    styles.title,
                    { color: colors.textPrimary },
                  ]}
                >
                  {item.title}
                </Text>
                <Text
                  style={[
                    typography.body,
                    styles.description,
                    { color: colors.textSecondary },
                  ]}
                >
                  {item.description}
                </Text>
              </View>
            </View>
          )}
        />

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, spacing.md) },
          ]}
        >
          <View style={styles.dots}>
            {SLIDES.map((slide, dotIndex) => {
              const inputRange = [
                (dotIndex - 1) * slideWidth,
                dotIndex * slideWidth,
                (dotIndex + 1) * slideWidth,
              ];
              const dotWidth = scrollX.interpolate({
                inputRange,
                outputRange: [8, 26, 8],
                extrapolate: 'clamp',
              });
              const opacity = scrollX.interpolate({
                inputRange,
                outputRange: [0.35, 1, 0.35],
                extrapolate: 'clamp',
              });
              return (
                <Animated.View
                  key={slide.id}
                  style={{
                    height: 6,
                    width: dotWidth,
                    opacity,
                    borderRadius: 3,
                    backgroundColor: colors.primary,
                  }}
                />
              );
            })}
          </View>

          <PrimaryButton
            label={index === SLIDES.length - 1 ? 'Get started' : 'Next'}
            onPress={next}
            icon={<ArrowRight size={18} color={colors.onPrimary} />}
            style={[styles.cta, { borderRadius: radii.input }]}
          />
          <Text
            style={[
              typography.micro,
              styles.footnote,
              { color: colors.textMuted },
            ]}
          >
            Free to use. No listing fees for your first sale.
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

function DiscoverArt({
  images,
  height,
  colors,
  shadows,
}: {
  images: [string, string, string];
  height: number;
  colors: ReturnType<typeof useTheme>['colors'];
  shadows: ReturnType<typeof useTheme>['shadows'];
}) {
  return (
    <>
      <Image
        source={{ uri: images[0] }}
        style={[
          styles.mainImage,
          { height, borderRadius: 24, backgroundColor: colors.skeleton },
        ]}
        contentFit="cover"
        transition={250}
      />
      <Image
        source={{ uri: images[1] }}
        style={[
          styles.smallImage,
          {
            top: 16,
            right: 0,
            height: height * 0.46,
            width: '34%',
            borderColor: colors.background,
            backgroundColor: colors.skeleton,
          },
        ]}
        contentFit="cover"
        transition={250}
      />
      <Image
        source={{ uri: images[2] }}
        style={[
          styles.smallImage,
          shadows.card,
          {
            bottom: 16,
            right: 10,
            height: height * 0.42,
            width: '32%',
            borderColor: colors.background,
            backgroundColor: colors.skeleton,
          },
        ]}
        contentFit="cover"
        transition={250}
      />
      <View
        style={[
          styles.floatingPill,
          shadows.floating,
          { backgroundColor: colors.surface, bottom: 18, left: 16 },
        ]}
      >
        <Sparkles size={15} color={colors.primary} />
        <Text style={[styles.pillText, { color: colors.textPrimary }]}>
          12,000+ listings
        </Text>
      </View>
    </>
  );
}

function SingleArt({
  slide,
  height,
  colors,
  shadows,
  variant,
}: {
  slide: Slide;
  height: number;
  colors: ReturnType<typeof useTheme>['colors'];
  shadows: ReturnType<typeof useTheme>['shadows'];
  variant: 'sell' | 'trust';
}) {
  return (
    <>
      <Image
        source={{ uri: slide.images[0] }}
        style={[
          styles.mainImage,
          { height, borderRadius: 24, backgroundColor: colors.skeleton },
        ]}
        contentFit="cover"
        transition={250}
      />
      <View
        style={[
          styles.floatingPill,
          shadows.floating,
          { backgroundColor: colors.surface, bottom: 18, left: 16 },
        ]}
      >
        {variant === 'sell' ? (
          <ScanLine size={15} color={colors.primary} />
        ) : (
          <ShieldCheck size={15} color={colors.success} />
        )}
        <Text style={[styles.pillText, { color: colors.textPrimary }]}>
          {variant === 'sell' ? 'List in under 3 minutes' : 'Verified profiles'}
        </Text>
      </View>
      <View
        style={[
          styles.floatingPill,
          shadows.floating,
          { backgroundColor: colors.surface, top: 16, right: 16 },
        ]}
      >
        <BadgeCheck size={15} color={colors.primary} />
        <Text style={[styles.pillText, { color: colors.textPrimary }]}>
          {variant === 'sell' ? 'Sell nearby' : 'Safe chat'}
        </Text>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_WIDTH,
  },
  header: {
    height: 58,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skip: { minWidth: 44, alignItems: 'flex-end' },
  mainImage: {
    width: '78%',
  },
  smallImage: {
    position: 'absolute',
    borderRadius: 18,
    borderWidth: 4,
  },
  floatingPill: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  pillText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  copy: { gap: 8 },
  kicker: { letterSpacing: 1.2 },
  title: { letterSpacing: -0.8, maxWidth: 420 },
  description: { maxWidth: 460 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 14,
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 10 },
  cta: { minHeight: 54 },
  footnote: { textAlign: 'center' },
});
