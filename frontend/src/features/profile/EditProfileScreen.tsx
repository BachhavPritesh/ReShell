import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { router, usePreventRemove } from 'expo-router';
import {
  Building2,
  Camera,
  LocateFixed,
  Mail,
  MapPin,
  Phone,
  Trash2,
  User,
} from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AppHeader,
  Avatar,
  ConfirmDialog,
  CustomInput,
  FormField,
  PrimaryButton,
  Screen,
  SecondaryButton,
} from '@/components/common';
import { LISTING_LIMITS } from '@/constants/config';
import { useUpdateProfileMutation } from '@/hooks';
import { useAuthStore } from '@/store/authStore';
import { useToastStore } from '@/store/toastStore';
import { useTheme } from '@/theme';
import type { UserProfile } from '@/types';
import { getDeviceLocation } from '@/utils/deviceLocation';
import { getErrorMessage } from '@/utils/errors';

import { profileSchema, type ProfileForm } from './profileSchema';

function toFormValues(user: UserProfile | null): ProfileForm {
  return {
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    city: user?.city ?? '',
    state: user?.state ?? '',
    bio: user?.bio ?? '',
    avatarUrl: user?.avatarUrl ?? '',
  };
}

function closeScreen() {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace('/profile');
}

export function EditProfileScreen() {
  const { colors, layout, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const updateProfile = useUpdateProfileMutation();
  const showToast = useToastStore((state) => state.show);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [locating, setLocating] = useState(false);
  const repeatRef = useRef<(() => void) | null>(null);

  const defaultValues = useMemo(() => toFormValues(user), [user]);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isDirty, isValid, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues,
    mode: 'onChange',
  });

  const avatarUri = useWatch({ control, name: 'avatarUrl' });
  const nameValue = useWatch({ control, name: 'name' });
  const bioValue = useWatch({ control, name: 'bio' });

  const handleUseDeviceLocation = async () => {
    if (locating) return;
    setLocating(true);
    try {
      const detected = await getDeviceLocation();
      setValue('city', detected.city, { shouldDirty: true, shouldValidate: true });
      setValue('state', detected.state, { shouldDirty: true, shouldValidate: true });
      showToast({ message: `Location set to ${detected.city}, ${detected.state}` });
    } catch (error) {
      showToast({ message: getErrorMessage(error) });
    } finally {
      setLocating(false);
    }
  };

  const disablePrevention = usePreventRemove(isDirty, ({ repeat }) => {
    repeatRef.current = repeat;
    setDiscardOpen(true);
  });

  const pickAvatar = async () => {
    if (picking) return;
    setPicking(true);

    try {
      if (Platform.OS !== 'web') {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          showToast({
            message: permission.canAskAgain
              ? 'Photo library access is needed to choose a profile photo.'
              : 'Enable photo library access in Settings to choose a profile photo.',
          });
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled) return;
      const uri = result.assets[0]?.uri;
      if (!uri) return;

      setValue('avatarUrl', uri, {
        shouldDirty: true,
        shouldValidate: true,
      });
    } catch (error) {
      showToast({ message: getErrorMessage(error) });
    } finally {
      setPicking(false);
    }
  };

  const removeAvatar = () => {
    setValue('avatarUrl', '', {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleDiscard = () => {
    const repeat = repeatRef.current;
    repeatRef.current = null;
    if (repeat) {
      repeat();
      return;
    }
    closeScreen();
  };

  const onSubmit = handleSubmit(async (values) => {
    const patch: Partial<UserProfile> = {
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      phone: values.phone.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      bio: values.bio.trim() || undefined,
      avatarUrl: values.avatarUrl.trim() || undefined,
    };

    try {
      const updated = await updateProfile.mutateAsync(patch);
      reset(toFormValues(updated));
      disablePrevention();
      showToast({ message: 'Profile updated.' });
      closeScreen();
    } catch (error) {
      showToast({ message: getErrorMessage(error) });
    }
  });

  if (!user) {
    return (
      <Screen>
        <View style={styles.centered}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Sign in to edit your profile.
          </Text>
        </View>
      </Screen>
    );
  }

  const saving = isSubmitting || updateProfile.isPending;
  const canSave = isDirty && isValid && !saving;

  return (
    <>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Screen
          padded={false}
          footer={
            <PrimaryButton
              label="Save changes"
              onPress={() => {
                void onSubmit();
              }}
              loading={saving}
              disabled={!canSave}
            />
          }
          footerStyle={[
            styles.footer,
            {
              width: '100%',
              maxWidth: layout.maxContentWidth,
              alignSelf: 'center',
              paddingHorizontal: layout.gutter,
              paddingTop: spacing.sm,
              paddingBottom: Math.max(insets.bottom, spacing.md),
              backgroundColor: colors.background,
              borderTopColor: colors.border,
            },
          ]}
        >
          <AppHeader variant="back" title="Edit Profile" />

          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingHorizontal: layout.gutter,
                paddingTop: spacing.lg,
                paddingBottom: spacing.xl,
                gap: spacing.md,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <FormField label="Profile photo">
              <View style={[styles.avatarRow, { gap: spacing.md }]}>
                <Avatar
                  uri={avatarUri || undefined}
                  name={nameValue || user.name}
                  size={88}
                />
                <View style={[styles.avatarActions, { gap: spacing.xs }]}>
                  <SecondaryButton
                    label="Change photo"
                    onPress={() => {
                      void pickAvatar();
                    }}
                    loading={picking}
                    disabled={picking || saving}
                    fullWidth={false}
                    icon={<Camera size={17} color={colors.textPrimary} />}
                  />
                  {avatarUri ? (
                    <Pressable
                      onPress={removeAvatar}
                      disabled={saving}
                      accessibilityRole="button"
                      accessibilityLabel="Remove profile photo"
                      hitSlop={8}
                      style={({ pressed }) => [
                        styles.removeAction,
                        {
                          opacity: pressed ? 0.7 : 1,
                          gap: spacing.xxs,
                        },
                      ]}
                    >
                      <Trash2 size={15} color={colors.danger} />
                      <Text
                        style={[
                          typography.captionStrong,
                          { color: colors.danger },
                        ]}
                      >
                        Remove photo
                      </Text>
                    </Pressable>
                  ) : (
                    <Text
                      style={[
                        typography.caption,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Your initials will be shown.
                    </Text>
                  )}
                </View>
              </View>
            </FormField>

            <Controller
              control={control}
              name="name"
              render={({ field, fieldState }) => (
                <CustomInput
                  label="Full name"
                  placeholder="Riya Kapoor"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  editable={!saving}
                  leftAccessory={
                    <User
                      size={18}
                      color={colors.textMuted}
                      style={styles.fieldIcon}
                    />
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field, fieldState }) => (
                <CustomInput
                  label="Email address"
                  placeholder="you@example.com"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  editable={!saving}
                  leftAccessory={
                    <Mail
                      size={18}
                      color={colors.textMuted}
                      style={styles.fieldIcon}
                    />
                  }
                />
              )}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field, fieldState }) => (
                <CustomInput
                  label="Mobile number"
                  placeholder="+91 98765 43210"
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={fieldState.error?.message}
                  hint="10-digit Indian mobile number, with or without +91."
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  maxLength={18}
                  returnKeyType="next"
                  editable={!saving}
                  leftAccessory={
                    <Phone
                      size={18}
                      color={colors.textMuted}
                      style={styles.fieldIcon}
                    />
                  }
                />
              )}
            />

            <SecondaryButton
              label={locating ? 'Detecting location...' : 'Use current location'}
              loading={locating}
              disabled={saving || locating}
              icon={<LocateFixed size={15} color={colors.primary} />}
              onPress={() => {
                void handleUseDeviceLocation();
              }}
            />

            <View style={[styles.locationRow, { gap: spacing.sm }]}>
              <View style={styles.locationField}>
                <Controller
                  control={control}
                  name="city"
                  render={({ field, fieldState }) => (
                    <CustomInput
                      label="City"
                      placeholder="Mumbai"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      error={fieldState.error?.message}
                      autoCapitalize="words"
                      returnKeyType="next"
                      editable={!saving}
                      leftAccessory={
                        <MapPin
                          size={18}
                          color={colors.textMuted}
                          style={styles.fieldIcon}
                        />
                      }
                    />
                  )}
                />
              </View>
              <View style={styles.locationField}>
                <Controller
                  control={control}
                  name="state"
                  render={({ field, fieldState }) => (
                    <CustomInput
                      label="State"
                      placeholder="Maharashtra"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      error={fieldState.error?.message}
                      autoCapitalize="words"
                      returnKeyType="next"
                      editable={!saving}
                      leftAccessory={
                        <Building2
                          size={18}
                          color={colors.textMuted}
                          style={styles.fieldIcon}
                        />
                      }
                    />
                  )}
                />
              </View>
            </View>

            <FormField
              label="Bio"
              error={errors.bio?.message}
              hint={`${bioValue.length}/${LISTING_LIMITS.bioMax} characters`}
            >
              <Controller
                control={control}
                name="bio"
                render={({ field }) => (
                  <CustomInput
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="Share what you sell and how you like to work with buyers."
                    multiline
                    numberOfLines={4}
                    maxLength={LISTING_LIMITS.bioMax}
                    editable={!saving}
                    accessibilityLabel="Bio"
                  />
                )}
              />
            </FormField>
          </ScrollView>
        </Screen>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={discardOpen}
        title="Discard changes?"
        message="You have unsaved profile changes. Leave without saving?"
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        destructive
        onConfirm={handleDiscard}
        onClose={() => {
          repeatRef.current = null;
          setDiscardOpen(false);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: { borderTopWidth: StyleSheet.hairlineWidth },
  scrollContent: { width: '100%' },
  avatarRow: { flexDirection: 'row', alignItems: 'center' },
  avatarActions: { flex: 1 },
  removeAction: { flexDirection: 'row', alignItems: 'center' },
  fieldIcon: { marginRight: 10 },
  locationRow: { flexDirection: 'row', alignItems: 'flex-start' },
  locationField: { flex: 1 },
});
