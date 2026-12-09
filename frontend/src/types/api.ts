/**
 * Normalized API error shape. Every HTTP failure becomes this via toApiError().
 */
export interface ApiError {
  code: string;
  message: string;
  /** Field-level errors from 422 responses, keyed by field name. */
  fieldErrors?: Record<string, string>;
}

/** Paginated list envelope used by list endpoints. */
export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}
