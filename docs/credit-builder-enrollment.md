# DreamCarz Credit Builder

Drivers can apply without joining. The voluntary DreamCarz membership grants one $100 reduction on each eligible new rental or rent-to-own deposit. Existing approved quotes and requested holds retain their amounts. A renter with an older estimate can save the mileage plan again before a new quote. Rental and insurance rates remain unchanged.

## Enrollment

The authenticated customer selects Join Credit Builder, enters exactly the last four digits of their SSN, and confirms enrollment. The server validates the format and records the customer's self-attestation. This does not verify an SSN, check a credit report or authorize external reporting. Do not collect a full SSN, ask for digits in support or use the match code for authentication.

Version `dreamcarz-last4-v1` records the following consent with the action “Join and lower my deposit”.

> I choose to join DreamCarz Credit Builder and confirm these are the last four digits of my SSN.

Credit reporting remains inactive and requires separate consent. No customer data goes to a bureau through enrollment. The old hosted enrollment routes are disconnected. Preserve historical evidence. Never treat a pending hosted request as a membership.

## Operations

The service requires a dedicated 32-byte random secret encoded as 64 lowercase hex characters in CREDIT_BUILDER_MATCH_KEY. Keep it outside the database, logs and client bundle. An unavailable key closes new enrollment and keeps standard applications and existing benefits available. Retain the key securely for future matching. Rotation requires a new consent/key version for matching prior records.

For this version the existing enrollment row stores the account, application type, version, requestedAt as enrollment time and reference as the hex HMAC-SHA256 of version, account ID and four digits joined by pipes. No raw digits are persisted. verifiedAt stays empty for self-attested memberships. The enrollment record remains private. Only eligibility and availability go to the browser. Program status and requested hold amounts appear on Payments.
