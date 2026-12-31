/** Blood sugar is entered, stored and shown in mmol/L everywhere. */
export const BLOOD_SUGAR_UNIT = 'mmol/L';

/** Fasting readings above this are flagged, on patient and doctor pages alike. */
export const BLOOD_SUGAR_HIGH_ABOVE = 7;

export const isBloodSugarHigh = (value: number) => value > BLOOD_SUGAR_HIGH_ABOVE;
