"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { LatLng } from "@/lib/geo";
import { PinStep } from "./pin-step";
import { PlaceForm } from "./place-form";

const backStyles =
  "-ml-2 flex h-11 items-center gap-2 px-2 text-base font-medium text-brand-text hover:underline";

/** Add a place in two steps on one page: pick the spot, then fill in the details. Both stay mounted so Back keeps everything. */
export function SubmitFlow(props: {
  tileUrl: string;
  attribution: string;
  photosEnabled: boolean;
}) {
  const t = useTranslations("submit");
  const [point, setPoint] = useState<LatLng | null>(null);
  const [step, setStep] = useState<1 | 2>(1);

  return (
    <main
      id="main"
      data-fills-viewport
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-1 lg:px-8">
        {step === 1 ? (
          <Link href="/" aria-label={t("backToMap")} className={backStyles}>
            <ArrowLeft aria-hidden="true" className="size-5" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setStep(1)}
            aria-label={t("back")}
            className={backStyles}
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
          </button>
        )}
        <h1 className="text-lg font-semibold tracking-[-0.005em]">
          {t("title")}
        </h1>
      </div>
      <div hidden={step !== 1} className="flex min-h-0 flex-1 flex-col">
        <PinStep
          start={point}
          tileUrl={props.tileUrl}
          attribution={props.attribution}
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
          />
        </div>
      )}
    </main>
  );
}
