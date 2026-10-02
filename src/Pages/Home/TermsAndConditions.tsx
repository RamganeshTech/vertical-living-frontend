import { COMPANY_DETAILS } from '../../constants/constants';

const TermsAndConditions = () => {
  return (
    <div className="min-h-screen bg-white text-slate-800 font-sans">

      {/* --- HEADER / NAVIGATION --- */}
      <header className="sticky top-0 z-50 bg-white border-b border-blue-100 shadow-sm">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <a
            href="/"
            className="flex items-center gap-3 hover:opacity-80 transition-opacity group"
            aria-label="Back to Home"
          >
            <img
              src={COMPANY_DETAILS.COMPANY_LOGO}
              alt={`${COMPANY_DETAILS.COMPANY_NAME} Logo`}
              className="h-10 w-10 object-contain"
            />
            <span className="text-xl font-bold text-blue-900 tracking-tight group-hover:text-blue-700 transition-colors">
              {COMPANY_DETAILS.COMPANY_NAME}
            </span>
          </a>

          <a
            href="/home"
            className="text-sm font-semibold text-blue-700 hover:text-blue-800 transition-colors"
          >
            Back to Home
          </a>
        </div>
      </header>

      {/* --- MAIN CONTENT --- */}
      <main className="w-full px-4 sm:px-6 lg:px-12 py-12 lg:py-16">
        <article className="max-w-7xl mx-auto">

          {/* Page Title */}
          <div className="mb-10 border-b-2 border-blue-50 pb-6">
            <h1 className="text-4xl md:text-5xl font-extrabold text-blue-800 mb-2">
              Terms and Conditions
            </h1>
          </div>

          {/* Introduction */}
          <div className="space-y-6 text-base md:text-lg leading-relaxed text-slate-700">
            <p>
              These Terms and Conditions ("Terms") govern your access to and use of the <strong>{COMPANY_DETAILS.COMPANY_NAME}</strong> website, mobile application, and related services (collectively, the "Service"), operated as an interior design and construction services platform in India. By accessing or using the Service, submitting an inquiry, or requesting a quotation, you agree to be bound by these Terms.
            </p>
            <p>
              published by <strong>RAMS TECH CIRCLE OPC PVT LTD</strong>
            </p>
            <p>
              This applies to the <strong>{COMPANY_DETAILS.COMPANY_NAME}</strong> mobile application, our website <strong>houseofram.in</strong>, and any leads or communications generated through them, including via Meta Ads or Google Ads.
            </p>

            {/* 1. Nature of Services */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">1. Nature of Services</h2>
              <p className="mb-4">
                {COMPANY_DETAILS.COMPANY_NAME} provides interior design consultation, design visualization, project quotations, and, where applicable, construction and execution services. Our services may be availed by individual homeowners, businesses, and third-party contractors/vendors working with us.
              </p>
              <p>
                Any cost estimates, calculators, or quotations provided through the website or app are indicative and subject to change following a formal site visit, measurement, and finalized scope of work.
              </p>
            </section>

            {/* 2. Eligibility & Account Use */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">2. Eligibility & Account Use</h2>
              <ul className="list-disc pl-6 space-y-2 marker:text-blue-500">
                <li>You must be at least 18 years of age to submit an inquiry, request a quotation, or enter into a service agreement with us.</li>
                <li>You are responsible for providing accurate contact and project details when submitting forms, inquiries, or the cost calculator.</li>
                <li>Where OTP-based verification is used, you agree not to share your verification code with others and to keep your registered contact number/email current.</li>
              </ul>
            </section>

            {/* 3. Quotations, Bookings & Project Engagements */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">3. Quotations, Bookings & Project Engagements</h2>
              <div className="space-y-4">
                <p>
                  Submitting an inquiry or cost estimate request through our website or app does not constitute a binding contract. A project engagement is only confirmed once both parties sign a formal service agreement or work order, which will set out scope, cost, timelines, and payment terms.
                </p>
                <p>
                  Any advance payments, milestone payments, or project costs are governed exclusively by the signed service agreement between you and {COMPANY_DETAILS.COMPANY_NAME}, and not by these Terms.
                </p>
                <p>
                  We reserve the right to decline or discontinue services for any inquiry or project at our discretion, including where project scope, site conditions, or payment terms cannot be mutually agreed upon.
                </p>
              </div>
            </section>

            {/* 4. Leads, Marketing & Communications */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">4. Leads, Marketing & Communications</h2>
              <p className="mb-4">
                By submitting your details through our website, app, cost calculator, inquiry form, or any Meta/Google Ads lead form, you consent to being contacted by {COMPANY_DETAILS.COMPANY_NAME} via phone call, SMS, WhatsApp, or email regarding your inquiry and related services.
              </p>
              <p>
                You may opt out of promotional communications at any time by contacting us using the details in Section 11, though we may still contact you regarding an active project or service request.
              </p>
            </section>

            {/* 5. Third-Party Contractors & Vendors */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">5. Third-Party Contractors & Vendors</h2>
              <p>
                Certain construction or execution work may be carried out by empanelled third-party contractors or vendors under our supervision. While we take reasonable care in selecting and overseeing such parties, any specific warranties on materials or workmanship will be as set out in your project agreement.
              </p>
            </section>

            {/* 6. User Conduct */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">6. User Conduct</h2>
              <p className="mb-4">When using the Service, you agree that you will not:</p>
              <ul className="list-disc pl-6 space-y-2 marker:text-blue-500">
                <li>Submit false, misleading, or fraudulent information through inquiry forms or the cost calculator.</li>
                <li>Use the Service for any unlawful purpose or in violation of applicable Indian law.</li>
                <li>Attempt to gain unauthorized access to our CRM, systems, or the data of other users.</li>
                <li>Copy, reproduce, or misuse any design concepts, renders, or content shared with you during the consultation process without authorization.</li>
              </ul>
            </section>

            {/* 7. Intellectual Property */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">7. Intellectual Property</h2>
              <p>
                All designs, renders, mood boards, floor plans, website content, and branding shared or displayed by {COMPANY_DETAILS.COMPANY_NAME} remain our intellectual property (or that of our designers) until full payment is received and ownership is expressly transferred as per the project agreement. You may not reproduce, distribute, or share such materials with third parties without our written consent.
              </p>
            </section>

            {/* 8. Payments & Cancellations */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">8. Payments & Cancellations</h2>
              <p className="mb-4">
                Payment schedules, advance amounts, and cancellation/refund terms for design or construction projects are governed by the specific service agreement signed for your project, not by these Terms.
              </p>
              <p>
                Where online payment gateways are used for any advance or booking amount, such transactions are subject to the payment provider's own terms in addition to ours.
              </p>
            </section>

            {/* 9. Limitation of Liability */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">9. Limitation of Liability</h2>
              <p className="mb-4">
                To the maximum extent permitted by applicable law, {COMPANY_DETAILS.COMPANY_NAME} and RAMS TECH CIRCLE OPC PVT LTD shall not be liable for indirect, incidental, or consequential damages arising from delays, site conditions, third-party contractor performance, or use of the website/app, except as expressly agreed in a signed project agreement.
              </p>
              <p>
                The website, app, and cost calculator are provided on an "as is" basis; estimates generated are indicative only and not a guarantee of final project cost.
              </p>
            </section>

            {/* 10. Termination */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">10. Suspension & Termination</h2>
              <p>
                We reserve the right to suspend or discontinue access to the website, app, or CRM-related communication channels for any user who violates these Terms or engages in fraudulent or abusive conduct.
              </p>
            </section>

            {/* 11. Governing Law */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">11. Governing Law & Jurisdiction</h2>
              <p>
                These Terms shall be governed by the laws of India. Any disputes arising out of or relating to these Terms or your use of the Service shall be subject to the exclusive jurisdiction of the courts in Chennai, Tamil Nadu, India.
              </p>
            </section>

            {/* 12. Updates */}
            <section className="pt-8">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">12. Updates to These Terms</h2>
              <p>
                We may update these Terms from time to time. Changes will be posted on this page with a revised effective date. Continued use of the Service after such changes constitutes acceptance of the updated Terms.
              </p>
            </section>

            {/* 13. Contact Information */}
            <section className="pt-12 mt-4 border-t border-blue-50">
              <h2 className="text-2xl font-bold text-blue-900 mb-4">13. Contact Information</h2>
              <div className="text-lg">
                <p className="font-bold text-slate-900 mb-2">{COMPANY_DETAILS.COMPANY_NAME}</p>
                <p className="mb-2">13th, Main Road, Anna Nagar West, Anna Nagar (Chennai), <br /> Chennai, Egmore Nungambakkam, Tamil Nadu, India, 600040.</p>
                <p className="mb-2">
                  <span className="font-semibold">Email: </span>
                  <a href="mailto:ramstechcircle@gmail.com" className="text-blue-600 hover:text-blue-800 underline">
                    ramstechcircle@gmail.com
                  </a>
                </p>
                <p className="mb-4">
                  <span className="font-semibold">Phone: </span>
                  <a href="tel:+919363993814" className="text-blue-600 hover:text-blue-800 underline">
                    +91 93639 93814
                  </a>
                </p>
                <p className="text-slate-500 text-base">
                  For queries regarding these Terms, please contact us at the above details.
                </p>
              </div>
            </section>

          </div>
        </article>
      </main>

    </div>
  )
}

export default TermsAndConditions;