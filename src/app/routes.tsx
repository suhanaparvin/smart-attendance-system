import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { RegisterUser } from "./pages/RegisterUser";
import { TakeAttendance } from "./pages/TakeAttendance";
import { ViewAttendance } from "./pages/ViewAttendance";
import { RegisteredUsers } from "./pages/RegisteredUsers";
import { DeleteUser } from "./pages/DeleteUser";
import { BulkImportCSV } from "./pages/BulkImportCSV";
import { AdminDB } from "./pages/AdminDB";
import { EmotionReport } from "./pages/EmotionReport";
import { Help } from "./pages/Help";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: Dashboard },
      { path: "register-user", Component: RegisterUser },
      { path: "take-attendance", Component: TakeAttendance },
      { path: "view-attendance", Component: ViewAttendance },
      { path: "registered-users", Component: RegisteredUsers },
      { path: "delete-user", Component: DeleteUser },
      { path: "bulk-import", Component: BulkImportCSV },
      { path: "admin-db", Component: AdminDB },
      { path: "emotion-report", Component: EmotionReport },
      { path: "help", Component: Help },
    ],
  },
]);
