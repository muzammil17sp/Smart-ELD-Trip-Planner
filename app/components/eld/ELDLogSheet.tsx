"use client";

interface TimelineEvent {
  type: "driving" | "pickup" | "dropoff" | "fueling" | "rest" | "off-duty";
  startTime: number;
  duration: number;
  description: string;
  location?: [number, number];
}

interface ELDLogSheetProps {
  timeline: TimelineEvent[];
  startDate: Date;
  fromLocation?: string;
  toLocation?: string;
  totalMiles?: number;
  carrierName?: string;
  vehicleInfo?: string;
}

export default function ELDLogSheet({
  timeline,
  startDate,
}: ELDLogSheetProps) {
  const hoursPerDay = 24;
  const pixelsPerHour = 25;
  const totalHours = timeline.length > 0
    ? Math.max(...timeline.map((e) => e.startTime + e.duration))
    : 0;
  const days = Math.ceil(totalHours / hoursPerDay) || 1;

  const getRowForType = (type: string): number => {
    const typeMap: Record<string, number> = {
      "off-duty": 0,
      "rest": 1,
      "driving": 2,
      "pickup": 3,
      "dropoff": 3,
      "fueling": 3,
    };
    return typeMap[type] ?? 3;
  };

  const getColorForType = (type: string): string => {
    const colorMap: Record<string, string> = {
      "off-duty": "bg-gray-400",
      "rest": "bg-blue-500",
      "driving": "bg-red-600",
      "pickup": "bg-yellow-500",
      "dropoff": "bg-yellow-500",
      "fueling": "bg-yellow-500",
    };
    return colorMap[type] ?? "bg-gray-300";
  };

  const calculateTotalHours = (dayEvents: TimelineEvent[], rowIndex: number, dayStart: number, dayEnd: number): number => {
    return dayEvents
      .filter((e) => getRowForType(e.type) === rowIndex)
      .reduce((sum, e) => {
        const eventStart = Math.max(dayStart, e.startTime);
        const eventEnd = Math.min(dayEnd, e.startTime + e.duration);
        return sum + Math.max(0, eventEnd - eventStart);
      }, 0);
  };

  if (timeline.length === 0) return null;

  return (
    <div className="w-full mt-8 space-y-8 text-black">
      {Array.from({ length: days }).map((_, dayIndex) => {
        const dayDate = new Date(startDate);
        dayDate.setDate(dayDate.getDate() + dayIndex);
        const dayStart = dayIndex * hoursPerDay;
        const dayEnd = (dayIndex + 1) * hoursPerDay;
        const dayEvents = timeline.filter(
          (e) => e.startTime < dayEnd && e.startTime + e.duration > dayStart
        );

        return (
          <div key={dayIndex} className="border-2 border-gray-800 bg-white shadow-xl rounded-lg overflow-hidden">
   
            <div className="border-2 border-gray-800">
              <div className="flex border-b-2 border-gray-800 bg-gray-100">
                <div className="w-28 border-r-2 border-gray-800 p-2 text-xs font-bold">
                  Activity
                </div>
                <div className="flex-1 relative bg-white">
                  <div className="flex border-b border-gray-300">
                    {Array.from({ length: 25 }).map((_, hour) => (
                      <div
                        key={hour}
                        className="flex-1 text-center text-[10px] font-medium border-r border-gray-300 py-2"
                        style={{ minWidth: `${pixelsPerHour}px` }}
                      >
                        {hour === 0
                          ? "Mid-night"
                          : hour === 12
                          ? "Noon"
                          : hour < 12
                          ? `${hour} AM`
                          : hour === 24
                          ? "Mid-night"
                          : `${hour - 12} PM`}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="w-24 border-l-2 border-gray-800 p-2 text-xs font-bold bg-gray-100 text-center">
                  Total Hours
                </div>
              </div>

              {/* Activity Rows */}
              {[
                { name: "Off Duty", index: 0 },
                { name: "Sleeper Berth", index: 1 },
                { name: "Driving", index: 2 },
                { name: "On Duty (not driving)", index: 3 },
              ].map(({ name, index }) => {
                const rowEvents = dayEvents.filter((e) => getRowForType(e.type) === index);
                const totalRowHours = calculateTotalHours(dayEvents, index, dayStart, dayEnd);

                return (
                  <div key={index} className="flex border-b border-gray-800 relative h-14 bg-white">
                    <div className="w-28 border-r-2 border-gray-800 p-2 text-xs font-bold bg-gray-50 flex items-center">
                      {index + 1}. {name}
                    </div>
                    <div className="flex-1 relative h-full bg-white">
                      {rowEvents.map((event, eventIndex) => {
                        const eventStart = Math.max(dayStart, event.startTime);
                        const eventEnd = Math.min(dayEnd, event.startTime + event.duration);
                        const width = (eventEnd - eventStart) * pixelsPerHour;
                        const left = (eventStart - dayStart) * pixelsPerHour;

                        if (width <= 0) return null;

                        return (
                          <div
                            key={eventIndex}
                            className={`absolute top-0 bottom-0 ${getColorForType(event.type)} border-r-2 border-gray-700`}
                            style={{
                              left: `${left}px`,
                              width: `${width}px`,
                              minWidth: `${width}px`,
                            }}
                            title={event.description}
                          />
                        );
                      })}
                    </div>
                    <div className="w-24 border-l-2 border-gray-800 p-2 text-xs font-bold bg-gray-50 flex items-center justify-center">
                      {totalRowHours.toFixed(1)}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        );
      })}
    </div>
  );
}
