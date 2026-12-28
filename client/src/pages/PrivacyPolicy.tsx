/* DreamCarz Network — Privacy Policy Page */
import {PolicyLayout, PolicySections} from "@/components/PolicyLayout";

const sections = [
  {
    title: "1. Introduction",
    content: `DreamCarz Network ("Company," "we," "us," or "our") is committed to protecting your personal information and your right to privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website at dreamcarz.io and use our membership services.

Please read this policy carefully. If you disagree with its terms, please discontinue use of our site and services. If you have questions or concerns, contact us at info@dreamcarz.com or call (301) 772-2500.`,
  },
  {
    title: "2. Information We Collect",
    content: `We collect information you provide directly to us, including:

• **Personal Identifiers:** Full name, email address, phone number, mailing address, and date of birth.
• **Optional Credit Builder enrollment** uses only the last four digits of your Social Security number to create an account-specific match code. We retain the code, enrollment date and consent version. We do not store the digits themselves. You can apply without joining. Enrollment reduces eligible new security deposits by $100. It does not authorize a credit inquiry or credit reporting. Reporting is currently inactive and would require separate consent.
• **Account Information:** Username, password, membership tier, and membership start date.
• **Financial Information:** Payment card details (processed securely through our payment processor; we do not store full card numbers), billing address, and transaction history.
• **Vehicle & Program Data:** Vehicle preferences, DCP (Dream Carz Points) balance, program participation history, and booking records.
• **Communications:** Messages you send us via our contact form, email, or phone.

We also automatically collect certain information when you visit our website, including IP address, browser type, operating system, referring URLs, pages viewed, and time spent on pages.`,
  },
  {
    title: "3. How We Use Your Information",
    content: `We use the information we collect to:

• Create and manage your membership account
• Process transactions and send related information, including purchase confirmations and invoices
• Administer your DCP balance and program benefits
• Send administrative information, such as changes to our terms, conditions, and policies
• Respond to your comments, questions, and requests
• Send promotional communications (you may opt out at any time)
• Monitor and analyze usage and trends to improve your experience
• Detect, investigate, and prevent fraudulent transactions and other illegal activities
• Comply with legal obligations`,
  },
  {
    title: "4. Sharing Your Information",
    content: `We do not sell, trade, or rent your personal information to third parties. We may share your information with:

• **Service Providers:** Third-party vendors who perform services on our behalf (payment processing, email delivery, analytics, hosting). These parties are contractually obligated to keep your information confidential.
• **Business Partners:** Vehicle hosts and fleet operators who need your information to fulfill your booking.
• **Legal Requirements:** When required by law, subpoena, or other legal process, or when we believe in good faith that disclosure is necessary to protect our rights, protect your safety or the safety of others, or investigate fraud.
• **Business Transfers:** In connection with a merger, acquisition, or sale of all or a portion of our assets.`,
  },
  {
    title: "SMS Privacy and Consent",
    content: `When you choose to receive DreamCarz text messages, we retain your mobile number, your affirmative opt-in choices, the time of your choice and the consent wording version. We use that information to administer your messaging preferences, send the types of messages you selected, and document your consent.

DreamCarz will never sell or share mobile numbers or SMS opt-in information with third parties or affiliates for their marketing or promotional purposes. Text messaging consent records are excluded from other information-sharing categories in this policy. They are used by DreamCarz and its messaging service providers solely to administer and deliver DreamCarz messages, honor opt-outs, and comply with applicable obligations.

SMS consent is optional. You can withdraw it at any time by replying STOP to a DreamCarz text, or contact (301) 772-2500 for assistance.`,
  },
  {
    title: "5. Data Retention",
    content: `We retain your personal information for as long as your account is active or as needed to provide services. We will retain and use your information as necessary to comply with our legal obligations, resolve disputes, and enforce our agreements. If you request deletion of your account, we will delete or anonymize your personal data within 30 days, except where retention is required by law.`,
  },
  {
    title: "6. Security",
    content: `We implement industry-standard security measures to protect your personal information, including SSL/TLS encryption for data in transit, encrypted storage for sensitive data, and access controls limiting who can view your information. However, no method of transmission over the Internet or electronic storage is 100% secure. While we strive to use commercially acceptable means to protect your personal information, we cannot guarantee its absolute security.`,
  },
  {
    title: "7. Your Rights",
    content: `Depending on your location, you may have the following rights regarding your personal information:

• **Access:** Request a copy of the personal data we hold about you.
• **Correction:** Request correction of inaccurate or incomplete data.
• **Deletion:** Request deletion of your personal data, subject to certain exceptions.
• **Portability:** Request a machine-readable copy of your data.
• **Opt-Out:** Opt out of marketing communications at any time by clicking "unsubscribe" in any email or contacting us directly.

To exercise any of these rights, contact us at info@dreamcarz.com or (301) 772-2500.`,
  },
  {
    title: "8. Cookies",
    content: `We use cookies and similar tracking technologies to track activity on our website and hold certain information. Please refer to our Cookie Policy for detailed information about the cookies we use and how to manage them.`,
  },
  {
    title: "9. Children's Privacy",
    content: `Our services are not directed to individuals under the age of 18. We do not knowingly collect personal information from children under 18. If we become aware that a child under 18 has provided us with personal information, we will take steps to delete such information.`,
  },
  {
    title: "10. Changes to This Policy",
    content: `We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the "Last Updated" date. You are advised to review this Privacy Policy periodically for any changes.`,
  },
  {
    title: "11. Contact Us",
    content: `If you have questions or comments about this Privacy Policy, please contact us at:

DreamCarz Network
4500 Forbes Blvd
Lanham, MD 20706
Phone: (301) 772-2500
Email: info@dreamcarz.com`,
  },
];

export default function PrivacyPolicy() {
  return (
    <PolicyLayout
      title={<>Privacy <em>Policy.</em></>}
      updated="December 28, 2026"
      introduction="This Privacy Policy describes how DreamCarz Network collects, uses, and shares information about you when you use our website and membership services. By using our services, you agree to the collection and use of information in accordance with this policy."
      contactTitle="Questions about this policy?"
      contactLabel="Email us"
      contact="mailto:info@dreamcarz.com"
    >
      <PolicySections sections={sections} />
    </PolicyLayout>
  );
}
