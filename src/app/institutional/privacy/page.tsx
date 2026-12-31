import type { Metadata } from 'next';
import Link from 'next/link';
import { PageIntro } from '@/components/record/ui';
import { PILOT_PAYMENT_LINK, SELLER, sellerContact } from '@/lib/decision/product';
import { PILOT_CONSENT_TEXT, ROLES } from '@/lib/leads/profile';
import { TWIN_NAME, legalContact } from '@/lib/site/config';
import { PRIVACY_EFFECTIVE, PRIVACY_VERSION } from '@/lib/site/privacy-version';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What the Decision Twin processes when you visit, sign in, analyse a document or use a workspace, why, for how long, and your rights.',
  alternates: { canonical: '/institutional/privacy' },
};

export default function DecisionTwinPrivacyPage() {
  const contact = legalContact().privacy ?? sellerContact(null);
  return (
    <main id="main" className="shell shell--narrow page">
      <PageIntro
        eyebrow={`Legal · version ${PRIVACY_VERSION} · effective ${PRIVACY_EFFECTIVE}`}
        title="Privacy Policy"
        lede="What the Decision Twin processes when you visit, sign in, analyse a document or use a workspace, and why."
      />
      <div className="prose-block">
        <h2>In short</h2>
        <ul>
          <li>You can read the site, open the sample room and verify a passport without an account.</li>
          <li>We set no cookies and use no analytics, advertising or tracking scripts.</li>
          <li>
            Deep Analysis does not store the documents you upload or the reports. With the AI layer, the document’s text is sent
            to OpenAI for analysis.
          </li>
          <li>Workspace content is visible only to the workspace’s named members and the operator, and is stored in the EU.</li>
          <li>We do not sell or share personal data, and we do not profile visitors.</li>
        </ul>

        <h2>Who is responsible</h2>
        <p>
          The controller is {SELLER.name}, {SELLER.location}, which runs the {TWIN_NAME}. Privacy requests:{' '}
          <a className="link" href={`mailto:${contact}`}>{contact}</a>. For the documents and decisions a customer keeps in its
          workspace, the customer is the controller and {SELLER.name} the processor, under a{' '}
          <Link className="link" href="/institutional/trust/dpa">data processing agreement</Link>.
        </p>

        <h2>What is processed, and why</h2>
        <h3>When you visit</h3>
        <p>
          To deliver a page, our hosting provider necessarily receives your IP address, browser details and the address you
          request. We use this only to serve the page, keep the service secure and diagnose faults (lawful basis: legitimate
          interests, Article 6(1)(f) GDPR). To protect the service against abuse, the server counts requests per IP address in
          memory for up to sixty seconds; the count is not written to disk. Request logs kept by the hosting provider are
          retained only for that provider’s operational log period and are not combined with any other data.
        </p>
        <h3 id="accounts">Accounts</h3>
        <p>
          Accounts are used for private workspaces, for Deep Analysis with the AI layer and for the optional professional details
          described below. You can sign in with Google or register with an email address and a password. Accounts are managed by
          Firebase Authentication (Google LLC) as our processor, which keeps your email address, an account identifier, the
          sign-in method, whether the address is verified and, for Google sign-in, the name and profile picture Google provides.
          Passwords are held by Firebase in hashed form; we never see them. Firebase sends the verification and password-reset
          emails. Your browser keeps the sign-in session in its own storage (not a cookie) until you sign out. Lawful basis:
          performance of the service you request (Article 6(1)(b) GDPR). An account is kept until you ask us to delete it, using
          the address above.
        </p>
        <h3 id="workspaces">Private workspaces</h3>
        <p>
          A workspace holds the documents its members import, the decisions they propose and review, passport drafts and an audit
          trail that names the signed-in member behind each change. It is stored in Cloud Firestore (Google) in the EU
          (multi-region Europe) for the life of the workspace. An issued passport is registered in a public list by its hash, key
          ID, workspace ID and times only; that entry is permanent, so the passport can still be checked. Customer data that
          includes personal data may be imported only once a data processing agreement is signed.
        </p>
        <h3 id="deep-analysis">Deep Analysis</h3>
        <p>
          A document you submit to Deep Analysis is read and analysed in the server’s memory for that one request and then
          discarded. Files larger than 3 MB (up to 15 MB) are read in your browser and only their text is sent; the file itself
          does not leave your device. We do not store the document, its text or the report in any database; the report exists only
          in your browser until you export it. When you include the AI layer, the document’s text (up to about 300,000 characters)
          is sent to OpenAI, which processes it on our behalf as a processor to produce the AI findings. Under OpenAI’s API terms,
          data sent through the API is not used to train its models, and it may be kept in OpenAI’s abuse-monitoring logs for up
          to 30 days. Without the AI layer, the text does not leave our servers. Do not submit confidential client documents or
          special-category personal data. The AI layer is available to signed-in accounts with a verified email address; to limit
          abuse, the server counts AI analyses per account in memory for up to one day (not written to disk). Each request is
          logged as a security event (time, outcome and a one-way hash of your IP address, not the text). Lawful basis:
          performance of the service you request (Article 6(1)(b) GDPR).
        </p>
        <h3 id="profile">Professional details on Deep Analysis (optional)</h3>
        <p>
          When you are signed in, Deep Analysis asks, optionally, for your organisation and your role (one of:{' '}
          {ROLES.map((r) => r.label).join(', ')}), and offers an unticked box: “{PILOT_CONSENT_TEXT}” You can skip the
          question; your analysis runs either way. If you answer, we store your organisation, role, whether you ticked the box,
          your verified email address, the version of this policy and of the box’s wording, and when you saved them, in one
          record linked to your account, in Cloud Firestore (Google) in the EU (multi-region Europe). Only you, through your
          account, and the operator can see it. We use it to understand who uses Deep Analysis and to make the service and our
          follow-up relevant to your work (lawful basis: legitimate interests, Article 6(1)(f) GDPR) and, only if you ticked
          the box, to email you about a Decision Room pilot (lawful basis: your consent, Article 6(1)(a) GDPR, which you can
          withdraw at any time by unticking it or removing your details). It is never sold, shared or used for advertising. You
          can change or remove the record at any time on the Deep Analysis page; removing it deletes it. It is also deleted when
          your account is deleted, and we delete records that have not been updated for 24 months.
        </p>
        <h3>Verifying a passport</h3>
        <p>A passport you check on this site is verified in the server’s memory for that one request and not stored.</p>
        <h3>Buying a pilot</h3>
        <p>
          Payment is made on <a className="link" href={PILOT_PAYMENT_LINK} rel="noopener noreferrer">Stripe’s own checkout page</a>.
          Stripe collects your name, email address, billing address and payment details, and issues the receipt. We see the
          purchase in Stripe, never your card details. Lawful basis: performance of the contract (Article 6(1)(b) GDPR).
        </p>

        <h2>Processors and transfers</h2>
        <p>
          Vercel serves the site, Google (Firebase Authentication and Cloud Firestore) holds accounts and workspace records, and
          OpenAI processes the Deep Analysis AI layer, all as processors. The full list, with locations, is on the{' '}
          <Link className="link" href="/institutional/trust/subprocessors">sub-processors page</Link>. Where a processor is located
          outside the European Economic Area, transfers are made only with the safeguards the GDPR requires, such as an adequacy
          decision or the European Commission’s standard contractual clauses.
        </p>

        <h2>Your rights</h2>
        <p>
          You have the right to access, rectify and erase personal data about you, to restrict or object to its processing, and to
          data portability. You may complain to the data protection authority where you live or work, or where the controller is
          established.
        </p>

        <h2>Children</h2>
        <p>The {TWIN_NAME} is a service for organisations and is not directed at children under 16.</p>

        <h2>Changes</h2>
        <p>
          Changes are published here with a new version number and effective date. A change that widens what is processed takes
          effect only after it is published. Until version 1.3, one policy covered both the {TWIN_NAME} and AbrahamMoses, a
          research site that {SELLER.name} also runs; version 1.4 gave each its own, without widening what is processed.
        </p>
      </div>
    </main>
  );
}
