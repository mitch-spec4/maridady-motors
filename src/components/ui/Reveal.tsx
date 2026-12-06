type RevealProps = {
  children: React.ReactNode;
  className?: string;
  /** Kept for existing call sites; content is no longer animated in. */
  delay?: number;
  y?: number;
  as?: "div" | "section" | "li" | "article";
};

/**
 * Layout wrapper. It used to fade content in on scroll, which left sections blank until they were reached
 * (and in print, screenshots and slow devices); content now renders immediately.
 */
export function Reveal({ children, className, as: Component = "div" }: RevealProps) {
  return <Component className={className}>{children}</Component>;
}
