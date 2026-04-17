import NewsletterBand from "./NewsletterBand";

/** @deprecated Use NewsletterBand + NewsletterProvider; kept for imports that still reference the old name. */
export default function NewsletterStrip() {
  return <NewsletterBand variant="footer" />;
}
