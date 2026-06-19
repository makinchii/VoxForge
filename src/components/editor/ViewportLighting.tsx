import type { Vec3, ViewportLightingPreset } from "@/core/scene/sceneTypes";

type ViewportLightingProps = {
  preset?: ViewportLightingPreset;
  shadowsEnabled?: boolean;
  ambientIntensity?: number;
  sunIntensity?: number;
  sunDirection?: Vec3;
};

const lightingPresets: Record<ViewportLightingPreset, { ambient: number; sun: number; direction: Vec3; fill?: number; rim?: number }> = {
  off: { ambient: 0, sun: 0, direction: [18, 28, 16] },
  editor: { ambient: 0.65, sun: 1.45, direction: [18, 28, 16] },
  studio: { ambient: 0.82, sun: 1.75, direction: [16, 26, 18], fill: 0.45, rim: 0.55 },
  sunset: { ambient: 0.52, sun: 1.35, direction: [-18, 18, 10], fill: 0.28, rim: 0.35 },
};

export function ViewportLighting({
  preset = "editor",
  shadowsEnabled = true,
  ambientIntensity,
  sunIntensity,
  sunDirection,
}: ViewportLightingProps) {
  const resolvedPreset = lightingPresets[preset];
  const resolvedAmbient = ambientIntensity ?? resolvedPreset.ambient;
  const resolvedSun = sunIntensity ?? resolvedPreset.sun;
  const resolvedDirection = sunDirection ?? resolvedPreset.direction;

  if (preset === "off") {
    return null;
  }

  return (
    <>
      <ambientLight intensity={resolvedAmbient} />
      <directionalLight castShadow={shadowsEnabled} intensity={resolvedSun} position={resolvedDirection} />
      {resolvedPreset.fill ? <hemisphereLight groundColor="#1f2937" intensity={resolvedPreset.fill} color="#dbeafe" /> : null}
      {resolvedPreset.rim ? <directionalLight intensity={resolvedPreset.rim} position={[-resolvedDirection[0], 14, -resolvedDirection[2]]} /> : null}
    </>
  );
}
