import { Sky } from "@react-three/drei";

import type { ViewportBackgroundPreset } from "@/core/scene/sceneTypes";

type ViewportBackgroundProps = {
  preset?: ViewportBackgroundPreset;
};

const backgroundColors: Record<Exclude<ViewportBackgroundPreset, "sky">, string> = {
  dark: "#090c11",
  slate: "#121824",
  studio: "#18171d",
};

export function ViewportBackground({ preset = "dark" }: ViewportBackgroundProps) {
  if (preset === "sky") {
    return (
      <>
        <color attach="background" args={["#8fbde8"]} />
        <Sky azimuth={0.22} distance={450000} inclination={0.56} mieCoefficient={0.004} rayleigh={1.4} turbidity={4.8} />
      </>
    );
  }

  return <color attach="background" args={[backgroundColors[preset]]} />;
}
