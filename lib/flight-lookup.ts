import "server-only";

// ======================================
// TYPES
// ======================================

export type FlightStatus =
  | "completed"
  | "scheduled"
  | "on-time"
  | "delay"
  | "early"
  | "cancelled"
  | "en-route"
  | "landed";

export interface FlightLookupResult {
  flightNumber: string;
  airline: string;

  departureAirport: string;
  departureDate: string;
  departureTime: string | null;
  departureTerminal: string | null;
  departureGate: string | null;

  arrivalAirport: string;
  arrivalDate: string | null;
  arrivalTime: string | null;
  arrivalTerminal: string | null;
  arrivalGate: string | null;

  status: FlightStatus;
}

export interface FlightLookupOptions {
  allowFallback?: boolean;
}

interface AirLabsFlight {
  flight_iata?: string | null;
  airline_name?: string | null;
  airline_iata?: string | null;

  dep_iata?: string | null;
  arr_iata?: string | null;

  dep_terminal?: string | null;
  dep_gate?: string | null;

  arr_terminal?: string | null;
  arr_gate?: string | null;

  dep_time?: string | null;
  arr_time?: string | null;

  dep_time_ts?: number | null;
  arr_time_ts?: number | null;

  dep_time_utc?: string | null;
  arr_time_utc?: string | null;

  dep_estimated?: string | null;
  dep_estimated_ts?: number | null;

  dep_estimate?: string | null;
  dep_estimate_ts?: number | null;

  arr_estimated?: string | null;
  arr_estimated_ts?: number | null;

  dep_actual?: string | null;
  dep_actual_ts?: number | null;

  arr_actual?: string | null;
  arr_actual_ts?: number | null;

  status?: string | null;
}

interface AirLabsResponse {
  response?: AirLabsFlight | AirLabsFlight[] | null;

  error?:
    | {
        message?: string;
        code?: string | number;
      }
    | string;
}

// ======================================
// CONSTANTS
// ======================================

const AIRLABS_FLIGHT_API_URL = "https://airlabs.co/api/v9/flight";

const AIRLABS_SCHEDULES_API_URL = "https://airlabs.co/api/v9/schedules";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const REQUEST_TIMEOUT_MS = 15000;

const HOUR_SECONDS = 60 * 60;
const DAY_SECONDS = 24 * HOUR_SECONDS;

const SCHEDULED_THRESHOLD = 10 * HOUR_SECONDS;
const COMPLETED_THRESHOLD = 24 * DAY_SECONDS;

// ======================================
// VALIDATION
// ======================================

export function normalizeFlightNumber(flightNumber: string): string {
  const normalized = flightNumber.trim().toUpperCase().replace(/\s+/g, "");

  if (
    !normalized ||
    normalized.length > 20 ||
    !/^[A-Z0-9]+$/.test(normalized)
  ) {
    throw new Error("Please enter a valid flight number.");
  }

  return normalized;
}

export function validateFlightDate(date: string): string {
  const normalized = date.trim();

  if (!DATE_PATTERN.test(normalized)) {
    throw new Error("Please enter a valid departure date.");
  }

  const [year, month, day] = normalized.split("-").map(Number);

  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new Error("Please enter a valid departure date.");
  }

  return normalized;
}

// ======================================
// DATE AND TIME HELPERS
// ======================================

function parseAirLabsDateTime(value: string | null | undefined): {
  date: string | null;
  time: string | null;
} {
  if (!value) {
    return {
      date: null,
      time: null,
    };
  }

  const [datePart, timePart] = value.trim().split(/[T ]/);

  const date = datePart && DATE_PATTERN.test(datePart) ? datePart : null;

  const candidateTime = timePart?.slice(0, 5) ?? "";

  const time = TIME_PATTERN.test(candidateTime) ? candidateTime : null;

  return {
    date,
    time,
  };
}

function toComparableDateTime(value: string | null | undefined): string | null {
  const parsed = parseAirLabsDateTime(value);

  if (!parsed.date || !parsed.time) {
    return null;
  }

  return `${parsed.date}T${parsed.time}`;
}

function toValidUnixSeconds(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;
}

function parseUtcTimestamp(value: string | null | undefined): number | null {
  const parsed = toComparableDateTime(value);

  if (!parsed) {
    return null;
  }

  const timestamp = Date.parse(`${parsed}:00Z`);

  return Number.isFinite(timestamp) ? timestamp / 1000 : null;
}

function getDepartureTimestamp(flight: AirLabsFlight): number | null {
  return (
    toValidUnixSeconds(flight.dep_time_ts) ??
    parseUtcTimestamp(flight.dep_time_utc)
  );
}

function getArrivalTimestamp(flight: AirLabsFlight): number | null {
  return (
    toValidUnixSeconds(flight.arr_actual_ts) ??
    toValidUnixSeconds(flight.arr_estimated_ts) ??
    toValidUnixSeconds(flight.arr_time_ts) ??
    parseUtcTimestamp(flight.arr_time_utc)
  );
}

function getDateDifference(
  requestedDate: string,
  returnedDate: string,
): number {
  const requested = Date.parse(`${requestedDate}T00:00:00Z`);
  const returned = Date.parse(`${returnedDate}T00:00:00Z`);

  return (requested - returned) / 1000;
}

// ======================================
// FLIGHT STATUS
// ======================================

function calculateFlightStatus(
  flight: AirLabsFlight,
  requestedDate: string,
): FlightStatus {
  const now = Math.floor(Date.now() / 1000);

  const returnedDate = parseAirLabsDateTime(flight.dep_time).date;

  const departureTimestamp = getDepartureTimestamp(flight);
  const arrivalTimestamp = getArrivalTimestamp(flight);

  const isSameDate = returnedDate === requestedDate;

  // --------------------------------------
  // Different flight occurrence
  // --------------------------------------

  if (!isSameDate) {
    if (returnedDate) {
      const dateDifference = getDateDifference(requestedDate, returnedDate);

      // Approximate the requested occurrence using
      // the returned flight's schedule.
      const projectedArrival =
        arrivalTimestamp !== null ? arrivalTimestamp + dateDifference : null;

      if (
        projectedArrival !== null &&
        now > projectedArrival + COMPLETED_THRESHOLD
      ) {
        return "completed";
      }
    }

    // Do not apply live status or details from
    // another departure date.
    return "scheduled";
  }

  // --------------------------------------
  // 1. Completed
  // --------------------------------------

  if (
    arrivalTimestamp !== null &&
    now > arrivalTimestamp + COMPLETED_THRESHOLD
  ) {
    return "completed";
  }

  // --------------------------------------
  // 2. Scheduled
  // --------------------------------------

  if (
    departureTimestamp !== null &&
    departureTimestamp - now > SCHEDULED_THRESHOLD
  ) {
    return "scheduled";
  }

  const apiStatus = flight.status
    ?.trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");

  // --------------------------------------
  // 3. Cancelled
  // --------------------------------------

  if (
    apiStatus === "cancel" ||
    apiStatus === "cancelled" ||
    apiStatus === "canceled"
  ) {
    return "cancelled";
  }

  // --------------------------------------
  // 4. Landed
  // --------------------------------------

  if (
    apiStatus === "landed" ||
    Boolean(flight.arr_actual?.trim()) ||
    toValidUnixSeconds(flight.arr_actual_ts) !== null
  ) {
    return "landed";
  }

  // --------------------------------------
  // 5. En Route
  // --------------------------------------

  if (
    apiStatus === "en-route" ||
    apiStatus === "enroute" ||
    apiStatus === "active"
  ) {
    return "en-route";
  }

  // Without a reliable departure timestamp,
  // the 10-hour window cannot be verified.
  if (departureTimestamp === null) {
    return "scheduled";
  }

  // --------------------------------------
  // 6. Delay / 7. Early
  // --------------------------------------

  const estimatedTimestamp =
    toValidUnixSeconds(flight.dep_estimated_ts) ??
    toValidUnixSeconds(flight.dep_estimate_ts);

  if (estimatedTimestamp !== null) {
    if (estimatedTimestamp > departureTimestamp) {
      return "delay";
    }

    if (estimatedTimestamp < departureTimestamp) {
      return "early";
    }
  } else {
    const scheduledDeparture = toComparableDateTime(flight.dep_time);

    const estimatedDeparture = toComparableDateTime(
      flight.dep_estimated ?? flight.dep_estimate,
    );

    if (scheduledDeparture && estimatedDeparture) {
      if (estimatedDeparture > scheduledDeparture) {
        return "delay";
      }

      if (estimatedDeparture < scheduledDeparture) {
        return "early";
      }
    }
  }

  // --------------------------------------
  // 8. On Time
  // --------------------------------------

  return "on-time";
}

// ======================================
// MATCH FLIGHT
// ======================================

function findMatchingFlight(
  flights: AirLabsFlight[],
  requestedFlightNumber: string,
  requestedDate: string,
): AirLabsFlight | null {
  const matchingFlights = flights.filter((flight) => {
    const returnedNumber = flight.flight_iata
      ?.trim()
      .toUpperCase()
      .replace(/\s+/g, "");

    return returnedNumber === requestedFlightNumber;
  });

  // Prioritize the exact departure date.
  const exactMatch = matchingFlights.find((flight) => {
    const departure = parseAirLabsDateTime(flight.dep_time);

    return departure.date === requestedDate;
  });

  if (exactMatch) {
    return exactMatch;
  }

  // Otherwise, select the closest available occurrence
  // for reference airline and airport information.
  return (
    matchingFlights
      .map((flight) => {
        const date = parseAirLabsDateTime(flight.dep_time).date;

        return {
          flight,
          difference: date
            ? Math.abs(getDateDifference(requestedDate, date))
            : Infinity,
        };
      })
      .sort((a, b) => a.difference - b.difference)[0]?.flight ?? null
  );
}

// ======================================
// FALLBACK FLIGHT
// ======================================

function createFallbackFlight(
  flightNumber: string,
  departureDate: string,
): FlightLookupResult {
  return {
    flightNumber,
    airline: "Unknown Airline",

    departureAirport: "TBD",
    departureDate,
    departureTime: null,
    departureTerminal: null,
    departureGate: null,

    arrivalAirport: "TBD",
    arrivalDate: null,
    arrivalTime: null,
    arrivalTerminal: null,
    arrivalGate: null,

    // No arrival timestamp is available to confirm
    // that the flight should be completed.
    status: "scheduled",
  };
}

// ======================================
// AIRLABS FETCH HELPER
// ======================================

async function fetchAirLabsEndpoint(
  baseUrl: string,
  flightNumber: string,
  apiKey: string,
): Promise<AirLabsFlight[]> {
  const params = new URLSearchParams({
    flight_iata: flightNumber,
    api_key: apiKey,
  });

  const url = `${baseUrl}?${params.toString()}`;

  let response: Response;

  try {
    response = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new Error("Could not connect to AirLabs. Please try again.");
  }

  if (!response.ok) {
    throw new Error(
      "Flight lookup is temporarily unavailable. Please try again.",
    );
  }

  let data: AirLabsResponse;

  try {
    data = (await response.json()) as AirLabsResponse;
  } catch {
    throw new Error("AirLabs returned an invalid response.");
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("AirLabs returned an invalid response.");
  }

  if (data.error) {
    const message =
      typeof data.error === "string" ? data.error : data.error.message;

    throw new Error(
      message
        ? `Flight lookup failed: ${message}`
        : "Flight lookup failed. Please try again.",
    );
  }

  return Array.isArray(data.response)
    ? data.response
    : data.response
      ? [data.response]
      : [];
}

// ======================================
// FORMAT FLIGHT RESULT
// ======================================

function formatFlightResult(
  flight: AirLabsFlight,
  flightNumber: string,
  departureDate: string,
): FlightLookupResult {
  const status = calculateFlightStatus(flight, departureDate);

  const hideDetails =
    status === "completed" || status === "scheduled" || status === "cancelled";

  const departure = parseAirLabsDateTime(flight.dep_time);
  const arrival = parseAirLabsDateTime(flight.arr_time);

  const estimatedDeparture = parseAirLabsDateTime(
    flight.dep_estimated ?? flight.dep_estimate,
  );

  // Use estimated departure time for Delay and Early.
  const departureTime =
    status === "delay" || status === "early"
      ? estimatedDeparture.time
      : departure.time;

  return {
    flightNumber,

    airline:
      flight.airline_name?.trim() ||
      flight.airline_iata?.trim() ||
      "Unknown Airline",

    departureAirport: flight.dep_iata?.trim() || "TBD",

    // Always preserve the user's selected date.
    departureDate,

    departureTime: hideDetails ? null : departureTime,

    departureTerminal: hideDetails ? null : flight.dep_terminal?.trim() || null,

    departureGate: hideDetails ? null : flight.dep_gate?.trim() || null,

    arrivalAirport: flight.arr_iata?.trim() || "TBD",

    arrivalDate: hideDetails ? null : arrival.date,

    arrivalTime: hideDetails ? null : arrival.time,

    arrivalTerminal: hideDetails ? null : flight.arr_terminal?.trim() || null,

    arrivalGate: hideDetails ? null : flight.arr_gate?.trim() || null,

    status,
  };
}

// ======================================
// SHARED AIRLABS LOOKUP
// ======================================

export async function lookupFlight(
  flightNumber: string,
  departureDate: string,
  options: FlightLookupOptions = {},
): Promise<FlightLookupResult> {
  const normalizedFlightNumber = normalizeFlightNumber(flightNumber);

  const normalizedDate = validateFlightDate(departureDate);

  const allowFallback = options.allowFallback ?? false;

  const apiKey = process.env.AIRLABS_API_KEY;

  if (!apiKey) {
    throw new Error("AirLabs API key is missing.");
  }

  const flights: AirLabsFlight[] = [];
  let successfulRequests = 0;
  let lookupError: unknown;

  // --------------------------------------
  // 1. Check live flight endpoint
  // --------------------------------------

  try {
    const liveFlights = await fetchAirLabsEndpoint(
      AIRLABS_FLIGHT_API_URL,
      normalizedFlightNumber,
      apiKey,
    );

    flights.push(...liveFlights);
    successfulRequests++;
  } catch (error) {
    lookupError = error;
  }

  let matchingFlight = findMatchingFlight(
    flights,
    normalizedFlightNumber,
    normalizedDate,
  );

  const hasExactMatch =
    matchingFlight !== null &&
    parseAirLabsDateTime(matchingFlight.dep_time).date === normalizedDate;

  // --------------------------------------
  // 2. Check schedules if no exact match
  // --------------------------------------

  if (!hasExactMatch) {
    try {
      const scheduledFlights = await fetchAirLabsEndpoint(
        AIRLABS_SCHEDULES_API_URL,
        normalizedFlightNumber,
        apiKey,
      );

      flights.push(...scheduledFlights);
      successfulRequests++;
    } catch (error) {
      lookupError = error;
    }

    matchingFlight = findMatchingFlight(
      flights,
      normalizedFlightNumber,
      normalizedDate,
    );
  }

  // --------------------------------------
  // 3. Handle API failures
  // --------------------------------------

  if (successfulRequests === 0) {
    throw lookupError instanceof Error
      ? lookupError
      : new Error("Flight lookup failed. Please try again.");
  }

  // --------------------------------------
  // 4. Handle missing flight
  // --------------------------------------

  if (!matchingFlight) {
    if (allowFallback) {
      return createFallbackFlight(normalizedFlightNumber, normalizedDate);
    }

    throw new Error("No matching flight was found for this flight number.");
  }

  // --------------------------------------
  // 5. Return formatted flight
  // --------------------------------------

  return formatFlightResult(
    matchingFlight,
    normalizedFlightNumber,
    normalizedDate,
  );
}
