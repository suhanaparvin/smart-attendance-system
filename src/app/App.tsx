import { useEffect } from "react";
import { RouterProvider } from "react-router";
import { router } from "./routes";
import { Toaster } from "./components/ui/sonner";
import { syncFromRemote } from "./utils/storage";

export default function App() {
  useEffect(() => {
    const syncData = async () => {
      // Load from remote MySQL API if available; keep local storage intact to preserve user data.
      await syncFromRemote();
    };

    syncData();
  }, []);

  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  );
}
