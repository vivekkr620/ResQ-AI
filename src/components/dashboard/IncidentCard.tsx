type Props = {
  title: string;
  location: string;
  level: string;
  image?: string;
};

export default function IncidentCard({ title, location, level }: Props) {
  return (
    <div className="bg-[#111827] border border-white/10 rounded-2xl p-4 flex gap-4 hover:scale-[1.02] transition">
      <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-linear-to-br from-cyan-400/20 to-blue-500/20 text-lg font-semibold text-cyan-100">
        {title
          .split(" ")
          .slice(0, 2)
          .map((part) => part[0])
          .join("")}
      </div>

      <div className="flex-1">
        <h3 className="text-white font-semibold">{title}</h3>

        <p className="text-gray-400 text-sm mt-1">{location}</p>

        <span className="inline-block mt-3 px-3 py-1 rounded-full bg-red-600/20 text-red-400 text-xs">
          {level}
        </span>
      </div>
    </div>
  );
}
