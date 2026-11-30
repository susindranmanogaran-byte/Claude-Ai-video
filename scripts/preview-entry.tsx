import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { Player } from "@remotion/player";
import { PenangReel, defaultReelProps } from "../src/PenangReel";
import timeline from "../src/timeline.json";

(window as unknown as { __ASSET_BASE__: string }).__ASSET_BASE__ = "./";

const Toggle: React.FC<{ id: string; label: string; on: boolean; set: (v: boolean) => void }> = ({
  id,
  label,
  on,
  set,
}) => (
  <label className="tog" htmlFor={id}>
    <input id={id} type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
    <span className="knob" aria-hidden />
    {label}
  </label>
);

const App: React.FC = () => {
  const [safe, setSafe] = useState(false);
  const [grade, setGrade] = useState(true);
  const [music, setMusic] = useState(true);
  return (
    <>
      <div className="phone">
        <Player
          component={PenangReel}
          inputProps={{ ...defaultReelProps, showSafeZone: safe, grade, musicVolume: music ? defaultReelProps.musicVolume : 0 }}
          durationInFrames={timeline.durationInFrames}
          fps={timeline.fps}
          compositionWidth={1080}
          compositionHeight={1920}
          controls
          clickToPlay
          doubleClickToFullscreen
          allowFullscreen
          showVolumeControls
          bufferStateDelayInMilliseconds={300}
          style={{ width: "100%", aspectRatio: "9 / 16" }}
          acknowledgeRemotionLicense
          numberOfSharedAudioTags={16}
        />
      </div>
      <div className="toggles">
        <Toggle id="t-safe" label="Safe-zone overlay" on={safe} set={setSafe} />
        <Toggle id="t-grade" label="Colour grade" on={grade} set={setGrade} />
        <Toggle id="t-music" label="Music bed" on={music} set={setMusic} />
      </div>
    </>
  );
};

createRoot(document.getElementById("player")!).render(<App />);
