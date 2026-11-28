import { Image } from 'expo-image';
import { Plus, X } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MAX_LISTING_IMAGES } from '@/constants/config';
import { useTheme } from '@/theme';

type ImagePickerGridProps = {
  images: string[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  onSetCover: (index: number) => void;
  disabled?: boolean;
};

export function ImagePickerGrid({
  images,
  onAdd,
  onRemove,
  onSetCover,
  disabled = false,
}: ImagePickerGridProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const empty = images.length === 0;
  const atLimit = images.length >= MAX_LISTING_IMAGES;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.grid}>
        {images.map((uri, index) => {
          const isCover = index === 0;
          return (
            <View
              key={`${uri}-${index}`}
              style={[
                styles.tile,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  borderRadius: radii.input,
                },
              ]}
            >
              <Image
                source={{ uri }}
                style={styles.image}
                contentFit="cover"
                transition={180}
                recyclingKey={`${uri}-${index}`}
                accessibilityLabel={`Listing photo ${index + 1}`}
              />

              <View style={styles.bottomRow}>
                {isCover ? (
                  <View
                    style={[
                      styles.coverBadge,
                      {
                        backgroundColor: colors.primary,
                        borderRadius: radii.full,
                      },
                    ]}
                  >
                    <Text
                      style={[typography.micro, { color: colors.onPrimary }]}
                    >
                      Cover
                    </Text>
                  </View>
                ) : (
                  <Pressable
                    onPress={() => onSetCover(index)}
                    accessibilityRole="button"
                    accessibilityLabel={`Set photo ${index + 1} as cover`}
                    style={({ pressed }) => [
                      styles.coverAction,
                      {
                        backgroundColor: colors.imageOverlay,
                        borderRadius: radii.sm,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[typography.micro, { color: colors.onImage }]}
                    >
                      Set as cover
                    </Text>
                  </Pressable>
                )}
              </View>

              <Pressable
                onPress={() => onRemove(index)}
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${index + 1}`}
                hitSlop={4}
                style={({ pressed }) => [
                  styles.remove,
                  {
                    backgroundColor: colors.imageOverlay,
                    borderRadius: radii.full,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <X size={14} color={colors.onImage} strokeWidth={2.4} />
              </Pressable>
            </View>
          );
        })}

        {!atLimit ? (
          <Pressable
            onPress={onAdd}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Add photos"
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
              styles.tile,
              styles.addTile,
              {
                width: empty ? '100%' : '31%',
                aspectRatio: empty ? 2.4 : 1,
                borderColor: colors.borderStrong,
                borderRadius: radii.input,
                backgroundColor: colors.surface,
                opacity: disabled ? 0.55 : pressed ? 0.8 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.addIcon,
                {
                  backgroundColor: colors.primarySoft,
                  borderRadius: radii.full,
                },
              ]}
            >
              <Plus size={20} color={colors.primary} strokeWidth={2.2} />
            </View>
            <Text
              style={[
                typography.captionStrong,
                { color: colors.textPrimary },
              ]}
            >
              Add photos
            </Text>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {images.length}/{MAX_LISTING_IMAGES}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <Text style={[typography.micro, { color: colors.textMuted }]}>
        {atLimit
          ? `Maximum of ${MAX_LISTING_IMAGES} photos reached.`
          : 'The first photo is the cover. Tap “Set as cover” to reorder.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: {
    width: '31%',
    aspectRatio: 1,
    borderWidth: 1,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  bottomRow: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    alignItems: 'flex-start',
  },
  coverBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  coverAction: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    maxWidth: '100%',
  },
  remove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTile: {
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
