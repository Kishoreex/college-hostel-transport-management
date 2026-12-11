
import { useEffect } from "react";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { checkForPlayStoreUpdate } from "../services/appUpdateService";

export default function AppUpdateGate() {
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") {
      return;
    }

    void checkForPlayStoreUpdate();

    let disposed = false;
    let removeListener: (() => Promise<void>) | undefined;

    void App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) {
        void checkForPlayStoreUpdate();
      }
    }).then(handle => {
      if (disposed) {
        void handle.remove();
      } else {
        removeListener = () => handle.remove();
      }
    });

    return () => {
      disposed = true;
      void removeListener?.();
    };
  }, []);

  return null;
}
