import { AlertTriangle, Users, Map } from "lucide-react";
import SOSButton from "./SOSButton";

export default function CTAButtons() {
  return (
    <div className="mt-10 flex flex-col sm:flex-row gap-5">
      {/* Emergency SOS Button - Most prominent */}
      <SOSButton className="text-lg" />

      <button className="flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 px-6 py-3 rounded-lg font-semibold shadow-lg transition transform hover:scale-105">
        <AlertTriangle size={18} />
        Report Incident
      </button>

      <button className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-semibold shadow-lg transition transform hover:scale-105">
        <Users size={18} />
        Join as Volunteer
      </button>

      <button className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-800 px-6 py-3 rounded-lg font-semibold shadow-lg transition transform hover:scale-105">
        <Map size={18} />
        Live Map Overview
      </button>
    </div>
  );
}
