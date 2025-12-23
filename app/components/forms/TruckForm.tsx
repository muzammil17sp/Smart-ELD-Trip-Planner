"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import ELDLogSheet from "../eld/ELDLogSheet";

const RouteMap = dynamic(() => import("../Map/RouteMap"), {
  ssr: false,
});

interface TruckFormData {
  currentLocation: string;
  pickupLocation: string;
  dropoffLocation: string;
  cycleUsedHours: string;
  carrierName: string;
  vehicleInfo: string;
}

interface TimelineEvent {
  type: "driving" | "pickup" | "dropoff" | "fueling" | "rest" | "off-duty";
  startTime: number;
  duration: number;
  description: string;
  location?: [number, number];
}

export default function TruckForm() {
  const [formData, setFormData] = useState<TruckFormData>({
    currentLocation: "",
    pickupLocation: "",
    dropoffLocation: "",
    cycleUsedHours: "",
    carrierName: "",
    vehicleInfo: "",
  });
  const [loading, setLoading] = useState(false);
  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);
  const [distance, setDistance] = useState<number | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [totalHoursUsed, setTotalHoursUsed] = useState<number | null>(null);
  const [hoursRemaining, setHoursRemaining] = useState<number | null>(null);
  const [exceedsLimit, setExceedsLimit] = useState(false);
  const [distanceMiles, setDistanceMiles] = useState<number | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setRouteCoords([]);
    setDistance(null);
    setDuration(null);
    setTimeline([]);
    setTotalHoursUsed(null);
    setHoursRemaining(null);
    setExceedsLimit(false);
    setDistanceMiles(null);

    try {
      // Add timeout to prevent hanging requests
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minute timeout

      const res = await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        let errorMessage = `Server error: ${res.status} ${res.statusText}`;
        try {
          const errorData = await res.json();
          errorMessage = errorData.error || errorMessage;
        } catch {
          const errorText = await res.text();
          errorMessage = errorText || errorMessage;
        }
        console.error("API Error:", errorMessage);
        alert(`Error: ${errorMessage}`);
        return;
      }

      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        console.error("Invalid response format:", text);
        alert(`Error: Invalid response format from server`);
        return;
      }

      const data = await res.json();
      console.log("data", data);

      if (data.error) {
        console.error("API Error:", data.error);
        alert(`Error: ${data.error}`);
        return;
      }

      // Set route coordinates for map
      setRouteCoords([data.currentCoord, data.pickupCoord, data.dropoffCoord]);
      setDistance(data.distance);
      setDuration(data.duration);
      setTimeline(data.timeline || []);
      setTotalHoursUsed(parseFloat(data.totalHoursUsed));
      setHoursRemaining(parseFloat(data.hoursRemaining));
      setExceedsLimit(data.exceedsLimit || false);
      setDistanceMiles(parseFloat(data.distanceMiles));
    } catch (error: any) {
      console.error("Error submitting form:", error);
      const errorMessage = error?.message || error?.toString() || "Unknown error";
      
      if (error.name === "AbortError") {
        alert("Request timeout: The request took too long. Please try again with simpler addresses.");
      } else if (errorMessage.includes("fetch failed") || errorMessage.includes("Failed to fetch")) {
        alert("Network error: Unable to connect to the server. Please check:\n1. Your internet connection\n2. The server is running\n3. Try refreshing the page");
      } else if (errorMessage.includes("NetworkError") || errorMessage.includes("network")) {
        alert("Network error: Please check your connection and try again.");
      } else {
        alert(`Error: ${errorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="currentLocation"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Current Location
            </label>
            <input
              type="text"
              id="currentLocation"
              name="currentLocation"
              value={formData.currentLocation}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-black"
            />
          </div>

          <div>
            <label
              htmlFor="pickupLocation"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Pickup Location
            </label>
            <input
              type="text"
              id="pickupLocation"
              name="pickupLocation"
              value={formData.pickupLocation}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-black"
            />
          </div>

          <div>
            <label
              htmlFor="dropoffLocation"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Dropoff Location
            </label>
            <input
              type="text"
              id="dropoffLocation"
              name="dropoffLocation"
              value={formData.dropoffLocation}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-black"
            />
          </div>

          <div>
            <label
              htmlFor="cycleUsedHours"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Cycle Used Hours
            </label>
            <input
              type="number"
              id="cycleUsedHours"
              name="cycleUsedHours"
              value={formData.cycleUsedHours}
              onChange={handleChange}
              required
              min="0"
              step="0.1"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-black"
            />
          </div>


        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Submitting..." : "Submit"}
        </button>
      </form>

      {distanceMiles !== null && (
        <>
          {/* Trip Summary */}
          <div className="mt-8 p-6 text-black bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl shadow-lg">
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-6">
              <div className="text-center bg-white p-4 rounded-lg shadow-md min-w-[150px]">
                <p className="text-xs text-gray-500 mb-1 uppercase tracking-wide">Distance</p>
                <p className="text-3xl font-bold text-blue-600">
                  {distanceMiles.toFixed(2)}
                </p>
                <p className="text-sm text-gray-600 mt-1">miles</p>
              </div>
              <div className="text-center bg-white p-4 rounded-lg shadow-md min-w-[150px]">
                <p className="text-xs text-gray-500 mb-1 uppercase tracking-wide">Duration</p>
                <p className="text-3xl font-bold text-blue-600">
                  {duration ? Math.round(duration / 60) : "0"}
                </p>
                <p className="text-sm text-gray-600 mt-1">minutes</p>
              </div>
            </div>

            {/* 70-Hour Rule Status */}
            {totalHoursUsed !== null && (
              <div
                className={`p-4 rounded-lg shadow-md ${
                  exceedsLimit
                    ? "bg-red-50 border-2 border-red-400"
                    : hoursRemaining !== null && hoursRemaining < 10
                    ? "bg-yellow-50 border-2 border-yellow-400"
                    : "bg-green-50 border-2 border-green-400"
                }`}
              >
                <div className="text-center">
                  <p className="text-base font-bold mb-3">70-Hour Rule Status</p>
                  <div className="flex flex-wrap justify-center gap-6 text-sm mb-3">
                    <div className="bg-white px-4 py-2 rounded shadow">
                      <span className="text-gray-600">Total Hours Used: </span>
                      <span className="font-bold text-lg">{totalHoursUsed.toFixed(1)}</span>
                    </div>
                    <div className="bg-white px-4 py-2 rounded shadow">
                      <span className="text-gray-600">Hours Remaining: </span>
                      <span className="font-bold text-lg">{hoursRemaining?.toFixed(1) || "0"}</span>
                    </div>
                  </div>
                  {exceedsLimit && (
                    <p className="text-red-700 font-bold text-sm">
                      ⚠️ Exceeds 70-hour limit! Trip not allowed.
                    </p>
                  )}
                  {!exceedsLimit && hoursRemaining !== null && hoursRemaining < 10 && (
                    <p className="text-yellow-700 font-semibold text-sm">
                      ⚠️ Low hours remaining. Plan rest periods carefully.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Map */}
          <RouteMap coordinates={routeCoords} timeline={timeline} />

          {/* ELD Log Sheet */}
          <ELDLogSheet
            timeline={timeline}
            startDate={new Date()}
            fromLocation={formData.currentLocation}
            toLocation={formData.dropoffLocation}
            totalMiles={distanceMiles}
            carrierName={formData.carrierName}
            vehicleInfo={formData.vehicleInfo}
          />
        </>
      )}
    </div>
  );
}
