Here is the full README as a single block:

```markdown
# Family Hub

A self-hosted family dashboard built with Next.js, Supabase, and Google Calendar. Designed to run as a fullscreen kiosk on a wall-mounted iPad or tablet.

## Features

- Month and week calendar views with color-coded Google Calendars per family member
- 3-day scrollable day planner for mobile
- Live weather and clock
- Family to-do list with per-person filtering
- Dinner planner
- Shared grocery list with real-time sync
- Kids daily tasks with streaks and progress tracking
- Photo screensaver with clock after 5 minutes of inactivity
- PIN gate with 30-day unlock persistence
- Fully responsive -- tablet dashboard and mobile layout
- iPhone/iPad PWA support with fullscreen home screen mode

---

## Prerequisites

- [Node.js](https://nodejs.org) 18+
- [Vercel](https://vercel.com) account
- [Supabase](https://supabase.com) account
- [Google Cloud Console](https://console.cloud.google.com) project with Calendar API enabled
- [OpenWeatherMap](https://openweathermap.org/api) API key (free tier works)

---

## Environment Variables

Create a `.env.local` file in the project root with the following:

    GOOGLE_CLIENT_ID=
    GOOGLE_CLIENT_SECRET=
    NEXT_PUBLIC_SUPABASE_URL=
    NEXT_PUBLIC_SUPABASE_ANON_KEY=
    SUPABASE_SERVICE_ROLE_KEY=
    WEATHER_API_KEY=
    NEXT_PUBLIC_APP_URL=https://your-deployment-url.vercel.app

Set the same variables in your Vercel project dashboard under Settings -> Environment Variables.

---

## Supabase Setup

### Tables

Run the following in the Supabase SQL editor:

    create table config (
      key text primary key,
      value text
    );

    create table google_tokens (
      id text primary key,
      access_token text,
      refresh_token text,
      expiry_date bigint
    );

    create table tasks (
      id uuid default gen_random_uuid() primary key,
      title text not null,
      assigned_to text,
      completed boolean default false,
      created_at timestamptz default now()
    );

    create table meals (
      id uuid default gen_random_uuid() primary key,
      meal_date date unique,
      title text
    );

    create table grocery_items (
      id uuid default gen_random_uuid() primary key,
      name text not null,
      checked boolean default false,
      added_by text,
      created_at timestamptz default now()
    );

    create table kid_tasks (
      id uuid default gen_random_uuid() primary key,
      assigned_to text not null,
      title text not null,
      active boolean default true,
      created_at timestamptz default now()
    );

    create table task_completions (
      id uuid default gen_random_uuid() primary key,
      task_id uuid references kid_tasks(id) on delete cascade,
      completed_date date not null,
      unique(task_id, completed_date)
    );

    create table photos (
      id uuid default gen_random_uuid() primary key,
      url text not null,
      created_at timestamptz default now()
    );

### PIN

Insert your PIN into the config table:

    insert into config (key, value) values ('pin', 'YOUR_PIN');

### Storage

1. Go to Supabase dashboard -> Storage -> New bucket
2. Name it `photos`, set to **public**
3. Run the following policies in the SQL editor:

    create policy "Public read photos"
    on storage.objects for select
    using ( bucket_id = 'photos' );

    create policy "Anon upload photos"
    on storage.objects for insert
    to anon
    with check ( bucket_id = 'photos' );

### Row Level Security

Enable RLS on all tables. The app uses the service role key in API routes to bypass RLS server-side.

---

## Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select an existing one
3. Enable the **Google Calendar API**
4. Go to APIs & Services -> Credentials -> Create Credentials -> OAuth 2.0 Client ID
5. Set application type to **Web application**
6. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth`
   - `https://your-deployment-url.vercel.app/api/auth`
7. Copy the Client ID and Client Secret into your environment variables

To authorize the app with your Google account, visit:

    https://your-deployment-url.vercel.app/api/auth

---

## Calendar Setup

Edit `config/calendars.js` to add your calendar IDs and family member colors:

    export const CALENDARS = [
      {
        id: 'your-email@gmail.com',
        label: 'Your Name',
        color: '#4A7FA5',
      },
      // Add more family members...
    ]

You can find a calendar ID in Google Calendar under Settings -> click the calendar -> Integrate calendar -> Calendar ID.

For shared family calendars, the calendar owner must share them with the Google account used for OAuth. The OAuth token will then be able to read those calendars.

---

## Local Development

    npm install
    npm run dev

Access at `http://localhost:3000`.

To test on iPhone or iPad over your local network:

    ipconfig getifaddr en0

Then open `http://[your-ip]:3000` in Safari on your device.

---

## Deployment

    npx vercel@53 --prod

---

## iPad Kiosk Setup

1. Open the deployed URL in Safari on your iPad
2. Authorize Google OAuth by visiting `/api/auth`
3. Tap the share button in Safari -> **Add to Home Screen**
4. Launch from the home screen icon -- the app will open fullscreen with no browser chrome
5. Go to **Settings -> Display & Brightness -> Auto-Lock -> Never** to keep the display on

The app includes a photo screensaver that activates after 5 minutes of inactivity. To add screensaver photos, visit `/admin` from any device.

---

## Screensaver Photos

Navigate to `/admin` on any device to upload photos to the screensaver rotation. Photos are stored in Supabase Storage and cycle every 20 seconds with a crossfade transition.

---

## Weather

Weather is currently hardcoded to Austin, TX coordinates in `components/WeatherClock.jsx` and `app/api/weather/route.js`. Update the `lat` and `lon` values to your location.

---

## Project Structure

    family-hub-v2/
      app/
        layout.js                   -- root layout, PIN gate, screensaver wrapper
        page.js                     -- tab controller, tablet/mobile split at 768px
        globals.css                 -- global styles
        admin/
          page.js                   -- screensaver photo upload UI
        api/
          auth/route.js             -- Google OAuth callback
          calendar/route.js         -- fetches Google Calendar events
          weather/route.js          -- current weather and 3-day forecast
          pin/route.js              -- PIN validation
          tasks/route.js            -- family to-do list CRUD
          meals/route.js            -- dinner planner CRUD
          grocery/route.js          -- grocery list CRUD
          kid-tasks/route.js        -- kids tasks and completions CRUD
          photos/route.js           -- screensaver photo management
      components/
        PinGate.jsx                 -- PIN entry with 30-day localStorage persistence
        ScreensaverWrapper.jsx      -- idle context provider
        Screensaver.jsx             -- photo slideshow with clock
        BottomNav.jsx               -- 5-tab navigation
        WeatherClock.jsx            -- clock, current weather, 2-day forecast
        CalendarView.jsx            -- month grid calendar
        TabletWeekView.jsx          -- week view for tablet
        TodoList.jsx                -- family to-do list
        MealPlanner.jsx             -- weekly dinner planner
        WeekStrip.jsx               -- mobile 3-day scrollable day planner
        screens/
          GroceryList.jsx           -- shared grocery list
          KidsTasks.jsx             -- kids daily tasks and streaks
          TodoTab.jsx               -- full-screen to-do tab
          Dinners.jsx               -- full-screen dinners tab
      config/
        calendars.js                -- calendar IDs, labels, colors
      lib/
        supabase.js                 -- Supabase client (anon + service role)
        google.js                   -- Google OAuth client and token refresh
        useWindowWidth.js           -- responsive layout hook

---

## Stack

- **Frontend/Backend**: Next.js 15, deployed on Vercel
- **Database**: Supabase (Postgres)
- **Auth**: Google OAuth 2.0 with offline token refresh
- **APIs**: Google Calendar v3, OpenWeatherMap
- **Storage**: Supabase Storage (screensaver photos)
```