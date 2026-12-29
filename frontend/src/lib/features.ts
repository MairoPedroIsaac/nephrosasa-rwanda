/**
 * Record sharing is paused until links expire and require a verified doctor.
 * The server enforces the pause (RECORD_SHARING_ENABLED in settings.py); this only
 * controls what the pages show, so change both together.
 */
export const RECORD_SHARING_ENABLED: boolean = false;
