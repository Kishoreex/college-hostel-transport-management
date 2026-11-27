import { Capacitor } from '@capacitor/core';
import {
  AppUpdate,
  AppUpdateAvailability,
} from '@capawesome/capacitor-app-update';

const LAST_CHECK_KEY = 'app_update_last_check_date';

function getTodayKey(): string {
  return new Date().toLocaleDateString('en-CA');
}

export async function checkForAppUpdate(): Promise<boolean> {
  // Only perform Play Store update checks on Android.
  if (Capacitor.getPlatform() !== 'android') {
    return false;
  }

  const today = getTodayKey();

  // Check once per day if no update was previously found.
  if (localStorage.getItem(LAST_CHECK_KEY) === today) {
    return false;
  }

  try {
    const info = await AppUpdate.getAppUpdateInfo();

    if (
      info.updateAvailability ===
        AppUpdateAvailability.UPDATE_AVAILABLE ||
      info.updateAvailability ===
        AppUpdateAvailability.UPDATE_IN_PROGRESS
    ) {
      // Do not mark the day as checked when an update is pending.
      if (info.immediateUpdateAllowed) {
        await AppUpdate.performImmediateUpdate();
      } else {
        // Fallback if Google Play does not allow immediate update.
        await AppUpdate.openAppStore();
      }

      // Keep the application blocked until the new version is installed.
      return true;
    }

    // No update available: remember today's successful check.
    if (
      info.updateAvailability ===
      AppUpdateAvailability.UPDATE_NOT_AVAILABLE
    ) {
      localStorage.setItem(LAST_CHECK_KEY, today);
    }

    return false;
  } catch (error) {
    console.error('App update check failed:', error);

    // Network or Play Store error: retry on the next launch.
    return false;
  }
}

export async function retryAppUpdate(): Promise<void> {
  await AppUpdate.openAppStore();
}