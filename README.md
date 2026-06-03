
  # Attendance Management Dashboard

  This is a code bundle for Attendance Management Dashboard. The original project is available at https://www.figma.com/design/OiRABYNrSjSnMnMfaKZtb6/Attendance-Management-Dashboard.

  ## Running the code

  1. Run `npm i` to install dependencies.
  2. Run `npm run dev` to start the development server.

  ## Face recognition model setup

  1. Download the Face API models and place them in `public/models` directory. You can get them from:
     - https://github.com/justadudewhohacks/face-api.js/tree/master/weights
  2. Ensure the files exist as: `public/models/tiny_face_detector_model-weights_manifest.json`, `public/models/face_landmark_68_model-weights_manifest.json`, `public/models/face_recognition_model-weights_manifest.json`, `public/models/face_expression_model-weights_manifest.json`.

  ## MySQL database setup (required for remote synchronization)

1. Install MySQL and create a database `attendance_system`.
2. Create tables with this SQL:

```sql
CREATE TABLE users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  department VARCHAR(255) NOT NULL,
  faceData TEXT,
  faceDescriptor JSON,
  registeredAt DATETIME,
  frameCount INT
);

CREATE TABLE attendance (
  id VARCHAR(64) PRIMARY KEY,
  userId VARCHAR(64),
  userName VARCHAR(255),
  date DATE,
  time VARCHAR(32),
  status VARCHAR(32),
  emotion VARCHAR(32),
  location JSON,
  photo TEXT,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

3. Configure API env values in `.env` (create from `.env.example`):
   - `MYSQL_HOST=localhost`
   - `MYSQL_USER=root`
   - `MYSQL_PASSWORD=yourpassword`
   - `MYSQL_DATABASE=attendance_system`
   - `API_PORT=3001`
   - `VITE_API_BASE_URL=http://localhost:3001`

4. Start backend API:

```bash
npm run start:api
```

5. Start frontend:

```bash
npm run dev
```

Now the app syncs via MySQL backend instead of Supabase.

  ## Run production build

  Run `npm run build` and then `npm run preview` to check the production output.
  