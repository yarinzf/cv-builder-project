# CV Builder (React + Express)

Full‑Stack **CV Builder** application developed with **React (Vite)**
and **Express**.

The server acts as the **single source of truth** and stores CV data in
server memory (no external database).

The project demonstrates a complete **Client--Server architecture**
including React UI, Express API, and optional AI‑powered text
improvement.

------------------------------------------------------------------------

# Technologies

## Frontend

-   React
-   React Router
-   Vite
-   Context API
-   Fetch API

## Backend

-   Node.js
-   Express

## AI Integration

-   OpenAI API

------------------------------------------------------------------------

# Required Functionality

## Frontend Routes

-   `/editor` --- Edit CV\
-   `/preview` --- Preview saved CV

## Backend API

-   `POST /api/cv/save` --- Save CV\
-   `GET /api/cv` --- Retrieve CV\
-   `POST /api/improve-summary` --- Improve summary text\
-   `POST /api/improve-experience` --- Improve experience text\
-   `GET /api/health` --- Health check

------------------------------------------------------------------------

# AI Features

This project includes optional **AI‑powered text improvement** for CV
content.

The AI can help improve:

-   Professional summary
-   Work experience descriptions
-   Military experience descriptions

## Enabling AI Features

To enable the AI functionality:

1.  Create a file named `.env` inside the `server` folder
2.  Add your OpenAI API key:  OPENAI_API_KEY=your_openai_api_key_here
3.  Restart the server.

### Important

The project works **even without an API key**.

If no `OPENAI_API_KEY` is provided:

-   The server will still run normally
-   All CV Builder features will work
-   AI text improvement will simply be disabled

------------------------------------------------------------------------

# Required Flow

1.  User edits CV in `/editor`
2.  Clicking **Save** sends data to `POST /api/cv/save`
3.  User is redirected to `/preview`
4.  `/preview` fetches data from `GET /api/cv`

Refreshing the page keeps the data since the server is the single source
of truth.

------------------------------------------------------------------------

# Preview Behavior

The `/preview` route loads the **latest saved CV** from the server
(`GET /api/cv`).

If a saved CV exists, the application automatically redirects to:  /preview/:id

This route renders the **fully styled preview page**.

This approach keeps the required `/preview` route for the assignment
while allowing the application to support previewing **multiple CVs by
ID**.

------------------------------------------------------------------------

# Bonus Features

-   Multiple CV management
-   CV list page (`/`)
-   Create new CV (`/editor/new`)
-   Preview by ID (`/preview/:id`)
-   Optional JSON file persistence

The required routes `/editor` and `/preview` fully comply with the
assignment.\
Bonus routes extend functionality but do not replace the required flow.

------------------------------------------------------------------------

# Project Structure

    client/   → React application (Vite)
    server/   → Express API

------------------------------------------------------------------------

# How to Run

## Server

    cd server
    npm install
    node index.js

Server runs on:

    http://localhost:3000

Health check:

    http://localhost:3000/api/health

------------------------------------------------------------------------

## Client

    cd client
    npm install
    npm run dev

------------------------------------------------------------------------

# Application URLs

    http://localhost:5173/            → Home (CV list)
    http://localhost:5173/editor      → CV Editor
    http://localhost:5173/preview → Assignment Preview (redirects to latest CV)

------------------------------------------------------------------------

# Notes

-   The backend stores CV data in **server memory**.
-   No external database is used.
-   The AI functionality is **optional** and requires an OpenAI API key.
-   The application will run normally even without AI enabled.
