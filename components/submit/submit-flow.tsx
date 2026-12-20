"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { LatLng } from "@/lib/geo";
import { PinStep } from "./pin-step";
import { PlaceForm, type PlaceValues } from "./place-form";

const backStyles =
  "-ml-2 flex h-11 items-center gap-2 px-2 text-base font-medium text-brand-text hover:underline";

/**
 * Add a place in two steps on one page: pick the spot, then fill in the details. Both stay mounted so Back keeps everything.
 * With `place`, an admin edits it instead: the details open first, and the spot is one "Change point" away.
 */
export function SubmitFlow(props: {
  tileUrl: string;
  attribution: string;
  geocoderUrl: string;
  photosEnabled: boolean;
  place?: { id: string; point: LatLng; values: PlaceValues };
}) {
  const t = useTranslations("submit");
  const { place } = props;
  const [point, setPoint] = useState<LatLng | null>(place?.point ?? null);
  const firstStep = place ? 2 : 1;
  const [step, setStep] = useState<1 | 2>(firstStep);

  return (
    <main
      id="main"
      data-fills-viewport
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-1 lg:px-8">
        {step === firstStep ? (
          <Link
            href={place ? "/admin" : "/"}
            aria-label={place ? t("backToAdmin") : t("backToMap")}
            className={backStyles}
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setStep(firstStep)}
            aria-label={t("back")}
            className={backStyles}
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
          </button>
        )}
        <h1 className="text-lg font-semibold tracking-[-0.005em]">
          {place ? t("editTitle") : t("title")}
        </h1>
      </div>
      <div hidden={step !== 1} className="flex min-h-0 flex-1 flex-col">
        <PinStep
          start={point}
          tileUrl={props.tileUrl}
          attribution={props.attribution}
          geocoderUrl={props.geocoderUrl}
          onChosen={(chosen) => {
            setPoint(chosen);
            setStep(2);
          }}
        />
      </div>
      {point && (
        <div hidden={step !== 2} className="min-h-0 flex-1 overflow-y-auto">
          <PlaceForm
            point={point}
            tileUrl={props.tileUrl}
            attribution={props.attribution}
            photosEnabled={props.photosEnabled}
            onChangePoint={() => setStep(1)}
            edit={place && { id: place.id, values: place.values }}
          />
        </div>
      )}
    </main>
  );
}
