
// useStudioEditor.ts 
import { useCallback, useMemo, useState } from "react";
import { mapStudioToEditorModel, toRoomsForSave } from "../editor/editorModel";
import type { EditorRoom, EditorStudio } from "../editor/editorModel";
import type { LengthDisplayUnit } from "../planReader/lengthParsing";
import type { StudioDocument } from "../types/studioApi.types";
import type { AdditionalCharge, LightingMode,  StudioStatus, WallLabel } from "../types/studio.types";
import { notifyStudioError, notifyStudioSuccess } from "../utils/studioNotifications";
import { useSetPriceLock, useStudioSettings, useUpdateStudio, useUploadPriceList } from "./useStudioApi";
import { DEFAULT_STAFF_ADJUSTMENT_LIMITS, PROJECT_ADJUSTMENT_BOUNDS } from "../types/studioEnums";
import { isPriceManagerRole } from "../utils/studioRoles";
import { useStudioRateConfiguration } from "../integration/rateConfiguration";
import { collectSavedPrices, createRateResolver, priceStudio } from "../pricing/studioPricing";
import type { StudioRateForSave } from "../types/studioApi.types";
import type { PricingSettings } from "../types/studio.types";
import useGetRole from "../../../../Hooks/useGetRole";

/** What is picked in the 3D view and edited in the Design panel. */
export type EditorSelection =
  | { kind: "wall"; wallLabel: WallLabel }
  | { kind: "floor" }
  | { kind: "ceiling" }
  | { kind: "opening"; openingKey: string }
  | { kind: "furniture"; clientKey: string }
  | { kind: "decor"; clientKey: string }
  | { kind: "light"; clientKey: string }
  | { kind: "electricalPoint"; clientKey: string }
  | null;

/** orbit = 3D dollhouse, plan = top view, eyeLevel = standing in the room, panorama = 360° look-around that turns slowly. */
export type ViewMode = "orbit" | "plan" | "eyeLevel" | "panorama";

/**
 * The 3D viewer's editing state: a draft copy of the studio, what is focused and picked, and saving with the
 * version check. Edits stay in the draft until "Save"; the server copy is reloaded only when there are no unsaved edits.
 */
// export const useStudioEditor = (organizationId: string, studio: StudioDocument | undefined) => {
export const useStudioEditor = (organizationId: string, studio: StudioDocument | undefined, options: { materialOnly?: boolean } = {}) => {
  const updateStudioMutation = useUpdateStudio(organizationId, studio?._id ?? "");
  const priceLockMutation = useSetPriceLock(organizationId, studio?._id ?? "");
  const priceListMutation = useUploadPriceList(organizationId, studio?._id ?? "");
  const rateConfiguration = useStudioRateConfiguration(organizationId);
  const settingsQuery = useStudioSettings(organizationId);
  const { role } = useGetRole();
  /** Owner (CEO) and CTO change rates and percentages; staff only adjust the project within the settings' limits. */
  const canManagePrices = isPriceManagerRole(role);
  const adjustmentLimits = canManagePrices ? PROJECT_ADJUSTMENT_BOUNDS : settingsQuery.data?.staffAdjustmentLimits ?? DEFAULT_STAFF_ADJUSTMENT_LIMITS;
  const [draft, setDraft] = useState<EditorStudio | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [focusedRoomKey, setFocusedRoomKey] = useState<string | null>(null);
  const [selection, setSelection] = useState<EditorSelection>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("orbit");
  const [displayUnit, setDisplayUnit] = useState<LengthDisplayUnit>("feetInches");

  // Take the server copy when there is no draft yet, or when it changed and nothing is waiting to be saved.
  if (studio && (!draft || draft.studioId !== studio._id || (!isDirty && draft.version !== studio.version))) {
    const freshDraft = mapStudioToEditorModel(studio);
    setDraft(freshDraft);
    if (focusedRoomKey && !freshDraft.rooms.some((room) => room.clientKey === focusedRoomKey)) {
      setFocusedRoomKey(null);
      setSelection(null);
    }
  }

  // Live pricing: every edit re-prices the draft the same way the backend will on save.
  const savedPrices = useMemo(() => collectSavedPrices(studio?.rooms ?? []), [studio]);
  const pricing = useMemo(() => {
    if (!draft) return null;
    return priceStudio(draft.rooms, {
      // resolveRate: createRateResolver(draft.studioRates, rateConfiguration.items),
      resolveRate: createRateResolver(draft.studioRates, rateConfiguration.items, { materialOnly: options.materialOnly }),

      settings: draft.pricingSettings,
      // isLocked: draft.priceLock.isLocked,
      // labourCost: draft.labourCost,
      isLocked: options.materialOnly ? false : draft.priceLock.isLocked,
      savedPrices,
    },
        draft.additionalCharges ?? []   // ← new third argument

  
  );
  }, [draft, rateConfiguration.items, savedPrices, options.materialOnly]);
  /** Rates changed since the last save (a new studio rate or Rate Configuration price), even with no design edits. */
  const hasPriceChanges = Boolean(pricing && studio && Math.abs(pricing.quote.grandTotal - studio.totals.grandTotal) >= 0.01);

  const focusedRoom = draft && focusedRoomKey ? draft.rooms.find((room) => room.clientKey === focusedRoomKey) ?? null : null;

  const focusRoom = useCallback((roomKey: string | null) => {
    setFocusedRoomKey(roomKey);
    setSelection(null);
    if (roomKey === null) setViewMode((currentMode) => (currentMode === "eyeLevel" || currentMode === "panorama" ? "orbit" : currentMode));
  }, []);

  /** Changes one room through a pure function from editor/editorModel.ts. */
  const updateRoom = useCallback((roomKey: string, changeRoom: (room: EditorRoom) => EditorRoom) => {
    setDraft((currentDraft) =>
      currentDraft ? { ...currentDraft, rooms: currentDraft.rooms.map((room) => (room.clientKey === roomKey ? changeRoom(room) : room)) } : currentDraft
    );
    setIsDirty(true);
  }, []);

  const setQuoteName = useCallback((quoteName: string) => {
    const trimmedName = quoteName.trim().slice(0, 200);
    if (!trimmedName) return;
    setDraft((currentDraft) => (currentDraft ? { ...currentDraft, quoteName: trimmedName } : currentDraft));
    setIsDirty(true);
  }, []);

  const setStatus = useCallback((status: StudioStatus) => {
    setDraft((currentDraft) => (currentDraft ? { ...currentDraft, status } : currentDraft));
    setIsDirty(true);
  }, []);

  const setShadowCastingLightLimit = useCallback((shadowCastingLightLimit: number) => {
    setDraft((currentDraft) => (currentDraft ? { ...currentDraft, viewerSettings: { ...currentDraft.viewerSettings, shadowCastingLightLimit: Math.max(0, Math.min(10, Math.round(shadowCastingLightLimit))) } } : currentDraft));
    setIsDirty(true);
  }, []);

  /** Sets the studio's starting lighting mode and applies it to every room. */
  const setDefaultLightingMode = useCallback((defaultLightingMode: LightingMode) => {
    setDraft((currentDraft) =>
      currentDraft ? { ...currentDraft, viewerSettings: { ...currentDraft.viewerSettings, defaultLightingMode }, rooms: currentDraft.rooms.map((room) => ({ ...room, lightingMode: defaultLightingMode })) } : currentDraft
    );
    setIsDirty(true);
  }, []);

  const changeViewMode = useCallback(
    (mode: ViewMode) => {
      setViewMode(mode);
      // Standing inside needs a room: start with the first room when the whole floor is showing.
      if ((mode === "eyeLevel" || mode === "panorama") && !focusedRoomKey && draft && draft.rooms.length > 0) setFocusedRoomKey(draft.rooms[0].clientKey);
    },
    [draft, focusedRoomKey]
  );

  /** Sets the studio's own rate for a key (null removes it, so the Rate Configuration or sample rate applies again). */
  const setStudioRate = useCallback((rateKey: string, studioRate: Omit<StudioRateForSave, "rateKey"> | null) => {
    if (!canManagePrices) return;
    setDraft((currentDraft) => {
      if (!currentDraft) return currentDraft;
      const others = currentDraft.studioRates.filter((existing) => existing.rateKey !== rateKey);
      const previous = currentDraft.studioRates.find((existing) => existing.rateKey === rateKey);
      return { ...currentDraft, studioRates: studioRate ? [...others, { ...studioRate, ...(previous?._id ? { _id: previous._id } : {}), rateKey }] : others };
    });
    setIsDirty(true);
  }, [canManagePrices]);

  const setPricingSetting = useCallback((settingName: keyof PricingSettings, settingValue: number) => {
    if (!Number.isFinite(settingValue)) return;
    if (settingName === "projectAdjustmentPercentage") {
      if (settingValue < adjustmentLimits.minimumPercentage || settingValue > adjustmentLimits.maximumPercentage) {
        notifyStudioError(new Error(`The project can be adjusted from ${adjustmentLimits.minimumPercentage}% to +${adjustmentLimits.maximumPercentage}%${canManagePrices ? "" : ". Ask the owner or CTO for more"}.`), "Adjustment out of range");
        return;
      }
    } else if (!canManagePrices || settingValue < 0 || settingValue > (settingName === "gstPercentage" ? 100 : 500)) return;
    setDraft((currentDraft) => (currentDraft ? { ...currentDraft, pricingSettings: { ...currentDraft.pricingSettings, [settingName]: settingValue } } : currentDraft));
    setIsDirty(true);
  }, [adjustmentLimits, canManagePrices]);

  const setPriceLock = useCallback(
    (isLocked: boolean) => {
      if (!draft) return;
      if (isDirty) {
        notifyStudioError(new Error("Save your changes first, so the locked prices are the ones you see."), "Unsaved changes");
        return;
      }
      priceLockMutation.mutate(
        { version: draft.version, isLocked },
        {
          onSuccess: (savedStudio) => {
            setDraft(mapStudioToEditorModel(savedStudio));
            notifyStudioSuccess(isLocked ? "Prices locked" : "Prices unlocked", isLocked ? "Saved prices stay as they are; quantities still follow the design." : "Rates apply again from the studio rates and the Rate Configuration.");
          },
          onError: (lockError) => notifyStudioError(lockError, "Could not change the price lock"),
        }
      );
    },
    [draft, isDirty, priceLockMutation]
  );

  /** Saves a vendor price list file and the rates matched from it (unsaved edits must be saved first). */
  const applyPriceList = useCallback(
    (file: File, rowCount: number, studioRates: StudioRateForSave[]) => {
      if (!draft) return;
      if (isDirty) {
        notifyStudioError(new Error("Save your changes first, then apply the price list."), "Unsaved changes");
        return;
      }
      priceListMutation.mutate(
        { file, version: draft.version, rowCount, studioRates },
        {
          onSuccess: (savedStudio) => {
            setDraft(mapStudioToEditorModel(savedStudio));
            notifyStudioSuccess("Price list applied", `${studioRates.length} rates updated. Save the studio to re-price every line with them.`);
          },
          onError: (uploadError) => notifyStudioError(uploadError, "Could not save the price list"),
        }
      );
    },
    [draft, isDirty, priceListMutation]
  );

  // const setLabourCost = useCallback((labourCost: StudioLabourCosts[]) => {
  //   setDraft((currentDraft) => (currentDraft ? { ...currentDraft, labourCost } : currentDraft));
  //   setIsDirty(true);
  // }, []);



    const setCarpenterRate = useCallback((categoryId: string | null, categoryName: string | null, ratePerSquareFoot: number) => {
    setDraft((currentDraft) => currentDraft ? {
      ...currentDraft,
      rooms: currentDraft.rooms.map((room) => ({
        ...room,
        furniture: room.furniture.map((item) => ({ ...item, labourCategoryId: categoryId, labourCategoryName: categoryName, labourRatePerSquareFoot: ratePerSquareFoot })),
      })),
    } : currentDraft);
    setIsDirty(true);
  }, []);

  const setAdditionalCharges = useCallback((additionalCharges: AdditionalCharge[]) => {
  setDraft((currentDraft) => (currentDraft ? { ...currentDraft, additionalCharges } : currentDraft));
  setIsDirty(true);
}, []);

  const canSave = isDirty || hasPriceChanges;

  const save = useCallback(() => {
    if (!draft || !pricing || !canSave || updateStudioMutation.isPending) return;
    updateStudioMutation.mutate(
      {
        version: draft.version,
        quoteName: draft.quoteName,
        status: draft.status,
        viewerSettings: draft.viewerSettings,
        ...(draft.priceLock.isLocked ? {} : { pricingSettings: draft.pricingSettings, studioRates: draft.studioRates }),
        rooms: toRoomsForSave(pricing.rooms),
        // labourCost: pricing.quote.labourRows,
            additionalCharges: draft.additionalCharges,   // ← add this
      },
      {
        onSuccess: (savedStudio) => {
          setDraft(mapStudioToEditorModel(savedStudio));
          setIsDirty(false);
          // New items get their real ids on save, so a selected new item is let go.
          setSelection((currentSelection) => {
            if (!currentSelection) return currentSelection;
            const selectedKey = currentSelection.kind === "opening" ? currentSelection.openingKey : "clientKey" in currentSelection ? currentSelection.clientKey : "";
            return selectedKey.startsWith("new-") ? null : currentSelection;
          });
          notifyStudioSuccess("Saved", "Studio saved successfully");
        },
        onError: (saveError) => notifyStudioError(saveError, "Failed to save the studio"),
      }
    );
  }, [draft, pricing, canSave, updateStudioMutation]);

  /** Drops unsaved edits and goes back to the server copy (used after a 409, or by "Discard changes"). */
  const discardChanges = useCallback(() => {
    if (studio) setDraft(mapStudioToEditorModel(studio));
    setIsDirty(false);
    setSelection(null);
  }, [studio]);

  return {
    organizationId,
    shadowCastingLightLimit: draft?.viewerSettings.shadowCastingLightLimit ?? 4,
    setShadowCastingLightLimit,
    setDefaultLightingMode,
    draft,
    isDirty,
        pricing,
    canSave,
    // setLabourCost,
    setCarpenterRate,
    setAdditionalCharges,
    hasPriceChanges,
    quote: pricing?.quote ?? null,
    canManagePrices,
    adjustmentLimits,
    studioSettings: settingsQuery.data ?? null,
    rateConfigurationItems: rateConfiguration.items,
    setStudioRate,
    setPricingSetting,
    setPriceLock,
    isChangingPriceLock: priceLockMutation.isPending,
    applyPriceList,
    isApplyingPriceList: priceListMutation.isPending,
    isSaving: updateStudioMutation.isPending,
    hasVersionConflict: updateStudioMutation.error?.isVersionConflict ?? false,
    focusedRoomKey,
    focusedRoom,
    selection,
    viewMode,
    displayUnit,
    focusRoom,
    setSelection,
    changeViewMode,
    setDisplayUnit,
    updateRoom,
    setQuoteName,
    setStatus,
    save,
    discardChanges,
  };
};

export type StudioEditor = ReturnType<typeof useStudioEditor>;
