import { Check } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';

export type ListingStep = {
  id: string;
  label: string;
};

type StepProgressProps = {
  steps: readonly ListingStep[];
  currentStep: number;
};

export function StepProgress({ steps, currentStep }: StepProgressProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const total = steps.length;
  const progress = total > 0 ? ((currentStep + 1) / total) * 100 : 0;
  const currentLabel = steps[currentStep]?.label ?? '';

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.heading}>
        <Text style={[typography.captionStrong, { color: colors.primary }]}>
          Step {Math.min(currentStep + 1, total)} of {total}
        </Text>
        <Text
          numberOfLines={1}
          style={[typography.caption, { color: colors.textSecondary }]}
        >
          {currentLabel}
        </Text>
      </View>

      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`Listing progress: step ${currentStep + 1} of ${total}`}
        accessibilityValue={{
          min: 1,
          max: total,
          now: currentStep + 1,
          text: currentLabel,
        }}
        style={[
          styles.track,
          { backgroundColor: colors.surfaceMuted, borderRadius: radii.full },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${progress}%`,
              backgroundColor: colors.primary,
              borderRadius: radii.full,
            },
          ]}
        />
      </View>

      <View style={styles.labels}>
        {steps.map((step, index) => {
          const complete = index < currentStep;
          const current = index === currentStep;
          const active = complete || current;
          return (
            <View key={step.id} style={styles.step}>
              <View
                style={[
                  styles.dot,
                  {
                    borderRadius: radii.full,
                    backgroundColor: active
                      ? colors.primary
                      : colors.surfaceMuted,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                {complete ? (
                  <Check size={10} color={colors.onPrimary} strokeWidth={3} />
                ) : (
                  <Text
                    style={[
                      typography.micro,
                      styles.dotLabel,
                      {
                        color: current ? colors.onPrimary : colors.textMuted,
                      },
                    ]}
                  >
                    {index + 1}
                  </Text>
                )}
              </View>
              <Text
                numberOfLines={1}
                style={[
                  typography.micro,
                  {
                    color: current
                      ? colors.primary
                      : complete
                        ? colors.textPrimary
                        : colors.textMuted,
                  },
                ]}
              >
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  track: { height: 6, overflow: 'hidden' },
  fill: { height: '100%' },
  labels: { flexDirection: 'row', gap: 4 },
  step: { flex: 1, alignItems: 'center', gap: 4 },
  dot: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  dotLabel: { fontWeight: '700' },
});
