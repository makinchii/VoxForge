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
  workshop: [
    "left-[9%] top-[64%] h-[13%] w-[82%] bg-emerald-700/40",
    "left-[19%] top-[45%] h-[22%] w-[42%] bg-stone-300/85",
    "left-[16%] top-[36%] h-[11%] w-[48%] bg-red-900/90",
    "left-[67%] top-[50%] h-[17%] w-[14%] bg-slate-500/85",
    "left-[71%] top-[39%] h-[13%] w-[5%] bg-amber-900/80",
    "left-[34%] top-[55%] h-[12%] w-[9%] bg-amber-950/85",
    "left-[49%] top-[52%] h-[7%] w-[8%] bg-yellow-300/80",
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
      className={`relative overflow-hidden border border-white/10 bg-zinc-950 ${
        large ? "aspect-video w-full" : "aspect-square w-full"
      }`}
    >
      {shapeSets[kind].map((shape, index) => (
        <div
          className={`absolute ${shape}`}
          key={`${kind}-${index}`}
        />
      ))}
    </div>
  );
}
