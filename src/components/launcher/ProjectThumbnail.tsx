import type { ThumbnailKind } from "@/core/project/types";

type ProjectThumbnailProps = {
  kind: ThumbnailKind;
  large?: boolean;
};

const shapeSets: Record<ThumbnailKind, string[]> = {
  harbor: [
    "left-[8%] top-[62%] h-[16%] w-[78%] bg-cyan-500/35",
    "left-[13%] top-[52%] h-[9%] w-[50%] bg-stone-500/80",
    "left-[18%] top-[37%] h-[19%] w-[25%] bg-zinc-300/85",
    "left-[16%] top-[30%] h-[9%] w-[30%] bg-orange-700/85",
    "left-[57%] top-[45%] h-[13%] w-[17%] bg-zinc-400/85",
    "left-[72%] top-[34%] h-[27%] w-[4%] bg-amber-900/80",
  ],
  pond: [
    "left-[9%] top-[61%] h-[16%] w-[82%] bg-lime-700/45",
    "left-[28%] top-[55%] h-[15%] w-[42%] bg-sky-400/45",
    "left-[16%] top-[38%] h-[24%] w-[7%] bg-amber-900/80",
    "left-[9%] top-[25%] h-[18%] w-[21%] bg-emerald-500/75",
    "left-[73%] top-[42%] h-[18%] w-[5%] bg-amber-900/80",
    "left-[67%] top-[31%] h-[15%] w-[19%] bg-emerald-400/75",
  ],
  house: [
    "left-[17%] top-[59%] h-[15%] w-[66%] bg-lime-700/45",
    "left-[25%] top-[42%] h-[23%] w-[42%] bg-orange-200/85",
    "left-[21%] top-[33%] h-[12%] w-[50%] bg-red-800/90",
    "left-[38%] top-[52%] h-[13%] w-[10%] bg-amber-950/85",
    "left-[27%] top-[49%] h-[7%] w-[8%] bg-yellow-300/75",
    "left-[56%] top-[49%] h-[7%] w-[8%] bg-yellow-300/75",
  ],
  blank: [
    "left-[18%] top-[65%] h-[2px] w-[64%] bg-zinc-500/60",
    "left-[20%] top-[47%] h-[2px] w-[58%] bg-zinc-600/55",
    "left-[28%] top-[29%] h-[2px] w-[42%] bg-zinc-700/60",
    "left-[49%] top-[20%] h-[58%] w-[2px] bg-zinc-700/55",
  ],
};

export function ProjectThumbnail({ kind, large = false }: ProjectThumbnailProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-zinc-950 shadow-inner ${
        large ? "aspect-video w-full" : "aspect-square w-full"
      }`}
    >
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:16px_16px]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_45%_22%,rgba(255,255,255,0.16),transparent_28%),linear-gradient(145deg,rgba(39,39,42,0.2),rgba(3,7,18,0.9))]" />
      {shapeSets[kind].map((shape, index) => (
        <div
          className={`absolute rounded-[2px] shadow-[0_8px_22px_rgba(0,0,0,0.28)] ${shape}`}
          key={`${kind}-${index}`}
        />
      ))}
    </div>
  );
}
