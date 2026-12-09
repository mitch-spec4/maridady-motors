export type FieldType = "text" | "email" | "tel" | "number" | "select" | "textarea" | "year" | "date" | "time";

export type FieldConfig = {
  name: string;
  label: string;
  type?: FieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  half?: boolean;
  min?: number;
  max?: number;
  autoComplete?: string;
  defaultValue?: string;
  hint?: string;
};

export type FormKind = "contact" | "vehicle" | "import" | "sale" | "dealer" | "careers" | "quick" | "callback" | "review" | "tradein" | "finance"
  | "appointment" | "offer" | "reservation" | "alert" | "investment" | "sacco" | "training" | "referral" | "carrier" | "carreview" | "shop";

/**
 * - `demo`: submissions are kept in the site owner's private inbox and are NOT sent to Maridady Motors.
 * - `live`: submissions are emailed to the configured Maridady recipient.
 */
export type DeliveryMode = "demo" | "live";

export type EnquiryContext = { vehicle?: string };

export type EnquiryRequest = {
  kind: FormKind;
  fields: Record<string, string>;
  context?: EnquiryContext;
  /** Up to six photographs already uploaded through /api/uploads?scope=request. */
  photos?: string[];
  /** Private documents already uploaded through /api/documents (see documentSlots). */
  documents?: { name: string; id: string }[];
  /** Honeypot: real visitors never see or fill this. */
  website?: string;
  /** Epoch ms when the form was opened, used to reject instant bot submissions. */
  startedAt?: number;
};

export type EnquiryResponse =
  | { ok: true; id: string; mode: DeliveryMode; retentionDays: number }
  | { ok: false; code: string; message: string; errors?: Record<string, string> };
