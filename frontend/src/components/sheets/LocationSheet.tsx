import { Check, LocateFixed, MapPin, SearchX } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { SearchBar } from '@/components/common/SearchBar';
import { BottomSheet } from '@/components/sheets/BottomSheet';
import { LOCATIONS } from '@/constants/locations';
import { usePreferencesStore } from '@/store/preferencesStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import { getDeviceLocation } from '@/utils/deviceLocation';
import { getErrorMessage } from '@/utils/errors';

type LocationSheetProps = {
  visible: boolean;
  onClose: () => void;
};

export function LocationSheet({ visible, onClose }: LocationSheetProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const currentCity = usePreferencesStore((state) => state.city);
  const setCity = usePreferencesStore((state) => state.setCity);
  const showToast = useToastStore((state) => state.show);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);

  const closeSheet = useCallback(() => {
    setQuery('');
    onClose();
  }, [onClose]);

  const handleUseDeviceLocation = useCallback(async () => {
    setLocating(true);
    try {
      const detected = await getDeviceLocation();
      setCity(detected.city);
      showToast({ message: `Location set to ${detected.city}` });
      closeSheet();
    } catch (error) {
      showToast({ message: getErrorMessage(error) });
    } finally {
      setLocating(false);
    }
  }, [closeSheet, setCity, showToast]);

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return LOCATIONS;
    return LOCATIONS.filter(
      (location) =>
        location.city.toLowerCase().includes(term) ||
        location.state.toLowerCase().includes(term),
    );
  }, [query]);

  return (
    <BottomSheet
      visible={visible}
      onClose={closeSheet}
      title="Choose your city"
      subtitle="We’ll show nearby listings first."
      scrollable
    >
      <Pressable
        onPress={() => {
          void handleUseDeviceLocation();
        }}
        disabled={locating}
        accessibilityRole="button"
        accessibilityLabel="Use current device location"
        style={({ pressed }) => [
          styles.deviceRow,
          {
            backgroundColor: colors.primarySoft,
            borderColor: colors.primary,
            borderRadius: radii.card,
            padding: spacing.sm + 2,
            marginBottom: spacing.sm,
            opacity: pressed || locating ? 0.75 : 1,
          },
        ]}
      >
        {locating ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <LocateFixed size={18} color={colors.primary} strokeWidth={2.2} />
        )}
        <View style={styles.text}>
          <Text style={[typography.bodyStrong, { color: colors.primary }]}>
            {locating ? 'Detecting your location...' : 'Use current location'}
          </Text>
          <Text style={[typography.caption, { color: colors.textSecondary }]}>
            Get city automatically from device GPS
          </Text>
        </View>
      </Pressable>

      <View style={{ marginBottom: spacing.sm }}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search city or state"
          accessibilityLabel="Search cities"
        />
      </View>

      {results.length === 0 ? (
        <View style={[styles.empty, { paddingVertical: spacing.xl }]}>
          <SearchX size={24} color={colors.textMuted} strokeWidth={1.8} />
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            No cities match “{query.trim()}”.
          </Text>
        </View>
      ) : (
        results.map((location, index) => {
          const selected = location.city === currentCity;
          return (
            <Pressable
              key={location.city}
              onPress={() => {
                setCity(location.city);
                showToast({ message: `Location set to ${location.city}` });
                closeSheet();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Set location to ${location.city}, ${location.state}`}
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.row,
                {
                  paddingVertical: spacing.sm + 2,
                  borderBottomColor: colors.border,
                  borderBottomWidth:
                    index === results.length - 1 ? 0 : StyleSheet.hairlineWidth,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.icon,
                  {
                    backgroundColor: selected ? colors.primarySoft : colors.surfaceMuted,
                    borderRadius: radii.full,
                  },
                ]}
              >
                <MapPin
                  size={18}
                  color={selected ? colors.primary : colors.textSecondary}
                  strokeWidth={1.8}
                />
              </View>
              <View style={styles.text}>
                <Text
                  style={[
                    typography.bodyStrong,
                    { color: selected ? colors.primary : colors.textPrimary },
                  ]}
                >
                  {location.city}
                </Text>
                <Text style={[typography.caption, { color: colors.textMuted }]}>
                  {location.state}
                </Text>
              </View>
              {selected ? (
                <Check size={20} color={colors.primary} strokeWidth={2.4} />
              ) : null}
            </Pressable>
          );
        })
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 10 },
  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 1 },
});
