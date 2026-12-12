# OJT backend database connection

This folder is outside `ojt_platform` and contains the server-side MongoDB connection utilities for the OJT portal.

## Setup

1. Install the backend dependencies:

   ```powershell
   npm install
   ```

2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` to your local MongoDB or Atlas connection string. Keep credentials in `.env`; do not commit that file.
4. Optionally change `MONGODB_DB_NAME`. It defaults to `ojt_portal`.
5. Start the API server:

   ```powershell
   npm start
   ```

The backend listens on `http://localhost:5000` by default. Check its MongoDB connection at `http://localhost:5000/api/health`. You can still run `npm run check-db` to perform a one-time connection check.

The client is reused between calls and uses the MongoDB driver's default connection-pool and timeout settings. No workload-specific tuning has been added.

## Collections

The collection names below match the supplied table. MongoDB creates a collection when data is first inserted; this registry does not create collections or define document validation rules.

| Collection | Purpose |
| --- | --- |
| Students | Student personal, contact, and academic details. |
| Faculty | Faculty profile, department, and access details. |
| Companies | Company registration and profile details. |
| Admin | Administrator account and permissions. |
| Departments | Arts, Commerce, and Science departments. |
| Courses | Courses such as B.A., B.Com., B.Sc., and other programs. |
| Internships | Internship opportunity postings. |
| Jobs | Job vacancy postings. |
| Applications | Student applications and their current status. |
| Interviews | Interview schedules and related details. |
| Notifications | Alerts and announcements. |
| Certificates | Internship completion certificate records. |

## Using the connection

Import `connectToDatabase` for database operations or `getCollection` for a registered collection:

```js
import { COLLECTIONS } from './config/collections.js';
import { getCollection } from './config/database.js';

const students = await getCollection(COLLECTIONS.STUDENTS);
const student = await students.findOne({ email: 'student@example.edu' });
```

These utilities are server-side only. Do not put the MongoDB URI in the React app or browser code. The current frontend dashboards remain demo data until backend API routes and frontend API calls are added.

The health endpoint verifies the connection only; it does not expose collection records or implement login. Add authenticated API routes before wiring dashboard data to MongoDB.
