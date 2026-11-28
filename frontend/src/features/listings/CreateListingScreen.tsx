import { zodResolver } from '@hookform/resolvers/zod';
import {
  router,
  useLocalSearchParams,
  usePreventRemove,
} from 'expo-router';
import { Check, PackageX } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppHeader } from '@/components/common/AppHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { Screen } from '@/components/common/Screen';
import { SecondaryButton } from '@/components/common/SecondaryButton';
import { findLocation } from '@/constants/locations';
import {
  listingFormSchema,
  toCreateListingInput,
  type ListingFormInput,
  type ListingFormOutput,
} from '@/features/listings/listingSchemas';
import {
  StepProgress,
  type ListingStep,
} from '@/features/listings/StepProgress';
import { InfoStep } from '@/features/listings/steps/InfoStep';
import { LocationStep } from '@/features/listings/steps/LocationStep';
import { PhotosStep } from '@/features/listings/steps/PhotosStep';
import { PreviewStep } from '@/features/listings/steps/PreviewStep';
import { PricingStep } from '@/features/listings/steps/PricingStep';
import {
  useCreateListingMutation,
  useUpdateListingMutation,
} from '@/hooks/mutations/useListingMutations';
import { useAuthStore } from '@/store/authStore';
import { useMyListingsQuery } from '@/hooks';
import { usePreferencesStore } from '@/store/preferencesStore';
import { useTheme } from '@/theme';
import type { Product } from '@/types';
import { getErrorMessage } from '@/utils/errors';

const STEPS = [
  { id: 'photos', label: 'Photos' },
  { id: 'info', label: 'Info' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'location', label: 'Location' },
  { id: 'preview', label: 'Preview' },
] as const satisfies readonly ListingStep[];

type StepId = (typeof STEPS)[number]['id'];

const STEP_FIELDS: Record<StepId, (keyof ListingFormInput)[]> = {
  photos: ['images'],
  info: ['title', 'description', 'category', 'brand', 'condition'],
  pricing: ['price', 'originalPrice'],
  location: ['city', 'state'],
  preview: [],
};

function toPreviewProduct(values: ListingFormOutput): Product {
  return {
    id: 'preview',
    title: values.title,
    description: values.description,
    price: values.price,
    originalPrice: values.originalPrice,
    category: values.category,
    brand: values.brand,
    condition: values.condition,
    images: values.images,
    location: { city: values.city, state: values.state },
    postedAt: new Date().toISOString(),
    views: 0,
    sellerId: 'me',
    status: 'active',
    isFeatured: false,
    specs: [],
  };
}

export function CreateListingScreen() {
  const { colors, layout, radii, spacing, typography } = useTheme();
  const params = useLocalSearchParams<{ editId?: string }>();
  const editId = params.editId;
  const listingsQuery = useMyListingsQuery();
  const editListing = useMemo(
    () =>
      editId
        ? listingsQuery.data?.find((listing) => listing.id === editId)
        : undefined,
    [editId, listingsQuery.data],
  );

  const preferredCity = usePreferencesStore((state) => state.city);
  const user = useAuthStore((state) => state.user);
  const profileCity = user?.city ?? '';

  const defaultLocation = useMemo(() => {
    if (editListing) return editListing.location;
    return findLocation(preferredCity || profileCity);
  }, [editListing, preferredCity, profileCity]);

  const defaultValues = useMemo<ListingFormInput>(
    () => ({
      title: editListing?.title ?? '',
      description: editListing?.description ?? '',
      category: editListing?.category ?? '',
      brand: editListing?.brand ?? '',
      condition: editListing?.condition ?? '',
      price: editListing ? String(editListing.price) : '',
      originalPrice: editListing?.originalPrice
        ? String(editListing.originalPrice)
        : '',
      images: editListing?.images ?? [],
      city: defaultLocation.city,
      state: defaultLocation.state,
    }),
    [defaultLocation, editListing],
  );

  const form = useForm<ListingFormInput, unknown, ListingFormOutput>({
    resolver: zodResolver(listingFormSchema),
    defaultValues,
    mode: 'onTouched',
  });
  const {
    control,
    formState: { isDirty },
    getFieldState,
    getValues,
    reset,
    trigger,
  } = form;
  const hydratedEditIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!editId || !editListing || hydratedEditIdRef.current === editListing.id) {
      return;
    }
    hydratedEditIdRef.current = editListing.id;
    reset({
      title: editListing.title,
      description: editListing.description,
      category: editListing.category,
      brand: editListing.brand,
      condition: editListing.condition,
      price: String(editListing.price),
      originalPrice: editListing.originalPrice ? String(editListing.originalPrice) : '',
      images: editListing.images,
      city: editListing.location.city,
      state: editListing.location.state,
    });
  }, [editId, editListing, reset]);

  const createMutation = useCreateListingMutation();
  const updateMutation = useUpdateListingMutation();
  const publishing = createMutation.isPending || updateMutation.isPending;

  const [stepIndex, setStepIndex] = useState(0);
  const [exitDialogVisible, setExitDialogVisible] = useState(false);
  const [pendingRepeat, setPendingRepeat] = useState<(() => void) | null>(null);
  const [publishedProduct, setPublishedProduct] = useState<Product | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  const hasUnsavedChanges = isDirty && !publishedProduct;

  const disablePrevention = usePreventRemove(
    hasUnsavedChanges,
    ({ repeat }) => {
      setPendingRepeat(() => repeat);
      setExitDialogVisible(true);
    },
  );

  const leave = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, []);

  const handleClose = useCallback(() => {
    if (hasUnsavedChanges) {
      setExitDialogVisible(true);
      return;
    }
    leave();
  }, [hasUnsavedChanges, leave]);

  const handleBack = useCallback(() => {
    if (stepIndex > 0) {
      setStepIndex((index) => index - 1);
      return;
    }
    handleClose();
  }, [handleClose, stepIndex]);

  const handleConfirmExit = useCallback(() => {
    const repeat = pendingRepeat;
    setPendingRepeat(null);
    setExitDialogVisible(false);
    if (repeat) {
      repeat();
      return;
    }
    disablePrevention();
    leave();
  }, [disablePrevention, leave, pendingRepeat]);

  const handleCancelExit = useCallback(() => {
    setExitDialogVisible(false);
    setPendingRepeat(null);
  }, []);

  const currentStep = STEPS[stepIndex] ?? STEPS[0];
  const isLastStep = stepIndex === STEPS.length - 1;
  const values = useWatch({ control });
  const parsedValues = listingFormSchema.safeParse(values);
  const previewProduct = parsedValues.success
    ? toPreviewProduct(parsedValues.data)
    : null;

  const handleNext = useCallback(() => {
    const fields = STEP_FIELDS[currentStep.id];
    void trigger(fields, { shouldFocus: true }).then((valid) => {
      if (!valid) return;
      setStepIndex((index) => Math.min(index + 1, STEPS.length - 1));
    });
  }, [currentStep.id, trigger]);

  const handlePublish = useCallback(() => {
    setPublishError(null);
    void trigger().then((valid) => {
      if (!valid) {
        const firstInvalid = STEPS.findIndex((step) =>
          STEP_FIELDS[step.id].some(
            (name) => getFieldState(name).invalid,
          ),
        );
        if (firstInvalid >= 0) setStepIndex(firstInvalid);
        return;
      }

      const parsed = listingFormSchema.safeParse(getValues());
      if (!parsed.success) {
        setPublishError('Please review the highlighted fields.');
        return;
      }

      const input = toCreateListingInput(parsed.data, editListing?.specs);
      if (editListing) {
        updateMutation.mutate(
          { id: editListing.id, patch: input },
          {
            onSuccess: (product) => setPublishedProduct(product),
            onError: (error) => setPublishError(getErrorMessage(error)),
          },
        );
        return;
      }

      createMutation.mutate(input, {
        onSuccess: (product) => setPublishedProduct(product),
        onError: (error) => setPublishError(getErrorMessage(error)),
      });
    });
  }, [
    createMutation,
    editListing,
    getFieldState,
    getValues,
    trigger,
    updateMutation,
  ]);

  if (publishedProduct) {
    return (
      <Screen
        scroll
        edges={['top', 'bottom', 'left', 'right']}
        contentContainerStyle={[
          styles.success,
          { paddingHorizontal: layout.gutter, gap: spacing.md },
        ]}
      >
        <View
          style={[
            styles.successIcon,
            {
              backgroundColor: colors.successSoft,
              borderRadius: radii.full,
            },
          ]}
        >
          <Check size={36} color={colors.success} strokeWidth={2.6} />
        </View>
        <Text
          style={[
            typography.h1,
            { color: colors.textPrimary, textAlign: 'center' },
          ]}
        >
          {editListing ? 'Listing updated' : 'Listing published'}
        </Text>
        <Text
          style={[
            typography.body,
            { color: colors.textSecondary, textAlign: 'center' },
          ]}
        >
          {editListing
            ? 'Your changes have been saved.'
            : `${publishedProduct.title} is now live on ReSell.`}
        </Text>
        <View style={{ width: '100%', gap: spacing.sm, marginTop: spacing.md }}>
          <PrimaryButton
            label="View Listing"
            onPress={() => {
              router.replace({
                pathname: '/product/[id]',
                params: { id: publishedProduct.id },
              });
            }}
          />
          <SecondaryButton
            label="Go Home"
            onPress={() => router.replace('/')}
          />
        </View>
      </Screen>
    );
  }

  if (editId && !editListing) {
    if (listingsQuery.isPending) {
      return (
        <Screen>
          <AppHeader variant="back" title="Edit listing" onBack={handleClose} />
          <LoadingSkeleton variant="detail" />
        </Screen>
      );
    }

    return (
      <Screen>
        <AppHeader variant="back" title="Edit listing" onBack={handleClose} />
        <EmptyState
          icon={PackageX}
          title="Listing not found"
          description="This listing may have been removed or the link is incomplete."
          actionLabel="Go home"
          onAction={() => router.replace('/')}
        />
      </Screen>
    );
  }

  return (
    <FormProvider {...form}>
      <Screen
        padded={false}
        edges={['top', 'bottom', 'left', 'right']}
        footer={
          <View
            style={[
              styles.footer,
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.footerInner,
                {
                  maxWidth: layout.maxContentWidth,
                  paddingHorizontal: layout.gutter,
                  paddingVertical: spacing.sm,
                  gap: spacing.sm,
                },
              ]}
            >
              <View style={styles.footerButton}>
                <SecondaryButton
                  label={stepIndex === 0 ? 'Cancel' : 'Back'}
                  onPress={handleBack}
                />
              </View>
              {!isLastStep ? (
                <View style={styles.footerButton}>
                  <PrimaryButton label="Next" onPress={handleNext} />
                </View>
              ) : null}
            </View>
          </View>
        }
      >
        <AppHeader
          variant="back"
          title={editListing ? 'Edit listing' : 'Create listing'}
          subtitle={
            editListing ? editListing.title : 'Sell something you no longer need'
          }
          onBack={handleClose}
        />
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: layout.gutter,
              paddingTop: spacing.md,
              paddingBottom: spacing.xl,
              gap: spacing.lg,
              maxWidth: layout.maxContentWidth,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <StepProgress steps={STEPS} currentStep={stepIndex} />

          {currentStep.id === 'photos' ? <PhotosStep /> : null}
          {currentStep.id === 'info' ? <InfoStep /> : null}
          {currentStep.id === 'pricing' ? <PricingStep /> : null}
          {currentStep.id === 'location' ? <LocationStep /> : null}
          {currentStep.id === 'preview' ? (
            <PreviewStep
              product={previewProduct}
              onPublish={handlePublish}
              publishing={publishing}
              publishError={publishError}
              isEdit={Boolean(editListing)}
            />
          ) : null}
        </ScrollView>
      </Screen>

      <ConfirmDialog
        visible={exitDialogVisible}
        title="Discard changes?"
        message="Your listing draft will be lost if you leave now."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        destructive
        onConfirm={handleConfirmExit}
        onClose={handleCancelExit}
      />
    </FormProvider>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, width: '100%' },
  scrollContent: {
    width: '100%',
    alignSelf: 'center',
  },
  footer: { borderTopWidth: StyleSheet.hairlineWidth, width: '100%' },
  footerInner: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerButton: { flex: 1 },
  success: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
