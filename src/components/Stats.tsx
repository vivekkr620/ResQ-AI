export default function Stats() {
  const stats = [
    { label: "Active Incidents", value: "128" },
    { label: "Volunteers Online", value: "2,430" },
    { label: "Rescues Coordinated", value: "5,812" },
    { label: "Cities Covered", value: "73" },
  ];

  return (
    <section className="py-20 px-6 md:px-16 grid grid-cols-2 md:grid-cols-4 gap-6">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="backdrop-blur-lg bg-white/10 border border-white/20 rounded-xl p-6 text-center"
        >
          <h2 className="text-3xl font-bold text-orange-400">{stat.value}</h2>

          <p className="text-gray-300 mt-2">{stat.label}</p>
        </div>
      ))}
    </section>
  );
}
