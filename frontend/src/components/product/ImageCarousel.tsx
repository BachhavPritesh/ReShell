import { Image } from 'expo-image';
import { ImageOff } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { IMAGE_BLURHASH } from '@/constants/config';
import { useTheme } from '@/theme';

type ImageCarouselProps = {
  images: string[];
  aspectRatio?: number;
};

export function ImageCarousel({ images, aspectRatio = 4 / 3 }: ImageCarouselProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<number[]>([]);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  }, []);

  const handleMomentumEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!width) return;
      const nextIndex = Math.round(
        event.nativeEvent.contentOffset.x / width,
      );
      setIndex(Math.max(0, Math.min(nextIndex, images.length - 1)));
    },
    [images.length, width],
  );

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.root,
        {
          aspectRatio,
          backgroundColor: colors.surfaceMuted,
          borderBottomLeftRadius: radii.card,
          borderBottomRightRadius: radii.card,
        },
      ]}
    >
      {width > 0 ? (
        <FlatList
          data={images}
          keyExtractor={(uri, itemIndex) => `${itemIndex}-${uri}`}
          style={StyleSheet.absoluteFill}
          contentContainerStyle={styles.listContent}
          horizontal
          pagingEnabled
          scrollEnabled={images.length > 1}
          bounces={false}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          onMomentumScrollEnd={handleMomentumEnd}
          getItemLayout={(_, itemIndex) => ({
            length: width,
            offset: width * itemIndex,
            index: itemIndex,
          })}
          renderItem={({ item, index: itemIndex }) => (
            <View style={{ width, height: '100%' }}>
              {failed.includes(itemIndex) ? (
                <View style={styles.fallback}>
                  <ImageOff size={30} color={colors.textMuted} strokeWidth={1.8} />
                </View>
              ) : (
                <Image
                  source={{ uri: item }}
                  placeholder={{ blurhash: IMAGE_BLURHASH }}
                  style={styles.image}
                  contentFit="cover"
                  transition={180}
                  recyclingKey={`${itemIndex}-${item}`}
                  cachePolicy="memory-disk"
                  onError={() =>
                    setFailed((current) =>
                      current.includes(itemIndex)
                        ? current
                        : [...current, itemIndex],
                    )
                  }
                  accessibilityLabel={`Product image ${itemIndex + 1} of ${images.length}`}
                />
              )}
            </View>
          )}
        />
      ) : null}

      {images.length > 1 ? (
        <>
          <View style={[styles.dots, { bottom: spacing.sm }]}>
            {images.map((uri, dotIndex) => (
              <View
                key={`${uri}-${dotIndex}`}
                style={[
                  styles.dot,
                  {
                    width: dotIndex === index ? 18 : 6,
                    backgroundColor:
                      dotIndex === index ? colors.onImage : colors.borderStrong,
                  },
                ]}
              />
            ))}
          </View>
          <View
            style={[
              styles.counter,
              {
                backgroundColor: colors.overlay,
                borderRadius: radii.full,
                right: spacing.sm,
                bottom: spacing.sm,
              },
            ]}
          >
            <Text style={[typography.micro, { color: colors.onImage }]}>
              {index + 1} / {images.length}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', overflow: 'hidden' },
  listContent: { height: '100%' },
  image: { width: '100%', height: '100%' },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  dot: { height: 6, borderRadius: 3 },
  counter: {
    position: 'absolute',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
});
