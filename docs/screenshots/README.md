# Nexora Screenshots

These screenshots show the Nexora UI across the three roles. They were captured from the
React app with representative sample data so no real user information is included.

## Sign in

![Login page](login.png)

## Requester

| My requests | New request |
| --- | --- |
| ![Requester request list with search, filters and pagination](requester-requests.png) | ![New request form with category, priority, location and photo picker](requester-new-request.png) |

![Request detail with photo, comments, history timeline and status actions](request-detail.png)

## Technician

![Technician task list with active and completed tabs](technician-tasks.png)

## Admin

| Dashboard | Reports |
| --- | --- |
| ![Admin dashboard with summary cards and requests by category chart](admin-dashboard.png) | ![Technician workload and recurring issues reports](admin-reports.png) |

![User management with role tabs and role controls](admin-users.png)

## Re-capturing the screenshots

1. Start PostgreSQL and the backend (`mvn -f backend/pom.xml spring-boot:run`) and the frontend
   (`cd frontend && npm run dev`).
2. Sign in with a requester, technician and admin account that have some sample requests,
   comments and history.
3. Capture 1440px-wide screenshots of the screens listed above and overwrite the PNG files
   in this directory.
