import { Check, LocateFixed, MapPin, SearchX } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { FormField } from '@/components/common/FormField';
import { SearchBar } from '@/components/common/SearchBar';
import { LOCATIONS } from '@/constants/locations';
import type {
  ListingFormInput,
  ListingFormOutput,
} from '@/features/listings/listingSchemas';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import { getDeviceLocation } from '@/utils/deviceLocation';
import { getErrorMessage } from '@/utils/errors';

export function LocationStep() {
  const { colors, radii, spacing, typography } = useTheme();
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<ListingFormInput, unknown, ListingFormOutput>();
  const showToast = useToastStore((state) => state.show);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const city = watch('city');
  const state = watch('state');
  const locationError = errors.city?.message ?? errors.state?.message;

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return LOCATIONS;
    return LOCATIONS.filter(
      (location) =>
        location.city.toLowerCase().includes(term) ||
        location.state.toLowerCase().includes(term),
    );
  }, [query]);

  const selectLocation = (nextCity: string, nextState: string) => {
    setValue('city', nextCity, { shouldDirty: true, shouldValidate: true });
    setValue('state', nextState, { shouldDirty: true, shouldValidate: true });
  };

  const handleDetectLocation = async () => {
    setLocating(true);
    try {
      const detected = await getDeviceLocation();
      selectLocation(detected.city, detected.state);
      showToast({
        message: `Location detected: ${detected.city}, ${detected.state}`,
      });
    } catch (error) {
      showToast({ message: getErrorMessage(error) });
    } finally {
      setLocating(false);
    }
  };

  return (
    <FormField
      label="Location"
      required
      error={locationError}
      hint="Choose the city and state where the item is available."
    >
      <View
        style={[
          styles.selected,
          {
            backgroundColor: colors.primarySoft,
            borderColor: colors.primary,
            borderRadius: radii.card,
            padding: spacing.sm,
            gap: spacing.xs,
          },
        ]}
      >
        <MapPin size={18} color={colors.primary} strokeWidth={2} />
        <View style={{ flex: 1, gap: 1 }}>
          <Text style={[typography.bodyStrong, { color: colors.textPrimary }]}>
            {city || 'No city selected'}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            {state || 'Choose a location from the list below.'}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => {
          void handleDetectLocation();
        }}
        disabled={locating}
        accessibilityRole="button"
        accessibilityLabel="Use current device location"
        style={({ pressed }) => [
          styles.selected,
          {
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            borderRadius: radii.card,
            padding: spacing.sm,
            gap: spacing.xs,
            opacity: pressed || locating ? 0.75 : 1,
          },
        ]}
      >
        {locating ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <LocateFixed size={18} color={colors.primary} strokeWidth={2} />
        )}
        <Text style={[typography.bodyStrong, { color: colors.primary }]}>
          {locating ? 'Detecting device location...' : 'Use current device location'}
        </Text>
      </Pressable>

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Search city or state"
        accessibilityLabel="Search cities and states"
      />

      {results.length === 0 ? (
        <View style={[styles.empty, { paddingVertical: spacing.lg }]}>
          <SearchX size={24} color={colors.textMuted} strokeWidth={1.8} />
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            No cities match “{query.trim()}”.
          </Text>
        </View>
      ) : (
        <View
          style={[
            styles.list,
            {
              borderColor: colors.border,
              borderRadius: radii.card,
              backgroundColor: colors.surface,
            },
          ]}
        >
          {results.map((location, index) => {
            const selected =
              location.city === city && location.state === state;
            return (
              <Pressable
                key={location.city}
                onPress={() => selectLocation(location.city, location.state)}
                accessibilityRole="button"
                accessibilityLabel={`${location.city}, ${location.state}`}
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.row,
                  {
                    paddingHorizontal: spacing.sm,
                    paddingVertical: spacing.sm,
                    borderTopColor: colors.border,
                    borderTopWidth:
                      index === 0 ? 0 : StyleSheet.hairlineWidth,
                    opacity: pressed ? 0.7 : 1,
                  },
                ]}
              >
                <MapPin
                  size={16}
                  color={selected ? colors.primary : colors.textMuted}
                  strokeWidth={1.8}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      typography.bodyStrong,
                      {
                        color: selected
                          ? colors.primary
                          : colors.textPrimary,
                      },
                    ]}
                  >
                    {location.city}
                  </Text>
                  <Text
                    style={[typography.caption, { color: colors.textMuted }]}
                  >
                    {location.state}
                  </Text>
                </View>
                {selected ? (
                  <Check size={18} color={colors.primary} strokeWidth={2.4} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      )}
    </FormField>
  );
}

const styles = StyleSheet.create({
  selected: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  list: { borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  empty: { alignItems: 'center', gap: 8 },
});
