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
// ADD FLIGHT
// ======================================

export async function addFlight(formData: FormData, tripId: string) {
  // ======================================
  // 1. AUTHENTICATION
  // ======================================

  const session = await auth();

  if (!session?.user?.id) {
    throw new Error("You must be signed in to add a flight.");
  }

  const userId = session.user.id;

  // ======================================
  // 2. VALIDATE TRIP ID
  // ======================================

  if (typeof tripId !== "string" || !tripId.trim()) {
    throw new Error("Invalid trip.");
  }

  // ======================================
  // 3. VERIFY TRIP OWNERSHIP
  // ======================================

  const trip = await prisma.trip.findFirst({
    where: {
      id: tripId,
      userId,
    },
    select: {
      id: true,
    },
  });

  if (!trip) {
    throw new Error("Trip not found or access denied.");
  }

  // ======================================
  // 4. READ AND VALIDATE FORM VALUES
  // ======================================

  const rawFlightNumber = formData.get("flightNumber");
  const rawFlightDate = formData.get("userFlightDate");

  if (
    typeof rawFlightNumber !== "string" ||
    typeof rawFlightDate !== "string"
  ) {
    throw new Error("Please enter a flight number and departure date.");
  }

  const flightNumber = normalizeFlightNumber(rawFlightNumber);
  const departureDate = validateFlightDate(rawFlightDate);

  // ======================================
  // 5. PREVENT DUPLICATE FLIGHTS
  // ======================================

  const existingFlight = await prisma.flight.findFirst({
    where: {
      tripId,
      flightNumber: {
        equals: flightNumber,
        mode: "insensitive",
      },
      departureDate,
    },
    select: {
      id: true,
    },
  });

  if (existingFlight) {
    throw new Error("This flight has already been added to your trip.");
  }

  // ======================================
  // 6. LOOK UP FLIGHT DETAILS
  // ======================================

  // lookupFlight handles:
  // - Flight matching
  // - Flight status calculation
  // - Estimated departure time
  // - TBD information
  // - Preserving the selected departure date

  const flightDetails = await lookupFlight(flightNumber, departureDate, {
    allowFallback: true,
  });

  // ======================================
  // 7. RECHECK OWNERSHIP AND DUPLICATES
  // ======================================

  await prisma.$transaction(async (tx) => {
    const ownedTrip = await tx.trip.findFirst({
      where: {
        id: tripId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!ownedTrip) {
      throw new Error("Trip not found or access denied.");
    }

    const duplicate = await tx.flight.findFirst({
      where: {
        tripId,
        flightNumber: {
          equals: flightNumber,
          mode: "insensitive",
        },
        departureDate,
      },
      select: {
        id: true,
      },
    });

    if (duplicate) {
      throw new Error("This flight has already been added to your trip.");
    }

    // ======================================
    // 8. SAVE FLIGHT
    // ======================================

    await tx.flight.create({
      data: {
        ...flightDetails,
        tripId,
      },
    });
  });

  // ======================================
  // 9. REVALIDATE TRIP PAGE
  // ======================================

  revalidatePath(`/trips/${tripId}`);

  // ======================================
  // 10. RETURN SUCCESS
  // ======================================

  return {
    success: true,
  };
}
