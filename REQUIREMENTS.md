# Project Requirements: Trip Planner Website

## 1. Overview

A web application designed to help travelers plan their trips by creating personalized daily itineraries, tracking flight statuses, and saving travel plans to their accounts.

## 2. Requirements

- **Authentication:** Users must be able to securely authenticate using their GitHub account so their personalized travel data and itineraries are identified and persisted.
- **Trip Management & Search:** Users must be able to create, view, and edit multiple trips, view all saved trips on a dashboard, filter trips by trip name using case-insensitive search, and sort trips by date.
- **Destination & Location Management:** Users must be able to search places using a place name or address, add and edit locations with the option to assign a trip day, activity time, and note, and delete locations.
- **Itinerary Management:** Users must be able to reorder and move their saved location cards within or across trip days via drag-and-drop.
- **Interactive Map:** Users must be able to view an interactive map displaying pins at saved location coordinates.
- **Flight Tracking:** Users must be able to add, delete, and manually refresh flights using a flight number and departure date to view airline name, status (**Scheduled**, **On Time**, **Delayed**, **Early**, **Cancelled**, **En Route**, **Landed**, and **Completed**), departure/arrival dates and times, airports, terminals, and gates.

## 3. User Stories

- **As a** new traveler, **I want to** sign up for an account and log in **so that** my saved itineraries and preferences are stored for future visits.
- **As an** air traveler, **I want to** enter a flight number and departure date and manually refresh live flight status **so that** I can track accurate flight details within my trip.
- **As a** traveler exploring a new city, **I want to** search, add, edit, and delete locations with times and notes **so that** I can organize the places I plan to visit.
- **As a** trip organizer, **I want to** drag or assign my saved locations into daily schedules with chronological sorting **so that** I have a clear, day-by-day itinerary for my trip.
- **As a** multi-city traveler, **I want to** create multiple trips with unique names and dates **so that** I can keep my different travel plans organized and separated.
- **As a** traveler, **I want to** view and search my created trips **so that** I can quickly find, switch between, or review past and upcoming travel plans.

## 4. Out of Scope (Version 1.0)

- Direct booking integrations for hotels, flights, or rental cars.
- Collaborative real-time editing of itineraries with multiple users.
- Budget calculation and expense management tools.
