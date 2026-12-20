"use client";

import { LoaderCircle, MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { MiniMap } from "@/components/place/mini-map";
import { usePlaceText } from "@/components/place/use-place-text";
import { buttonStyles } from "@/components/ui/styles";
import { ToggleChip } from "@/components/ui/toggle-chip";
import { submitPlace } from "@/lib/actions/places";
import {
  AREAS,
  CATEGORIES,
  type Category,
  CUISINES,
  type Cuisine,
  MAX_PLACE_PHOTOS,
  PRICE_RANGES,
  type PriceRange,
} from "@/lib/constants";
import type { LatLng } from "@/lib/geo";
import { failedFields, submitPlaceSchema } from "@/lib/validations/place";
import { Field, FieldNotes, inputStyles } from "./field";
import { PhotoField, type PhotoItem } from "./photo-field";

const MAX_CUISINES = 5;

interface Values {
  name: string;
  category: Category | null;
  area: string;
  priceRange: PriceRange | null;
  priceNotes: string;
  cuisineTags: Cuisine[];
  description: string;
}

const EMPTY: Values = {
  name: "",
  category: null,
  area: "",
  priceRange: null,
  priceNotes: "",
  cuisineTags: [],
  description: "",
};

/** Step 2: the details. Validated on submit with the same schema the server uses; the person's input is kept on every failure. */
export function PlaceForm({
  point,
  tileUrl,
  attribution,
  photosEnabled,
  onChangePoint,
}: {
  point: LatLng;
  tileUrl: string;
  attribution: string;
  photosEnabled: boolean;
  onChangePoint: () => void;
}) {
  const t = useTranslations("submit");
  const text = usePlaceText();
  const router = useRouter();
  const [values, setValues] = useState<Values>(EMPTY);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [network, setNetwork] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  const dirty =
    !sent &&
    (JSON.stringify(values) !== JSON.stringify(EMPTY) || photos.length > 0);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((all) => ({ ...all, [key]: value }));

  function fail(fields: string[], networkFailed = false) {
    setErrors(
      Object.fromEntries(fields.map((field) => [field, t(`errors.${field}`)])),
    );
    setNetwork(networkFailed);
    // The summary mounts in this render, so focus waits for the next frame.
    requestAnimationFrame(() => summary.current?.focus());
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const parsed = submitPlaceSchema.safeParse({
      ...values,
      ...point,
      photos: photos.flatMap((item) => (item.photo ? [item.photo] : [])),
    });
    const fields = [
      ...(parsed.success ? [] : failedFields(parsed.error)),
      ...(photos.every((item) => item.status === "done") ? [] : ["photos"]),
    ];
    if (!parsed.success || fields.length > 0) return fail(fields);

    setSending(true);
    try {
      const result = await submitPlace(parsed.data);
      if (result.success) {
        setSent(true);
        router.push(`/places/${result.data.id}?added=1`);
        return;
      }
      fail(result.fields ?? [], !result.fields);
    } catch {
      fail([], true);
    }
    setSending(false);
  }

  const failed = Object.entries(errors);
  const req = t("required");
  return (
    <form
      onSubmit={submit}
      noValidate
      className="mx-auto w-full max-w-[640px] px-4 pb-32 lg:px-0 lg:pb-16"
    >
      <MiniMap
        lat={point.lat}
        lng={point.lng}
        priceRange="<20k"
        label={t("pinLabel")}
        tileUrl={tileUrl}
        attribution={attribution}
        className="mt-4 h-[120px]"
      />
      <button
        type="button"
        onClick={onChangePoint}
        className="mt-2 inline-flex h-11 items-center gap-2 text-base font-medium text-brand-text hover:underline"
      >
        <MapPin aria-hidden="true" className="size-5" />
        {t("changePoint")}
      </button>
      <div
        ref={summary}
        tabIndex={-1}
        role="alert"
        className="focus:outline-none"
      >
        {(failed.length > 0 || network) && (
          <div className="mt-4 rounded-lg bg-danger-tint p-4 text-sm text-danger">
            {network ? (
              <p>{t("networkError")}</p>
            ) : (
              <>
                <p className="font-semibold">{t("errorSummary")}</p>
                <ul className="mt-2 list-disc pl-5">
                  {failed.map(([field, message]) => (
                    <li key={field}>
                      <a
                        href={`#field-${field}`}
                        className="underline underline-offset-[3px]"
                      >
                        {message}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>

      <Field
        id="field-name"
        label={t("name")}
        required
        requiredText={req}
        error={errors.name}
      >
        <input
          id="field-name"
          value={values.name}
          onChange={(event) => set("name", event.target.value)}
          maxLength={100}
          autoComplete="off"
          aria-invalid={Boolean(errors.name)}
          aria-describedby="field-name-note"
          className={`${inputStyles} h-12`}
        />
      </Field>

      <ChipGroup
        id="field-category"
        legend={t("category")}
        required
        requiredText={req}
        error={errors.category}
      >
        {CATEGORIES.map((category) => (
          <ToggleChip
            key={category}
            pressed={values.category === category}
            onToggle={() => set("category", category)}
          >
            {text.category(category)}
          </ToggleChip>
        ))}
      </ChipGroup>

      <Field
        id="field-area"
        label={t("area")}
        required
        requiredText={req}
        error={errors.area}
      >
        <select
          id="field-area"
          value={values.area}
          onChange={(event) => set("area", event.target.value)}
          aria-invalid={Boolean(errors.area)}
          aria-describedby="field-area-note"
          className={`${inputStyles} h-12`}
        >
          <option value="">{t("chooseArea")}</option>
          {AREAS.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>
      </Field>

      <ChipGroup
        id="field-priceRange"
        legend={t("priceRange")}
        required
        requiredText={req}
        error={errors.priceRange}
      >
        {PRICE_RANGES.map((range) => (
          <ToggleChip
            key={range}
            pressed={values.priceRange === range}
            onToggle={() => set("priceRange", range)}
          >
            {text.priceFull(range)}
          </ToggleChip>
        ))}
      </ChipGroup>

      <Field
        id="field-priceNotes"
        label={t("priceNotes")}
        requiredText={req}
        hint={t("priceNotesHint")}
        error={errors.priceNotes}
      >
        <textarea
          id="field-priceNotes"
          value={values.priceNotes}
          onChange={(event) => set("priceNotes", event.target.value)}
          rows={4}
          placeholder={t("priceNotesPlaceholder")}
          aria-invalid={Boolean(errors.priceNotes)}
          aria-describedby="field-priceNotes-note"
          className={`${inputStyles} py-3`}
        />
      </Field>

      <ChipGroup
        id="field-cuisineTags"
        legend={t("cuisine")}
        hint={t("cuisineHint", { max: MAX_CUISINES })}
        error={errors.cuisineTags}
      >
        {CUISINES.map((cuisine) => (
          <ToggleChip
            key={cuisine}
            pressed={values.cuisineTags.includes(cuisine)}
            onToggle={() =>
              set(
                "cuisineTags",
                values.cuisineTags.includes(cuisine)
                  ? values.cuisineTags.filter((c) => c !== cuisine)
                  : values.cuisineTags.length < MAX_CUISINES
                    ? [...values.cuisineTags, cuisine]
                    : values.cuisineTags,
              )
            }
          >
            {text.cuisine(cuisine)}
          </ToggleChip>
        ))}
      </ChipGroup>

      <Field
        id="field-description"
        label={t("description")}
        required
        requiredText={req}
        hint={t("descriptionHint")}
        error={errors.description}
      >
        <textarea
          id="field-description"
          value={values.description}
          onChange={(event) => set("description", event.target.value)}
          rows={5}
          maxLength={1000}
          aria-invalid={Boolean(errors.description)}
          aria-describedby="field-description-note"
          className={`${inputStyles} py-3`}
        />
        <p className="mt-1 text-right text-sm text-muted tabular">
          {values.description.length}/1000
        </p>
      </Field>

      <fieldset
        id="field-photos"
        className="mt-5"
        aria-describedby="field-photos-note"
      >
        <legend className="mb-2 text-sm font-medium">{t("photos")}</legend>
        <PhotoField
          enabled={photosEnabled}
          items={photos}
          onChange={setPhotos}
          onInvalid={() =>
            setErrors((all) => ({ ...all, photos: t("errors.photoInvalid") }))
          }
        />
        <FieldNotes
          id="field-photos"
          hint={
            photosEnabled
              ? t("photosHint", { max: MAX_PLACE_PHOTOS })
              : undefined
          }
          error={errors.photos}
        />
      </fieldset>

      <div className="fixed inset-x-0 bottom-0 z-[1100] border-t border-line bg-surface px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0">
        <button
          type="submit"
          aria-busy={sending}
          className={`${buttonStyles.primary} w-full lg:w-auto`}
        >
          {sending && (
            <LoaderCircle aria-hidden="true" className="animate-spin" />
          )}
          {sending ? t("submitting") : t("submit")}
        </button>
      </div>
    </form>
  );
}

function ChipGroup({
  id,
  legend,
  required,
  requiredText,
  hint,
  error,
  children,
}: {
  id: string;
  legend: string;
  required?: boolean;
  requiredText?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <fieldset id={id} className="mt-5" aria-describedby={`${id}-note`}>
      <legend className="mb-2 text-sm font-medium">
        {legend}
        {required && (
          <>
            <span aria-hidden="true"> *</span>
            <span className="sr-only"> ({requiredText})</span>
          </>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
      <FieldNotes id={id} hint={hint} error={error} />
    </fieldset>
  );
}
