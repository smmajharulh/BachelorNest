import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/common/Prose";

export const metadata: Metadata = { title: "Terms of use", alternates: { canonical: "/terms" } };

// ⚠️ Starter text only. Have a Bangladeshi lawyer review before launch.
export default function TermsPage() {
  return (
    <Prose title="Terms of use" updated="Draft — last updated December 2026">
      <p>By using BachelorNest you agree to these terms. If you do not agree, please do not use the site.</p>
      <h2>1. What BachelorNest is</h2>
      <p>BachelorNest is an online listing platform that connects people looking for rental accommodation in Dhaka with people offering it. We are not a party to any rental agreement, we do not own or manage any property, and we do not collect rent or deposits.</p>
      <h2>2. Your account</h2>
      <ul>
        <li>You must give a real mobile number that you own, and keep your login codes private.</li>
        <li>You are responsible for everything done through your account.</li>
        <li>We may suspend accounts that break these terms.</li>
      </ul>
      <h2>3. Posting ads</h2>
      <ul>
        <li>Only post places you own or are authorised to let, with accurate rent, photos and details.</li>
        <li>Do not post duplicate, misleading, discriminatory (other than stated gender/occupation preferences) or illegal content.</li>
        <li>Mark your ad as rented as soon as the place is taken.</li>
        <li>We may edit, reject or remove any ad at our discretion.</li>
      </ul>
      <h2>4. Your responsibility</h2>
      <p>Always visit a property and verify the owner before paying any money. Agreements and payments are solely between tenant and landlord. BachelorNest is not liable for losses arising from any rental arrangement made through the site.</p>
      <h2>5. Changes</h2>
      <p>We may update these terms. Continued use after an update means you accept the new terms. Paid features, when introduced, will have their own clearly shown prices and conditions.</p>
      <h2>6. Contact</h2>
      <p>Questions about these terms: use the <Link href="/contact">Contact us</Link> page.</p>
    </Prose>
  );
}
