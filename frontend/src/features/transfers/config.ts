/** Set to "true" to require the transaction PIN before sending. */
export const REQUIRE_PIN: boolean = import.meta.env.VITE_REQUIRE_PIN === 'true';

/** Transaction PIN length. */
export const PIN_LENGTH = 4;

/** Failed PIN attempts before the lockout engages. */
export const PIN_MAX_ATTEMPTS = 3;

/** PIN lockout duration after PIN_MAX_ATTEMPTS failures. */
export const PIN_LOCKOUT_MS = 60_000;

/** Submitting longer than this shows the "still processing" notice. */
export const SLOW_NOTICE_MS = 10_000;

/** Max narration length, mirrored by the Zod schema. */
export const MAX_NARRATION_LENGTH = 100;
