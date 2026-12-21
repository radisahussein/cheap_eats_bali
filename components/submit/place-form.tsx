"use client";

import { LoaderCircle, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { type FormEvent, type Ref, useEffect, useRef, useState } from "react";
import { MiniMap } from "@/components/place/mini-map";
import { buttonStyles } from "@/components/ui/styles";
import { useRouter } from "@/i18n/navigation";
import { updatePlace } from "@/lib/actions/admin";
import { submitPlace } from "@/lib/actions/places";
import { track } from "@/lib/analytics-events";
import { MAX_PHOTOS } from "@/lib/constants";
import { type LatLng, nearestArea } from "@/lib/geo";
import {
  failedFields,
  placeSchema,
  submitPlaceSchema,
} from "@/lib/validations/place";
import { FieldError, FieldHint, notesOf } from "./field";
import { PhotoField, type PhotoItem } from "./photo-field";
import {
  type ChangeAnswer,
  PlaceFields,
  type PlaceValues,
} from "./place-fields";

const EMPTY: PlaceValues = {
  name: "",
  category: null,
  area: "",
  priceRange: null,
  priceNotes: "",
  cuisineTags: [],
  description: "",
};

interface Edit {
  id: string;
  values: PlaceValues;
}

/** The person's answers and photos, with a warning before the page closes on unsent ones. */
function useDraft(start: PlaceValues, point: LatLng) {
  const [values, setValues] = useState<PlaceValues>(start);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [sent, setSent] = useState(false);
  const dirty =
    !sent &&
    (JSON.stringify(values) !== JSON.stringify(start) || photos.length > 0);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const set: ChangeAnswer = (key, value) =>
    setValues((all) => ({ ...all, [key]: value }));
  // Until the person picks an area it follows the pin, so Change point moves it too.
  const answers = { ...values, area: values.area || nearestArea(point) };
  return { answers, set, photos, setPhotos, markSent: () => setSent(true) };
}

/** Messages by field. One goes as soon as its answer is valid; after a failed send, the summary takes focus. */
function useProblems() {
  const t = useTranslations("submit");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [network, setNetwork] = useState(false);
  const summary = useRef<HTMLDivElement>(null);
  function fail(fields: string[], networkFailed = false) {
    setErrors(
      Object.fromEntries(fields.map((field) => [field, t(`errors.${field}`)])),
    );
    setNetwork(networkFailed);
    // The summary mounts in this render, so focus waits for the next frame.
    requestAnimationFrame(() => summary.current?.focus());
  }
  const recheck: ChangeAnswer = (key, value) => {
    if (errors[key] && placeSchema.shape[key].safeParse(value).success)
      setErrors(({ [key]: _, ...rest }) => rest);
  };
  const flag = (field: string, message: string) =>
    setErrors((all) => ({ ...all, [field]: message }));
  return { errors, network, summary, fail, recheck, flag };
}

/** Checks the draft with the schema the server uses, sends it and opens the new or edited place. */
function useSend(
  point: LatLng,
  edit: Edit | undefined,
  draft: ReturnType<typeof useDraft>,
  problems: ReturnType<typeof useProblems>,
) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const { answers, photos } = draft;
    const parsed = submitPlaceSchema.safeParse({
      ...answers,
      ...point,
      photos: photos.flatMap((item) => (item.photo ? [item.photo] : [])),
    });
    const fields = [
      ...(parsed.success ? [] : failedFields(parsed.error)),
      ...(photos.every((item) => item.status === "done") ? [] : ["photos"]),
    ];
    if (!parsed.success || fields.length > 0) return problems.fail(fields);
    setSending(true);
    try {
      const result = edit
        ? await updatePlace({ ...parsed.data, id: edit.id })
        : await submitPlace(parsed.data);
      if (result.success) {
        // Stays busy while the next page loads, so a second press sends nothing.
        draft.markSent();
        if (!edit) track("place_submitted");
        return router.push(
          edit
            ? `/admin?q=${encodeURIComponent(parsed.data.name)}&saved=1`
            : `/places/${result.data.id}?added=1`,
        );
      }
      problems.fail(result.fields ?? [], !result.fields);
    } catch {
      problems.fail([], true);
    }
    setSending(false);
  }
  return { sending, submit };
}

interface PlaceFormProps {
  point: LatLng;
  tileUrl: string;
  attribution: string;
  photosEnabled: boolean;
  onChangePoint: () => void;
  edit?: Edit;
}

/**
 * Step 2: the details. Validated on submit with the same schema the server uses; the person's input is kept on every failure.
 * With `edit`, an admin corrects an existing place: it starts filled in, saves over it and leaves the photos alone.
 */
export function PlaceForm(props: PlaceFormProps) {
  const { point, edit } = props;
  const t = useTranslations("submit");
  const draft = useDraft(edit?.values ?? EMPTY, point);
  const problems = useProblems();
  const send = useSend(point, edit, draft, problems);
  const change: ChangeAnswer = (key, value) => {
    draft.set(key, value);
    problems.recheck(key, value);
  };
  return (
    <form
      onSubmit={send.submit}
      noValidate
      className="mx-auto w-full max-w-[640px] px-4 pb-32 lg:px-0 lg:pb-16"
    >
      <ChosenSpot {...props} />
      <ErrorSummary
        summaryRef={problems.summary}
        errors={problems.errors}
        network={problems.network}
      />
      <PlaceFields
        answers={draft.answers}
        errors={problems.errors}
        onChange={change}
      />
      {props.photosEnabled && !edit && (
        <PhotosFieldset
          items={draft.photos}
          onChange={draft.setPhotos}
          onInvalid={() => problems.flag("photos", t("errors.photoInvalid"))}
          error={problems.errors.photos}
        />
      )}
      <SubmitBar sending={send.sending} edit={Boolean(edit)} />
    </form>
  );
}

/** The spot from step 1 on a small map, with the way back to move it. */
function ChosenSpot({
  point,
  tileUrl,
  attribution,
  onChangePoint,
}: PlaceFormProps) {
  const t = useTranslations("submit");
  return (
    <>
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
    </>
  );
}

/** Links to each field at fault, or says the request did not get through. */
function ErrorSummary({
  summaryRef,
  errors,
  network,
}: {
  summaryRef: Ref<HTMLDivElement>;
  errors: Record<string, string>;
  network: boolean;
}) {
  const t = useTranslations("submit");
  const failed = Object.entries(errors);
  return (
    <div
      ref={summaryRef}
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
  );
}

function PhotosFieldset({
  error,
  ...photos
}: React.ComponentProps<typeof PhotoField> & { error?: string }) {
  const t = useTranslations("submit");
  return (
    <fieldset
      id="field-photos"
      className="mt-5"
      aria-describedby={notesOf("field-photos")}
    >
      <legend className="mb-2 text-sm font-medium">{t("photos")}</legend>
      <FieldHint
        id="field-photos"
        hint={t("photosHint", { max: MAX_PHOTOS })}
      />
      <PhotoField {...photos} />
      <FieldError id="field-photos" error={error} />
    </fieldset>
  );
}

/** Stays at the bottom of the phone's screen, under the form on desktops. */
function SubmitBar({ sending, edit }: { sending: boolean; edit: boolean }) {
  const t = useTranslations("submit");
  return (
    <div className="fixed inset-x-0 bottom-0 z-[1100] border-t border-line bg-surface px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0">
      <button
        type="submit"
        aria-busy={sending}
        className={`${buttonStyles.primary} w-full lg:w-auto`}
      >
        {sending && (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        )}
        {sending ? t("submitting") : edit ? t("save") : t("submit")}
      </button>
    </div>
  );
}
