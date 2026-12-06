"use client";

import {
  Building2,
  CalendarDays,
  Clock3,
  DoorOpen,
  Plane,
  RefreshCw,
  Trash2,
} from "lucide-react";

import type { Flight } from "@/app/generated/prisma/client";

import { Button } from "@/components/ui/button";

// ======================================
// TYPES
// ======================================

interface FlightTicketCardProps {
  flight: Flight;
  onDelete: (flight: Flight) => void;
  onRefresh?: (flight: Flight) => void;
  isRefreshing?: boolean;
}

// ======================================
// DATE FORMATTING
// ======================================

function formatFlightDate(value: string | null) {
  if (!value) return "TBD";

  const date = value.trim().split(/[T ]/)[0];
  const parts = date.split("-");

  if (parts.length !== 3) return value;

  const [year, month, day] = parts;

  return `${month}/${day}/${year}`;
}

// ======================================
// TIME FORMATTING
// ======================================

function formatFlightTime(value: string | null) {
  if (!value) return "TBD";

  const [hours, minutes] = value.split(":").map(Number);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return value;
  }

  const period = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 || 12;

  return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
}

// ======================================
// NORMALIZE FLIGHT STATUS
// ======================================

function normalizeStatus(status: string): string {
  const normalized = status
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");

  switch (normalized) {
    case "cancel":
    case "canceled":
    case "cancelled":
      return "cancelled";

    case "delay":
    case "delayed":
      return "delay";

    case "active":
    case "enroute":
    case "en-route":
      return "en-route";

    default:
      return normalized || "scheduled";
  }
}

// ======================================
// FLIGHT STATUS STYLING
// ======================================

function getStatusStyle(status: string) {
  switch (status) {
    // Scheduled: more than 10 hours before departure.
    case "scheduled":
      return "bg-[#1E5DBC] text-[#DCEBFF]";

    // On Time: within the departure tracking window.
    case "on-time":
      return "bg-[#205B3A] text-[#D8F5DF]";

    // Early: estimated departure before scheduled.
    case "early":
      return "bg-[#F4D675] text-[#654B08]";

    // Delayed: estimated departure after scheduled.
    case "delay":
      return "bg-[#854019] text-[#FFE0BA]";

    // Cancelled: airline cancelled the flight.
    case "cancelled":
      return "bg-[#842D36] text-[#FFE0E3]";

    // En Route: flight is in progress.
    case "en-route":
      return "bg-[#684577] text-[#F5E4FF]";

    // Landed: arrival has been confirmed.
    case "landed":
      return "bg-[#176B68] text-[#D5F5EF]";

    // Completed: more than 24 hours after arrival.
    case "completed":
      return "bg-[#484B55] text-[#F0F0F4]";

    default:
      return "bg-[#55534B] text-[#F2EFE6]";
  }
}

// ======================================
// FORMAT STATUS LABEL
// ======================================

function formatStatus(status: string) {
  switch (status) {
    case "scheduled":
      return "Scheduled";

    case "on-time":
      return "On Time";

    case "early":
      return "Early";

    case "delay":
      return "Delayed";

    case "cancelled":
      return "Cancelled";

    case "en-route":
      return "En Route";

    case "landed":
      return "Landed";

    case "completed":
      return "Completed";

    default:
      return status
        .replace(/-/g, " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
  }
}

// ======================================
// SHARED HEADER BUTTON STYLING
// ======================================

const headerActionButtonClass =
  "h-10 w-10 shrink-0 rounded-lg " +
  "!border-0 !bg-transparent !shadow-none " +
  "transition-colors duration-200 " +
  "hover:!bg-[#EAD9AC] " +
  "focus-visible:!outline-none " +
  "focus-visible:!ring-0 " +
  "data-[state=open]:!bg-[#EAD9AC] " +
  "disabled:cursor-not-allowed disabled:opacity-50";

// ======================================
// FLIGHT TICKET CARD
// ======================================

export default function FlightTicketCard({
  flight,
  onDelete,
  onRefresh,
  isRefreshing = false,
}: FlightTicketCardProps) {
  // ======================================
  // FLIGHT STATUS
  // ======================================

  const flightStatus = normalizeStatus(flight.status || "scheduled");

  const isCompleted = flightStatus === "completed";

  // ======================================
  // DETERMINE DISPLAY INFORMATION
  // ======================================

  // Completed, Scheduled, and Cancelled flights
  // display TBD for time, terminal, gate, and
  // arrival date information.

  const showTBD =
    flightStatus === "completed" ||
    flightStatus === "scheduled" ||
    flightStatus === "cancelled";

  // Always preserve the user's departure date.
  const departureDate = flight.departureDate;

  // Departure information.
  const departureTime = showTBD ? null : flight.departureTime;

  const departureTerminal = showTBD ? null : flight.departureTerminal;

  const departureGate = showTBD ? null : flight.departureGate;

  // Arrival information.
  const arrivalDate = showTBD ? null : flight.arrivalDate;

  const arrivalTime = showTBD ? null : flight.arrivalTime;

  const arrivalTerminal = showTBD ? null : flight.arrivalTerminal;

  const arrivalGate = showTBD ? null : flight.arrivalGate;

  // ======================================
  // RENDER
  // ======================================

  return (
    <div className="overflow-hidden rounded-2xl border border-brand-olive/25 bg-white shadow-sm transition-shadow hover:shadow-lg">
      {/* ====================================== */}
      {/* FLIGHT HEADER */}
      {/* ====================================== */}

      <div className="bg-secondary px-5 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          {/* ====================================== */}
          {/* AIRLINE INFORMATION */}
          {/* ====================================== */}

          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="min-w-0 flex-1">
              {/* Airline + Flight Number */}
              <p className="break-words font-semibold leading-snug text-foreground">
                {flight.airline || "Airline TBD"}
                {" · "}
                {flight.flightNumber
                  ? `Flight ${flight.flightNumber}`
                  : "Flight TBD"}
              </p>

              {/* Flight Status */}
              <div className="mt-3 flex items-center">
                <span
                  className={`inline-flex items-center rounded-full px-4 py-1.5 text-sm font-semibold ${getStatusStyle(
                    flightStatus,
                  )}`}
                >
                  {formatStatus(flightStatus)}
                </span>
              </div>
            </div>
          </div>

          {/* ====================================== */}
          {/* HEADER ACTION BUTTONS */}
          {/* ====================================== */}

          <div className="flex shrink-0 items-center gap-1">
            {/* Refresh Button */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isRefreshing || !onRefresh || isCompleted}
              onClick={() => onRefresh?.(flight)}
              aria-label={`Refresh flight ${flight.flightNumber}`}
              title={
                isCompleted
                  ? "This flight is completed"
                  : "Refresh flight information"
              }
              className={`${headerActionButtonClass} text-brand-orange`}
            >
              <RefreshCw
                className={`h-5 w-5 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </Button>

            {/* Delete Button */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isRefreshing}
              onClick={() => onDelete(flight)}
              aria-label={`Delete flight ${flight.flightNumber}`}
              title="Delete flight"
              className={`${headerActionButtonClass} text-destructive`}
            >
              <Trash2 className="h-5 w-5 text-destructive/75" />
            </Button>
          </div>
        </div>
      </div>

      {/* ====================================== */}
      {/* AIRPORT ROUTE */}
      {/* ====================================== */}

      <div className="px-5 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          {/* Departure Airport */}
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
              {flight.departureAirport || "TBD"}
            </p>
          </div>

          {/* Flight Route */}
          <div className="flex flex-1 items-center gap-2 text-brand-orange">
            <div className="h-px flex-1 bg-brand-olive/30" />

            <Plane className="h-5 w-5 shrink-0" />

            <div className="h-px flex-1 bg-brand-olive/30" />
          </div>

          {/* Arrival Airport */}
          <div className="min-w-0 flex-1 text-right">
            <p className="text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
              {flight.arrivalAirport || "TBD"}
            </p>
          </div>
        </div>

        {/* ====================================== */}
        {/* TICKET DIVIDER */}
        {/* ====================================== */}

        <div className="my-5 border-t border-dashed border-brand-olive/35" />

        {/* ====================================== */}
        {/* FLIGHT DATES, TIMES, TERMINALS, GATES */}
        {/* ====================================== */}

        <div className="grid grid-cols-1 gap-y-5 lg:grid-cols-2 lg:gap-y-0">
          {/* ====================================== */}
          {/* DEPARTURE DETAILS */}
          {/* ====================================== */}

          <div className="min-w-0 lg:border-r lg:border-brand-olive/30 lg:pr-5">
            <p className="mb-5 text-sm font-semibold uppercase tracking-wider text-brand-olive">
              Departure
            </p>

            <div className="grid grid-cols-2 gap-x-4 gap-y-5">
              {/* ====================================== */}
              {/* DATE AND TIME */}
              {/* ====================================== */}

              <div className="min-w-0 space-y-5">
                <p className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-brand-ink">
                  <CalendarDays className="h-4 w-4 shrink-0 text-brand-orange" />

                  {formatFlightDate(departureDate)}
                </p>

                <p className="flex items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
                  <Clock3 className="h-4 w-4 shrink-0 text-brand-orange" />

                  {formatFlightTime(departureTime)}
                </p>
              </div>

              {/* ====================================== */}
              {/* TERMINAL AND GATE */}
              {/* ====================================== */}

              <div className="min-w-0 space-y-5">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Building2 className="h-4 w-4 shrink-0 text-brand-orange" />

                  <span>Terminal {departureTerminal || "TBD"}</span>
                </p>

                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <DoorOpen className="h-4 w-4 shrink-0 text-brand-orange" />

                  <span>Gate {departureGate || "TBD"}</span>
                </p>
              </div>
            </div>
          </div>

          {/* ====================================== */}
          {/* ARRIVAL DETAILS */}
          {/* ====================================== */}

          <div
            className={
              "min-w-0 " +
              "border-t-2 border-brand-olive/50 " +
              "pt-6 " +
              "lg:border-t-0 " +
              "lg:border-l-2 lg:border-brand-olive/40 " +
              "lg:pl-6 lg:pt-0"
            }
          >
            <p className="mb-5 text-sm font-semibold uppercase tracking-wider text-brand-olive">
              Arrival
            </p>

            <div className="grid grid-cols-2 gap-x-4 gap-y-5">
              {/* ====================================== */}
              {/* DATE AND TIME */}
              {/* ====================================== */}

              <div className="min-w-0 space-y-5">
                <p className="flex items-center gap-2 whitespace-nowrap text-sm font-medium text-brand-ink">
                  <CalendarDays className="h-4 w-4 shrink-0 text-brand-orange" />

                  {formatFlightDate(arrivalDate)}
                </p>

                <p className="flex items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
                  <Clock3 className="h-4 w-4 shrink-0 text-brand-orange" />

                  {formatFlightTime(arrivalTime)}
                </p>
              </div>

              {/* ====================================== */}
              {/* TERMINAL AND GATE */}
              {/* ====================================== */}

              <div className="min-w-0 space-y-5">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Building2 className="h-4 w-4 shrink-0 text-brand-orange" />

                  <span>Terminal {arrivalTerminal || "TBD"}</span>
                </p>

                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <DoorOpen className="h-4 w-4 shrink-0 text-brand-orange" />

                  <span>Gate {arrivalGate || "TBD"}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
