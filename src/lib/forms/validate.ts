import type { FieldConfig } from "./types";

export const MAX_TEXT = 200;
export const MAX_TEXTAREA = 4000;

// Kenyan numbers, or an international number written with its + country code (for clients abroad).
const phonePattern = /^(?:(?:\+?254|0)\d{9}|\+(?!254)\d{7,14})$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function article(label: string) {
  const l = label.toLowerCase();
  return /^[aeiou]/.test(l) ? `an ${l}` : `a ${l}`;
}

/** Normalise line endings, drop control characters and trim. Pure, so safe to run in the browser too. */
export function sanitize(raw: string, multiline: boolean) {
  let v = String(raw ?? "").replace(/\r\n?/g, "\n");
  v = v.replace(multiline ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, "");
  return v.trim();
}

export function validateField(field: FieldConfig, raw: string): string | undefined {
  const multiline = field.type === "textarea";
  const value = sanitize(raw, multiline);
  if (!value) return field.required ? `Please enter ${article(field.label)}.` : undefined;

  if (value.length > (multiline ? MAX_TEXTAREA : MAX_TEXT)) {
    return `Please keep this under ${multiline ? MAX_TEXTAREA : MAX_TEXT} characters.`;
  }

  switch (field.type) {
    case "email":
      if (value.length > 254 || !emailPattern.test(value)) return "Please enter a valid email address, e.g. name@example.com.";
      break;
    case "tel":
      if (!phonePattern.test(value.replace(/[\s-]/g, "")))
        return "Please enter a valid phone number, e.g. 0712 345 678, or +44 7700 900123 from abroad.";
      break;
    case "number":
    case "year": {
      const n = Number(value.replace(/,/g, ""));
      if (Number.isNaN(n)) return "Please enter a number.";
      if (field.min !== undefined && n < field.min) return `Please enter a value of at least ${field.min}.`;
      if (field.max !== undefined && n > field.max) return `Please enter a value no greater than ${field.max}.`;
      break;
    }
    case "date": {
      // A day from today up to a year ahead (YYYY-MM-DD, as sent by date inputs).
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) return "Please choose a date.";
      const today = new Date().toISOString().slice(0, 10);
      const limit = new Date(Date.now() + 366 * 86_400_000).toISOString().slice(0, 10);
      if (value < today) return "Please choose today or a later date.";
      if (value > limit) return "Please choose a date within the next year.";
      break;
    }
    case "time": {
      const m = /^(\d{2}):(\d{2})$/.exec(value);
      if (!m) return "Please choose a time.";
      const minutes = Number(m[1]) * 60 + Number(m[2]);
      if (minutes < 7 * 60 || minutes > 19 * 60) return "Please choose a time between 7:00 am and 7:00 pm.";
      break;
    }
    case "select":
      if (field.options && !field.options.includes(value)) return "Please choose one of the listed options.";
      break;
    case "textarea":
      if (field.required && value.length < 10) return "Please add a little more detail (at least 10 characters).";
      break;
    default:
      if (field.required && value.length < 2) return `Please enter ${article(field.label)}.`;
  }
  return undefined;
}

/**
 * Validates a submission against a form's field list. Unknown fields are dropped, so a request can
 * never store data the form does not ask for.
 */
export function validateFields(fields: FieldConfig[], values: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const clean: Record<string, string> = {};
  for (const f of fields) {
    const raw = typeof values[f.name] === "string" ? (values[f.name] as string) : "";
    const error = validateField(f, raw);
    if (error) errors[f.name] = error;
    else clean[f.name] = sanitize(raw, f.type === "textarea");
  }
  return { errors, clean, valid: Object.keys(errors).length === 0 };
}
