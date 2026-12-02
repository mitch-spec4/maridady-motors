/** Simple chat glyph used for WhatsApp links (Lucide has no brand icons). */
import { MessageCircle } from "lucide-react";

export function WhatsAppIcon({ className }: { className?: string }) {
  return <MessageCircle aria-hidden className={className} />;
}
