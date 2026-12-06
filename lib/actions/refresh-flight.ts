"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

import { revalidatePath } from "next/cache";

import {
  lookupFlight,
  normalizeFlightNumber,
  validateFlightDate,
} from "@/lib/flight-lookup";

// ======================================
// CHECK MISSING FLIGHT ERROR
// ======================================

function isMissingFlightError(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message === "No matching flight was found for this flight number."
  );
}

// ======================================
// REFRESH FLIGHT
// ======================================

export async function refreshFlight(flightId: string, tripId: string) {
  // ======================================
  // 1. AUTHENTICATION
  // ======================================

  const session = await auth();

  if (!session?.user?.id) {
    throw new Error("You must be signed in to refresh a flight.");
  }

  const userId = session.user.id;

  // ======================================
  // 2. VALIDATE REQUEST
  // ======================================

  if (
    typeof flightId !== "string" ||
    !flightId.trim() ||
    typeof tripId !== "string" ||
    !tripId.trim()
  ) {
    throw new Error("Invalid flight refresh request.");
  }

  // ======================================
  // 3. VERIFY FLIGHT OWNERSHIP
  // ======================================

  const flight = await prisma.flight.findFirst({
    where: {
      id: flightId,
      tripId,
      trip: {
        userId,
      },
    },
  });

  if (!flight) {
    throw new Error("Flight not found or access denied.");
  }

  // ======================================
  // 4. VALIDATE SAVED FLIGHT INFORMATION
  // ======================================

  const flightNumber = normalizeFlightNumber(flight.flightNumber);

  const departureDate = validateFlightDate(flight.departureDate);

  // ======================================
  // 5. HANDLE COMPLETED FLIGHTS
  // ======================================

  // Completed flights do not require additional
  // API requests. Ensure their details remain TBD.

  if (flight.status === "completed") {
    const result = await prisma.flight.updateMany({
      where: {
        id: flightId,
        tripId,
        trip: {
          userId,
        },
        updatedAt: flight.updatedAt,
      },
      data: {
        departureTime: null,
        departureTerminal: null,
        departureGate: null,

        arrivalDate: null,
        arrivalTime: null,
        arrivalTerminal: null,
        arrivalGate: null,
      },
    });

    if (result.count !== 1) {
      throw new Error(
        "The flight was changed or deleted. Please reload and try again.",
      );
    }

    revalidatePath(`/trips/${tripId}`);

    return {
      success: true,
      flightId,
      message: "This flight is already completed.",
    };
  }

  // ======================================
  // 6. LOOK UP LATEST FLIGHT INFORMATION
  // ======================================

  let flightDetails: Awaited<ReturnType<typeof lookupFlight>>;

  try {
    flightDetails = await lookupFlight(flightNumber, departureDate, {
      allowFallback: false,
    });
  } catch (error) {
    // Preserve saved information when AirLabs
    // cannot find the flight.

    if (isMissingFlightError(error)) {
      return {
        success: true,
        flightId,
        message:
          "No new flight information is available. Saved information has been preserved.",
      };
    }

    // Report actual API or network errors.

    throw error instanceof Error
      ? error
      : new Error("Could not retrieve updated flight information.");
  }

  // ======================================
  // 7. VERIFY RETURNED FLIGHT INFORMATION
  // ======================================

  if (
    flightDetails.flightNumber !== flightNumber ||
    flightDetails.departureDate !== departureDate
  ) {
    throw new Error("The returned flight does not match the saved flight.");
  }

  // ======================================
  // 8. PRESERVE CONFIRMED FLIGHT STATUS
  // ======================================

  // A scheduled result may belong to a different
  // occurrence when the original flight is no
  // longer available through AirLabs.

  const confirmedStatuses = ["landed", "en-route", "cancelled"];

  if (
    confirmedStatuses.includes(flight.status) &&
    flightDetails.status === "scheduled"
  ) {
    return {
      success: true,
      flightId,
      message:
        "No new flight information is available. Saved information has been preserved.",
    };
  }

  // ======================================
  // 9. UPDATE FLIGHT IN DATABASE
  // ======================================

  const result = await prisma.flight.updateMany({
    where: {
      id: flightId,
      tripId,
      trip: {
        userId,
      },
      updatedAt: flight.updatedAt,
    },
    data: {
      ...flightDetails,

      // Preserve known airport and airline information
      // when the latest API response is incomplete.

      airline:
        flightDetails.airline === "Unknown Airline"
          ? flight.airline
          : flightDetails.airline,

      departureAirport:
        flightDetails.departureAirport === "TBD"
          ? flight.departureAirport
          : flightDetails.departureAirport,

      arrivalAirport:
        flightDetails.arrivalAirport === "TBD"
          ? flight.arrivalAirport
          : flightDetails.arrivalAirport,
    },
  });

  if (result.count !== 1) {
    throw new Error(
      "The flight was changed or deleted while refreshing. Please reload and try again.",
    );
  }

  // ======================================
  // 10. REVALIDATE TRIP PAGE
  // ======================================

  revalidatePath(`/trips/${tripId}`);

  // ======================================
  // 11. RETURN SUCCESS
  // ======================================

  return {
    success: true,
    flightId,
    message: "Flight information updated successfully.",
  };
}
