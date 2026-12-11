
import { Capacitor } from "@capacitor/core";
import {
  AppUpdate,
  AppUpdateAvailability,
} from "@capawesome/capacitor-app-update";

let updateCheckRunning = false;

export async function checkForPlayStoreUpdate() {
  if (Capacitor.getPlatform() !== "android") {
    return;
  }

  if (updateCheckRunning) return;

  updateCheckRunning = true;

  try {
    const info = await AppUpdate.getAppUpdateInfo();

    const updateAvailable =
      info.updateAvailability ===
        AppUpdateAvailability.UPDATE_AVAILABLE ||
      info.updateAvailability ===
        AppUpdateAvailability.UPDATE_IN_PROGRESS;

    if (!updateAvailable) return;

    if (
      info.immediateUpdateAllowed ||
      info.updateAvailability ===
        AppUpdateAvailability.UPDATE_IN_PROGRESS
    ) {
      await AppUpdate.performImmediateUpdate();
    } else {
      // Fallback when Google Play does not permit
      // an immediate update on this device.
      await AppUpdate.openAppStore();
    }
  } catch (error) {
    console.error("Google Play update check failed:", error);
  } finally {
    updateCheckRunning = false;
  }
}
