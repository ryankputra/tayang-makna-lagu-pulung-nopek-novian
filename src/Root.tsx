// The template's only composition. Tayang renders this id.
import React from "react";
import { Composition } from "remotion";
import { PulungShort, PULUNG_FRAMES } from "./videos/pulung/Pulung";

export const Root: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={PulungShort} durationInFrames={PULUNG_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
