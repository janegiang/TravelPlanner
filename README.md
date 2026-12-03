<!-- # Travel Planner


A web application that helps users plan, organize, and keep track of their future trips in one convenient place.


## Overview


Travel Planner allows users to build and manage their travel plans by saving destinations, creating personalize itineraries, and keeping important flight information organized.


The goal is to make trip planning simple by bringing destinations, schedules, and flight details together in one place.


## Features


### 📍Save Locations


- Search for and save locations that users want to visit.
- Keep a collection of potential destinations for future trips.
- Visualize saved locations with interactive maps.


### 🗓️ Create an Itineraty


- Create an itinerary for each trip.
- Add saved locations and activities to an itinerary.
- Organize plans by date and time.


### ✈️ Flight Information


- Add flight information to a trip.
- Store departure and arrival details.
- Track scheduled departure and arrival times.
- View the current flight status.
- Keep flight information alongside the rest of the itinerary.


## How It Works


1. Create a trip


  Start by creating a new trip and providing basic information such as the destination and travel dates.


2. Add flight information


  Enter your flight details to keep departure time, arrival time, and flight status accessible from your trip.


3. Save locations


  Add destinations and places you'd like to visit during your trip.


4. Visualize your trip


  View your saved locations as pins on a map and organize them into your itinerary.


5. Build your itinerary


  Organize saved locations and activities into a day-by-day itinerary.


6. Manage your trip


  Return to your trip at any time to update locations, itinerary items, or flight information.


## Tech Stack


- Frontend: [Javascript / Typescript / HTML / CSS]
- Backend: [Node.js]
- Database: [ ]
- APIs: [ ]
- Deployment: [ ]


## Project Structure


```text
travel-planner/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── ...
├── public/
├── README.md
└── package.json
``` -->

# Trip Planner

Trip Planner is a web application that helps travelers plan, organize, and manage their trips in one convenient place. Users can create personalized itineraries, save locations, view interactive maps, and track flight information.

## Features

- **Authentication:** Securely sign in using a GitHub account.
- **Trip Management:** Create, edit, search, and sort trips.
- **Location Management:** Search, add, edit, and delete locations with activity times and notes.
- **Personalized Itinerary:** Organize activities into daily schedules using drag-and-drop functionality.
- **Interactive Map:** Visualize saved locations as pins on Google Maps.
- **Flight Tracking:** Add flights, view flight details, and manually refresh flight statuses.

## Live Website

Open [the Trip Planner website](https://travel-planner-sand-theta.vercel.app) in your browser and sign in with your GitHub account.

## How to Use

1. **Sign In**

   Open the website and sign in using your GitHub account.

2. **Create a Trip**

   Enter your trip name, description, travel dates, and an optional cover image.

3. **Add Flight Information**

   Enter your flight number and departure date to retrieve flight details and track its status.

4. **Save Locations**

   Search for places you want to visit and add them to your trip with optional times and notes.

5. **Build Your Itinerary**

   Assign locations to different trip days and organize your daily activities using drag-and-drop.

6. **Explore the Map**

   View your saved locations on an interactive map.

7. **Create More Trips**

   Repeat the trip creation and planning process to organize additional trips.

8. **Manage Your Trips**

   Return to your dashboard at any time to view, search, sort, or update your saved trips.

## Technologies Used

| Category                 | Technologies                          |
| ------------------------ | ------------------------------------- |
| Frontend                 | Next.js, React, TypeScript            |
| Styling                  | Tailwind CSS, shadcn/ui, Lucide React |
| Backend                  | Next.js, Node.js                      |
| Database Management      | Neon, Prisma ORM                      |
| Authentication           | Auth.js (NextAuth.js), GitHub OAuth   |
| Maps and Location Search | Google Maps API, Google Places API    |
| Flight Information       | AirLabs API                           |
| Image Upload             | UploadThing                           |
| Drag-and-Drop            | dnd-kit                               |
| Deployment               | Vercel                                |

## Project Requirements

For detailed project requirements, user stories, and project scope, please refer to [REQUIREMENTS.md](./REQUIREMENTS.md).
