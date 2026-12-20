"use client";

import { useTranslations } from "next-intl";
import { usePlaceText } from "@/components/place/use-place-text";
import { ToggleChip } from "@/components/ui/toggle-chip";
import {
  AREAS,
  CATEGORIES,
  type Category,
  CUISINES,
  type Cuisine,
  PRICE_RANGES,
  type PriceRange,
} from "@/lib/constants";
import { ChipGroup } from "./chip-group";
import { CharCount, Field, inputStyles, notesOf } from "./field";

const MAX_CUISINES = 5;
const MAX_DESCRIPTION = 1000;

export interface PlaceValues {
  name: string;
  category: Category | null;
  area: string;
  priceRange: PriceRange | null;
  priceNotes: string;
  cuisineTags: Cuisine[];
  description: string;
}

export type ChangeAnswer = <K extends keyof PlaceValues>(
  key: K,
  value: PlaceValues[K],
) => void;

interface AnswerProps {
  answers: PlaceValues;
  errors: Record<string, string>;
  onChange: ChangeAnswer;
}

/** Every answer about the place, in the order the error summary lists them. */
export function PlaceFields(props: AnswerProps) {
  return (
    <>
      <NameField {...props} />
      <CategoryField {...props} />
      <AreaField {...props} />
      <PriceRangeField {...props} />
      <PriceNotesField {...props} />
      <CuisineField {...props} />
      <DescriptionField {...props} />
    </>
  );
}

function NameField({ answers, errors, onChange }: AnswerProps) {
  const t = useTranslations("submit");
  return (
    <Field
      id="field-name"
      label={t("name")}
      required
      requiredText={t("required")}
      error={errors.name}
    >
      <input
        id="field-name"
        value={answers.name}
        onChange={(event) => onChange("name", event.target.value)}
        maxLength={100}
        autoComplete="off"
        aria-invalid={Boolean(errors.name)}
        aria-describedby={notesOf("field-name")}
        className={`${inputStyles} h-12`}
      />
    </Field>
  );
}

function CategoryField({ answers, errors, onChange }: AnswerProps) {
  const t = useTranslations("submit");
  const text = usePlaceText();
  return (
    <ChipGroup
      id="field-category"
      legend={t("category")}
      required
      requiredText={t("required")}
      error={errors.category}
    >
      {CATEGORIES.map((category) => (
        <ToggleChip
          key={category}
          pressed={answers.category === category}
          onToggle={() => onChange("category", category)}
        >
          {text.category(category)}
        </ToggleChip>
      ))}
    </ChipGroup>
  );
}

/** Starts on the area nearest the pin; the person can pick another. */
function AreaField({ answers, errors, onChange }: AnswerProps) {
  const t = useTranslations("submit");
  return (
    <Field
      id="field-area"
      label={t("area")}
      required
      requiredText={t("required")}
      error={errors.area}
    >
      <select
        id="field-area"
        value={answers.area}
        onChange={(event) => onChange("area", event.target.value)}
        aria-invalid={Boolean(errors.area)}
        aria-describedby={notesOf("field-area")}
        className={`${inputStyles} h-12`}
      >
        {AREAS.map((area) => (
          <option key={area} value={area}>
            {area}
          </option>
        ))}
      </select>
    </Field>
  );
}

function PriceRangeField({ answers, errors, onChange }: AnswerProps) {
  const t = useTranslations("submit");
  const text = usePlaceText();
  return (
    <ChipGroup
      id="field-priceRange"
      legend={t("priceRange")}
      required
      requiredText={t("required")}
      error={errors.priceRange}
    >
      {PRICE_RANGES.map((range) => (
        <ToggleChip
          key={range}
          pressed={answers.priceRange === range}
          onToggle={() => onChange("priceRange", range)}
        >
          {text.priceFull(range)}
        </ToggleChip>
      ))}
    </ChipGroup>
  );
}

function PriceNotesField({ answers, errors, onChange }: AnswerProps) {
  const t = useTranslations("submit");
  return (
    <Field
      id="field-priceNotes"
      label={t("priceNotes")}
      requiredText={t("required")}
      hint={t("priceNotesHint")}
      error={errors.priceNotes}
    >
      <textarea
        id="field-priceNotes"
        value={answers.priceNotes}
        onChange={(event) => onChange("priceNotes", event.target.value)}
        rows={4}
        placeholder={t("priceNotesPlaceholder")}
        aria-invalid={Boolean(errors.priceNotes)}
        aria-describedby={notesOf("field-priceNotes")}
        className={`${inputStyles} py-3`}
      />
    </Field>
  );
}

/** Up to MAX_CUISINES; a press past the limit changes nothing. */
function CuisineField({ answers, errors, onChange }: AnswerProps) {
  const t = useTranslations("submit");
  const text = usePlaceText();
  const chosen = answers.cuisineTags;
  const toggle = (cuisine: Cuisine) =>
    onChange(
      "cuisineTags",
      chosen.includes(cuisine)
        ? chosen.filter((c) => c !== cuisine)
        : chosen.length < MAX_CUISINES
          ? [...chosen, cuisine]
          : chosen,
    );
  return (
    <ChipGroup
      id="field-cuisineTags"
      legend={t("cuisine")}
      hint={t("cuisineHint", { max: MAX_CUISINES })}
      error={errors.cuisineTags}
    >
      {CUISINES.map((cuisine) => (
        <ToggleChip
          key={cuisine}
          pressed={chosen.includes(cuisine)}
          onToggle={() => toggle(cuisine)}
        >
          {text.cuisine(cuisine)}
        </ToggleChip>
      ))}
    </ChipGroup>
  );
}

function DescriptionField({ answers, errors, onChange }: AnswerProps) {
  const t = useTranslations("submit");
  return (
    <Field
      id="field-description"
      label={t("description")}
      required
      requiredText={t("required")}
      hint={t("descriptionHint")}
      error={errors.description}
    >
      <textarea
        id="field-description"
        value={answers.description}
        onChange={(event) => onChange("description", event.target.value)}
        rows={5}
        maxLength={MAX_DESCRIPTION}
        aria-invalid={Boolean(errors.description)}
        aria-describedby={notesOf("field-description")}
        className={`${inputStyles} py-3`}
      />
      <CharCount count={answers.description.length} max={MAX_DESCRIPTION} />
    </Field>
  );
}
