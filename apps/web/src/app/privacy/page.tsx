import type { Metadata } from "next";
import { Prose } from "@/components/common/Prose";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

// ⚠️ Starter text only. Have a lawyer review before launch.
export default function PrivacyPage() {
  return (
    <Prose title="Privacy policy" updated="Draft — last updated December 2026">
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> your name, mobile number and (optionally) email and a short bio.</li>
        <li><strong>Ads:</strong> the details and photos you post. We remove location data (GPS) from uploaded photos.</li>
        <li><strong>Messages:</strong> inquiries you send or receive through the site.</li>
        <li><strong>Technical:</strong> basic logs (IP address, browser) for security and to stop abuse.</li>
      </ul>
      <h2>Who can see what</h2>
      <ul>
        <li>Ad details and photos are public.</li>
        <li>A landlord&apos;s phone number and full address are shown only to logged-in users.</li>
        <li>When you send an inquiry, the landlord sees your name, your message and — only if you choose — your phone number.</li>
        <li>We do not sell your personal data.</li>
      </ul>
      <h2>Cookies</h2>
      <p>We use essential cookies to keep you logged in and remember your language and cookie choice.</p>
      <p>
        If you click &ldquo;Accept&rdquo; on the cookie notice, we also use Google Analytics to count visits and see which pages
        and buttons (for example &ldquo;Call&rdquo; or &ldquo;Send message&rdquo;) are used. IP addresses are anonymised and we do not
        send your name, phone number or messages to Google. If you click &ldquo;No thanks&rdquo;, Google Analytics is never loaded.
        We do not use advertising cookies.
      </p>
      <h2>Your choices</h2>
      <p>You can edit your profile at any time, delete your ads from your dashboard, and ask us to delete your account.</p>
      <h2>Security</h2>
      <p>Login codes are single-use and stored only in hashed form. Sessions are stored in secure, HTTP-only cookies.</p>
    </Prose>
  );
}
