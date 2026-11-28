import * as ImagePicker from 'expo-image-picker';
import { AlertCircle } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { Platform, Pressable, Text, View } from 'react-native';

import { FormField } from '@/components/common/FormField';
import { ImagePickerGrid } from '@/features/listings/ImagePickerGrid';
import type {
  ListingFormInput,
  ListingFormOutput,
} from '@/features/listings/listingSchemas';
import { MAX_LISTING_IMAGES } from '@/constants/config';
import { useTheme } from '@/theme';

export function PhotosStep() {
  const { colors, radii, spacing, typography } = useTheme();
  const { control } = useFormContext<ListingFormInput, unknown, ListingFormOutput>();
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);

  const addImages = useCallback(
    async (
      currentImages: string[],
      onChange: (images: string[]) => void,
    ) => {
      setPickerError(null);

      try {
        if (Platform.OS !== 'web') {
          const permission =
            await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (!permission.granted) {
            setPermissionDenied(true);
            return;
          }
        }

        setPermissionDenied(false);
        const remaining = MAX_LISTING_IMAGES - currentImages.length;
        if (remaining <= 0) return;

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsMultipleSelection: true,
          selectionLimit: remaining,
          quality: 0.8,
        });

        // On web the browser may not report a cancellation; leaving state
        // untouched keeps that path a harmless no-op.
        if (result.canceled) return;

        const uris = result.assets.map((asset) => asset.uri);
        onChange([...currentImages, ...uris].slice(0, MAX_LISTING_IMAGES));
      } catch {
        setPickerError('Could not open your photo library. Please try again.');
      }
    },
    [],
  );

  return (
    <Controller
      control={control}
      name="images"
      render={({ field, fieldState }) => (
        <FormField
          label="Photos"
          required
          error={fieldState.error?.message}
          hint={`Add up to ${MAX_LISTING_IMAGES} photos. The first photo is the cover.`}
        >
          <ImagePickerGrid
            images={field.value}
            onAdd={() => {
              void addImages(field.value, field.onChange);
            }}
            onRemove={(index) => {
              field.onChange(field.value.filter((_, itemIndex) => itemIndex !== index));
            }}
            onSetCover={(index) => {
              const next = [...field.value];
              const cover = next[index];
              if (!cover) return;
              next.splice(index, 1);
              field.onChange([cover, ...next]);
            }}
          />

          {permissionDenied ? (
            <View
              style={[
                {
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: spacing.xs,
                  backgroundColor: colors.warningSoft,
                  borderRadius: radii.input,
                  padding: spacing.sm,
                },
              ]}
            >
              <AlertCircle
                size={18}
                color={colors.warning}
                strokeWidth={2}
                style={{ marginTop: 1 }}
              />
              <View style={{ flex: 1, gap: 2 }}>
                <Text
                  style={[
                    typography.captionStrong,
                    { color: colors.textPrimary },
                  ]}
                >
                  Photo access is off
                </Text>
                <Text
                  style={[
                    typography.caption,
                    { color: colors.textSecondary },
                  ]}
                >
                  Allow photo access to add listing photos. If you previously
                  denied it, enable Photos for ReSell in your device settings.
                </Text>
                <Pressable
                  onPress={() => {
                    void addImages(field.value, field.onChange);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Try requesting photo access again"
                  hitSlop={6}
                  style={({ pressed }) => [
                    { alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <Text
                    style={[
                      typography.captionStrong,
                      { color: colors.primary },
                    ]}
                  >
                    Try again
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          {pickerError ? (
            <Text style={[typography.caption, { color: colors.danger }]}>
              {pickerError}
            </Text>
          ) : null}
        </FormField>
      )}
    />
  );
}
