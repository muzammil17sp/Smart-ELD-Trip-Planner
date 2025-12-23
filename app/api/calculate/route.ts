import { getCoordinates } from "@/app/utils/coordinate";
import { NextRequest, NextResponse } from "next/server";

interface TimelineEvent {
  type: "driving" | "pickup" | "dropoff" | "fueling" | "rest" | "off-duty";
  startTime: number;
  duration: number;
  description: string;
  location?: [number, number];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { currentLocation, pickupLocation, dropoffLocation, cycleUsedHours } =
      body;

    const currentCoord = (await getCoordinates(currentLocation)) as [
      number,
      number
    ];
    const pickupCoord = (await getCoordinates(pickupLocation)) as [
      number,
      number
    ];
    const dropoffCoord = (await getCoordinates(dropoffLocation)) as [
      number,
      number
    ];

    const apiKey = process.env.NEXT_PUBLIC_ORS_API_KEY;
    const orsUrl = `https://api.openrouteservice.org/v2/directions/driving-car?api_key=${apiKey}&start=${currentCoord[1]},${currentCoord[0]}&end=${dropoffCoord[1]},${dropoffCoord[0]}&via=${pickupCoord[1]},${pickupCoord[0]}`;

    const response = await fetch(orsUrl);
    const data = await response.json();

    const route = data.features[0].properties.segments[0];
    const distance = route.distance;
    const duration = route.duration; // seconds

    const distanceMiles = distance / 1609.34; // meters to miles

    const averageSpeed = 60;
    const totalDrivingHours = distanceMiles / averageSpeed;

    const interpolateLocation = (
      start: [number, number],
      end: [number, number],
      ratio: number
    ): [number, number] => {
      return [
        start[0] + (end[0] - start[0]) * ratio,
        start[1] + (end[1] - start[1]) * ratio,
      ];
    };

    const timeline: TimelineEvent[] = [];
    let currentTime = 0;
    let cumulativeDrivingHours = 0;
    let totalMilesDriven = 0;
    let lastFuelingMiles = 0;
    const maxDrivingBeforeRest = 11;
    const fuelingIntervalMiles = 1000;

    
    const distanceToPickup = distanceMiles * 0.4;
    const distancePickupToDropoff = distanceMiles * 0.6;

    const processDrivingSegment = (
      segmentMiles: number,
      segmentHours: number,
      startLocation: [number, number],
      endLocation: [number, number],
      description: string
    ) => {
      let remainingMiles = segmentMiles;
      let remainingHours = segmentHours;
      let milesDrivenInSegment = 0;

      while (remainingMiles > 0 && remainingHours > 0) {
        const hoursUntilRest = maxDrivingBeforeRest - cumulativeDrivingHours;
        let canDriveHours = Math.min(remainingHours, hoursUntilRest);
        let canDriveMiles = canDriveHours * averageSpeed;

        const milesUntilNextFueling =
          fuelingIntervalMiles - (totalMilesDriven - lastFuelingMiles);
        if (
          milesUntilNextFueling > 0 &&
          milesUntilNextFueling < canDriveMiles
        ) {
          canDriveMiles = milesUntilNextFueling;
          canDriveHours = canDriveMiles / averageSpeed;
        }

        if (canDriveHours > 0) {
          timeline.push({
            type: "driving",
            startTime: currentTime,
            duration: canDriveHours,
            description: description,
          });
          currentTime += canDriveHours;
          cumulativeDrivingHours += canDriveHours;
          remainingHours -= canDriveHours;
          remainingMiles -= canDriveMiles;
          totalMilesDriven += canDriveMiles;
          milesDrivenInSegment += canDriveMiles;

          if (totalMilesDriven - lastFuelingMiles >= fuelingIntervalMiles) {
            const fuelingRatio = milesDrivenInSegment / segmentMiles;
            const fuelingLocation = interpolateLocation(
              startLocation,
              endLocation,
              Math.max(0, Math.min(1, fuelingRatio))
            );

            timeline.push({
              type: "fueling",
              startTime: currentTime,
              duration: 0.5, 
              description: "Fueling stop (On Duty)",
              location: fuelingLocation,
            });
            currentTime += 0.5;
            lastFuelingMiles = totalMilesDriven;
            cumulativeDrivingHours = 0;
          }
        }

        if (
          cumulativeDrivingHours >= maxDrivingBeforeRest &&
          remainingMiles > 0
        ) {
          const restRatio = milesDrivenInSegment / segmentMiles;
          const restLocation = interpolateLocation(
            startLocation,
            endLocation,
            Math.max(0, Math.min(1, restRatio))
          );

          timeline.push({
            type: "rest",
            startTime: currentTime,
            duration: 10,
            description: "Rest period (Sleeper Berth)",
            location: restLocation,
          });
          currentTime += 10;
          cumulativeDrivingHours = 0; 
        }
      }
    };

    const drivingToPickup = distanceToPickup / averageSpeed;
    processDrivingSegment(
      distanceToPickup,
      drivingToPickup,
      currentCoord,
      pickupCoord,
      "Driving to pickup location"
    );

    timeline.push({
      type: "pickup",
      startTime: currentTime,
      duration: 1,
      description: "Pickup stop (On Duty)",
      location: pickupCoord,
    });
    currentTime += 1;
    cumulativeDrivingHours = 0; 

    const drivingPickupToDropoff = distancePickupToDropoff / averageSpeed;
    processDrivingSegment(
      distancePickupToDropoff,
      drivingPickupToDropoff,
      pickupCoord,
      dropoffCoord,
      "Driving to dropoff location"
    );

    timeline.push({
      type: "dropoff",
      startTime: currentTime,
      duration: 1,
      description: "Dropoff stop (On Duty)",
      location: dropoffCoord,
    });
    currentTime += 1;

    const totalTripHours = currentTime;

    const cycleUsed = parseFloat(cycleUsedHours) || 0;
    const drivingOnlyHours = timeline
      .filter(
        (event) =>
          event.type === "driving" ||
          event.type === "pickup" ||
          event.type === "dropoff"
      )
      .reduce((sum, e) => sum + e.duration, 0);

    const totalHoursUsed = cycleUsed + drivingOnlyHours;
    const hoursRemaining = 70 - totalHoursUsed;
    const exceedsLimit = totalHoursUsed > 70;


    return NextResponse.json({
      message: "Route calculated successfully",
      distance,
      duration,
      distanceMiles: distanceMiles.toFixed(2),
      drivingHours: totalDrivingHours.toFixed(2),
      totalTripHours: totalTripHours.toFixed(2),
      currentCoord,
      pickupCoord,
      dropoffCoord,
      timeline,
      cycleUsed,
      totalHoursUsed: totalHoursUsed.toFixed(2),
      hoursRemaining: hoursRemaining.toFixed(2),
      exceedsLimit,
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json(
      { error: error.message || "Something went wrong" },
      { status: 500 }
    );
  }
}
