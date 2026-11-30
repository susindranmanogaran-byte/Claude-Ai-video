import React from "react";
import { Composition } from "remotion";
import timeline from "./timeline.json";
import { PenangReel, defaultReelProps, reelSchema } from "./PenangReel";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="PenangReel"
    component={PenangReel}
    durationInFrames={timeline.durationInFrames}
    fps={timeline.fps}
    width={1080}
    height={1920}
    schema={reelSchema}
    defaultProps={defaultReelProps}
  />
);
