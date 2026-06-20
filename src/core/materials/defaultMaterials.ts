import type { Material } from "@/core/scene/sceneTypes";

export const defaultMaterials: Material[] = [
  { materialId: "mat_wall_clay", name: "Clay Wall", color: "#b87952" },
  { materialId: "mat_wall_stone", name: "Stone Wall", color: "#6f747a" },
  { materialId: "mat_roof_red", name: "Red Roof", color: "#8b2f2f" },
  { materialId: "mat_roof_dark", name: "Dark Roof", color: "#2f2630" },
  { materialId: "mat_wood_dark", name: "Dark Wood", color: "#4a2f21" },
  { materialId: "mat_window_glow", name: "Warm Window Glow", color: "#ffd27a" },
  { materialId: "mat_leaf_green", name: "Leaf Green", color: "#3f7d3d" },
  { materialId: "mat_leaf_pink", name: "Leaf Pink", color: "#f472b6" },
  { materialId: "mat_purple", name: "Purple Paint", color: "#8b5cf6" },
  { materialId: "mat_trunk_brown", name: "Trunk Brown", color: "#6b4328" },
  { materialId: "mat_water_blue", name: "Water Blue", color: "#2f7ea8" },
  { materialId: "mat_ground_grass", name: "Grass Ground", color: "#557a38" },
];

export function getMaterialById(materialId: string): Material | undefined {
  return defaultMaterials.find((material) => material.materialId === materialId);
}
