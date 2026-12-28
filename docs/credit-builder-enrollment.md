# Credit Builder enrollment and deposits

Standard rentals and rent-to-own applications remain available when enrollment is closed. An information request, checkbox, redirect, simulation or pending status cannot lower a deposit. The $100 reduction applies once per new eligible deposit for the enrolled account. It does not change rental rates, insurance, existing approved quotes, or holds already requested.

## Launch dependencies

DreamCarz needs an approved enrollment service that collects and verifies the full SSN on a secure hosted page, checks that the participant matches the authenticated applicant, and obtains separate reporting consent. Confirm the program terms, identity matching, privacy disclosures, reporting approval and bureau setup before opening enrollment. Confirm that a credit inquiry is not part of the rental application. Update the existing public and dashboard notices about pending reporting if reporting separately goes live.

The endpoints below describe the **DreamCarz adapter contract**. They are not BureauRelay API endpoints. A provider adapter must implement this contract, including a trusted binding between the authenticated DreamCarz account and the provider’s verified participant. The opaque reference alone does not prove identity. Never send a real SSN to DreamCarz, place one in a URL, use a customer record for testing, or make a browser return a proof of enrollment.

- Set CREDIT_BUILDER_ENROLLMENT_ORIGIN to the approved HTTPS adapter origin without a trailing slash and CREDIT_BUILDER_ENROLLMENT_KEY to a server-only credential of at least 32 characters.
- Set CREDIT_BUILDER_ENROLLMENT_APPROVED to true only after approval and a successful test of the hosted service. Leaving it unset keeps enrollment closed. Turning it off closes new enrollment without removing previously confirmed discounts.
- Test the adapter with synthetic identities in a separate environment. Check pending enrollment, rejection, a wrong reference, incomplete SSN verification, canceled consent, repeat requests and both deposit paths. Production only accepts live confirmations.

## Adapter contract

The DreamCarz server sends authenticated JSON POSTs with a bearer credential. No browser receives this credential. The provider must keep SSNs and enrollment documentation on its side. Responses should include no personal data.

- POST /v1/sessions receives a stable 64-character opaque reference, applicationType, program credit_builder, mode live, requireFullSsn, requireIdentityMatch, requireReportingConsent and consentVersion hosted-enrollment-v1. It returns the same reference and mode plus a short-lived, single-use HTTPS url on the configured origin with path /enroll/{token}. Use 32 to 256 URL-safe alphanumeric, underscore or hyphen characters. Do not include query parameters or fragments. Repeat starts must resume the same membership rather than create duplicate accounts.
- POST /v1/status receives the reference, program and mode. The exact reference, program, mode and consentVersion must match. Only status enrolled plus true boolean values for fullSsnVerified, identityMatched and reportingConsent confirm eligibility. An ineligible or incomplete response cannot reduce a deposit. The hosted service must keep this proof available for repeat checks.
- The member returns to the application tab. On focus or manual refresh, the server verifies the provider response. The application stores only an internal account link, enrollment reference, flow, version and timestamps. No SSN field is accepted by the enrollment routes.

## Amounts and controls

Regular rental holds for zero, 100 and unlimited daily miles change from $400, $300 and $200 to $300, $200 and $100. An updated mileage estimate is needed when enrollment changes before staff issue a quote. The separate rent-to-own hold changes from $300 to $200. At the first authorization request the amount locks, including for manual follow-up. Renewed authorization must use the amount shown. Older holds retain the original $300 amount. Gateway replies must match the claimed amount and SKU.
