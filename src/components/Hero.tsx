import CTAButtons from "./CTAButtons";

export default function Hero() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center text-center px-6 pt-32 text-white">
      <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold max-w-4xl leading-tight">
        ResQ: AI-Powered Disaster
        <br />
        Response Coordination
      </h1>

      <p className="mt-6 text-gray-300 text-base md:text-lg max-w-xl">
        Report emergencies, organize volunteers, and coordinate rescue
        operations in real time to save lives during disasters.
      </p>

      <CTAButtons />
    </section>
  );
}
