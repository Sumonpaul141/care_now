# Software Requirements Specification

**Project:** Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System **Document type:** Software Requirements Specification (SRS) **Version:** 0.1 (Draft) **Derived from:** Business Requirement Specification v0.1 **Status:** For review

---

## 1. Introduction

### 1.1 Purpose

This SRS defines the functional and non-functional requirements of the Critical Care Unit Reservation System. It translates the business needs in the BRS into verifiable software requirements for designers, developers, testers and project managers.

### 1.2 Scope

The system is a web platform (mobile app in a later phase) on which:

- **Hospitals** list their ICU, CCU, NICU and PICU units with facilities and maintain availability.
- **The general public** searches care units and submits reservation requests.
- **Doctors** search and reserve on behalf of patients, with their bookings given extra priority weight.
- **Platform administrators** verify hospitals and doctors, configure the platform and monitor activity.

The system does not store clinical records, dispatch ambulances, process insurance claims or integrate with hospital information systems in this release.

### 1.3 Definitions and abbreviations

| Term | Meaning |
| --- | --- |
| Care unit | A named ICU, CCU, NICU or PICU in a hospital |
| Reservation | A request for a bed in a care unit for a patient |
| Hold | A time-limited reservation of one bed |
| Effective availability | Hospital-reported available beds minus beds currently held |
| Priority score | Integer used to order requests in a hospital's inbox |
| OTP | One-time password |
| RBAC | Role-based access control |
| BMDC | Bangladesh Medical and Dental Council |
| RPO / RTO | Recovery point / recovery time objective |

### 1.4 References

- Business Requirement Specification v0.1
- Database schema draft (`care_unit_reservation_schema.sql`)
- ISO/IEC/IEEE 29148 (requirements engineering)

### 1.5 Document conventions

- "Shall" marks a mandatory requirement.
- Requirement IDs: **FR** (functional), **NFR** (non-functional), **EIR** (external interface), **DR** (data).
- Priority: **M** = Must, **S** = Should, **C** = Could.
- The *Trace* column links each requirement to the BRS (BRQ = business requirement, BR = business rule).
- Values marked *default* are configurable by the platform administrator.

---

## 2. Overall Description

### 2.1 Product perspective

The system is a new, standalone, multi-tenant web application. Each hospital is a tenant whose data is isolated by role-based access. It exposes a versioned REST API so that the web client and a future mobile app share one backend.

### 2.2 Product functions (summary)

1. Account, OTP verification and role-based access
2. Doctor and hospital verification
3. Care unit and facility management
4. Availability management
5. Search and discovery
6. Reservation creation, hold, tracking and cancellation
7. Hospital request handling (confirm, reject, admit, no-show)
8. Priority scoring of requests
9. Notifications (SMS, email, in-app)
10. Administration, configuration, reporting and audit

### 2.3 User classes and permissions

| Role | Key permissions |
| --- | --- |
| Guest | Search and view unit details only |
| Public user | Guest rights, plus create/track/cancel own reservations |
| Doctor (verified) | Public user rights, plus clinical fields and priority weight on reservations |
| Doctor (unverified) | Same as public user, no priority weight |
| Hospital staff (coordinator) | Update availability and handle requests for own hospital |
| Hospital admin | Coordinator rights, plus hospital profile, units, facilities and staff accounts |
| Platform admin | Verification, suspension, configuration, catalog, reports and audit |

### 2.4 Operating environment

- **Clients:** current versions of Chrome, Edge, Firefox, Safari and Chrome for Android; responsive from 360 px width upward.
- **Server:** Linux servers in a local Bangladesh data center or hosting provider.
- **Network:** must be usable on slow mobile networks (see NFR-PERF-04).

### 2.5 Design and implementation constraints

- Backend: **NestJS (Node.js, TypeScript)**.
- Database: **PostgreSQL 14+ with PostGIS**.
- Hosting: **local Bangladesh hosting / data center** (data residency inside the country).
- Web first; the API shall be mobile-ready from the start.
- Patient data shall be handled according to applicable national law, to be confirmed by legal review.

### 2.6 Assumptions and dependencies

- Hospitals will update availability regularly.
- A SMS gateway with local coverage, an email service, a mapping service and a medical registry (or manual verification process) are available.
- The hosting provider supports automated backups and a secondary site or replica.
- Reliable internet connectivity at hospital coordinator workstations.

---

## 3. System Architecture Overview

### 3.1 Technology stack

| Layer | Choice |
| --- | --- |
| Web frontend | Next.js (React) with TypeScript, responsive, English and Bengali |
| Mobile (later phase) | Flutter or React Native, consuming the same REST API |
| Backend | NestJS (TypeScript), modular monolith, REST + OpenAPI |
| Database | PostgreSQL with PostGIS |
| Cache, queues, timers | Redis (BullMQ for hold-expiry and notification jobs) |
| Real-time | WebSocket or Server-Sent Events for live availability updates |
| Object storage | S3-compatible storage hosted locally (verification documents) |
| Reverse proxy / security | Nginx with TLS and a web application firewall |
| Observability | Centralized logs, metrics and alerts |
| Deployment | Docker containers with CI/CD pipeline |

### 3.2 Logical components

- **API Gateway / Auth module:** authentication, RBAC, rate limiting.
- **Hospital module:** hospitals, staff, units, facilities, availability.
- **Search module:** filtering and geospatial queries.
- **Reservation module:** holds, priority scoring, state machine.
- **Notification module:** templates, SMS/email/in-app delivery, retries.
- **Admin module:** verification, configuration, reports, audit.
- **Scheduler/worker:** hold expiry, stale-data reminders, escalations.

### 3.3 Deployment view (local hosting)

- Two or more application instances behind a load balancer.
- PostgreSQL primary with a streaming replica; automated backups stored off-server.
- Redis with persistence enabled.
- Separate staging and production environments.
- Disaster recovery to a second location, if offered by the hosting provider.

### 3.4 Mobile readiness

The API shall be stateless, versioned (`/api/v1`), token-based (JWT access plus refresh tokens), and shall not depend on browser cookies, so that the later mobile app needs no backend redesign.

---

## 4. Functional Requirements

### 4.1 Authentication and accounts

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-AUTH-01 | The system shall allow a user to register with full name and a phone number (+880 format validated) and/or email, and shall require OTP verification before the account can submit reservations. | BRQ-1.1, BR-13 | M |
| FR-AUTH-02 | The system shall support login by OTP or by password, issuing a short-lived access token and a refresh token. | BRQ-1.1 | M |
| FR-AUTH-03 | OTPs shall be 6 digits, expire after 5 minutes, allow at most 5 attempts, be stored only as hashes, and be limited to 3 sends per target per 15 minutes. | BRQ-1.1 | M |
| FR-AUTH-04 | The system shall enforce role-based access with deny-by-default on every endpoint. | BRQ-1.4 | M |
| FR-AUTH-05 | The system shall temporarily lock login and throttle requests after repeated failures from the same account or IP. | NFR-5 | S |
| FR-AUTH-06 | The system shall support password reset through OTP. | BRQ-1.1 | S |
| FR-AUTH-07 | Users shall be able to view and edit their profile; changing phone or email shall require re-verification. | BRQ-1.1 | S |

### 4.2 Doctor registration and verification

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-DOC-01 | The system shall let a user apply as a doctor by providing license number, licensing body (e.g. BMDC), specialty, workplace and a proof document (PDF/JPG/PNG, max 5 MB). | BRQ-1.2 | M |
| FR-DOC-02 | License numbers shall be unique across the system. | BRQ-1.2 | M |
| FR-DOC-03 | Until verified, the doctor shall be treated as a public user with no priority weight. | BR-3 | M |
| FR-DOC-04 | A platform admin shall approve or reject each application, with a mandatory reason on rejection; the applicant shall be notified. | BRQ-7.1 | M |
| FR-DOC-05 | A platform admin shall be able to suspend or revoke a doctor; revocation shall remove priority weight from future requests and flag the doctor's pending requests for hospital attention. | BRQ-7.2 | M |

### 4.3 Hospital onboarding and staff

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-HOS-01 | The system shall let a hospital register with name, type (government, private, semi-government, charity), registration number, address, city, district, division, map pin (latitude/longitude), phone, emergency phone, email and supporting documents. | BRQ-2.1, BRQ-1.3 | M |
| FR-HOS-02 | A hospital shall not appear in any search result until verified by a platform admin. | BR-1 | M |
| FR-HOS-03 | A platform admin shall approve, reject (with reason) or suspend a hospital; suspension shall hide all its units immediately. | BRQ-7.1, BRQ-7.2 | M |
| FR-HOS-04 | A hospital admin shall create, deactivate and reactivate staff accounts with the role admin or coordinator; staff must verify their phone number. | BRQ-1.5 | M |
| FR-HOS-05 | A hospital admin shall edit the hospital profile; changes to name, registration number or location shall be flagged for admin review. | BRQ-2.1 | S |

### 4.4 Care units and facilities

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-CU-01 | A hospital admin shall create care units with name, type (ICU, CCU, NICU, PICU), floor/block, total beds, available beds, price per day and notes; unit names shall be unique within a hospital. | BRQ-2.2 | M |
| FR-CU-02 | The system shall reject a total-bed value lower than the number of available beds or lower than active holds. | BRQ-2.2 | M |
| FR-CU-03 | A hospital admin shall attach facilities from the master catalog to a unit, with an optional quantity for countable items. | BRQ-2.3 | M |
| FR-CU-04 | A hospital admin shall deactivate or reactivate a unit; deactivation shall be blocked while the unit has held or confirmed reservations. History shall be retained. | BRQ-2.7 | S |
| FR-CU-05 | A platform admin shall manage the facility catalog (unique code, name, category, applicable unit types). | BRQ-2.6 | S |

### 4.5 Availability management

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-AV-01 | Hospital staff shall update available beds and status (available, limited, full, closed) for a unit, with quick increment/decrement controls usable in no more than 3 taps. | BRQ-2.4 | M |
| FR-AV-02 | Available beds shall never exceed total beds. | BRQ-2.4 | M |
| FR-AV-03 | Status shall be suggested automatically: 0 beds = full; at or below 20% of total = limited (*default*); otherwise available. Staff may set closed manually. | BRQ-2.4 | S |
| FR-AV-04 | Every change shall record old and new values, the user and the timestamp, and update the unit's last-updated time. | BR-12, BRQ-2.5 | M |
| FR-AV-05 | Units not updated within 6 hours (*default*) shall be flagged as possibly outdated in search results, and the hospital's staff shall receive a reminder. | BR-10, BRQ-2.5 | M |
| FR-AV-06 | Staff shall be able to update several units on a single screen. | BRQ-2.4 | S |
| FR-AV-07 | Availability changes shall reach users viewing search results within 30 seconds, and within 5 seconds where real-time push is enabled. | BRQ-2.5 | S |
| FR-AV-08 | The system shall compute effective availability as available beds minus beds with an active hold, never below zero. | BR-8 | M |

### 4.6 Search and discovery

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-SR-01 | Search shall be available to guests without login. | BRQ-3.1 | M |
| FR-SR-02 | Filters shall include unit type, city or area, distance radius, facilities (all-of or any-of), availability, price range and hospital type. | BRQ-3.2 | M |
| FR-SR-03 | Location shall come from device geolocation (with consent) or from a manually chosen city or area. | BRQ-3.2 | M |
| FR-SR-04 | Each result shall show hospital name, unit name and type, effective availability and status, key facilities, price, distance, last-updated time, outdated flag and hospital phone. | BRQ-3.3 | M |
| FR-SR-05 | Results shall be sortable by distance, availability and most recent update; the default is distance, then availability. | BRQ-3.4 | S |
| FR-SR-06 | Results shall be paginated (20 per page, *default*). | NFR-2 | M |
| FR-SR-07 | Inactive units, unverified or suspended hospitals shall never appear; units with no effective availability shall appear only if the user selects "include full units". | BR-1 | M |
| FR-SR-08 | A detail page shall show full unit information, facilities, hospital contacts and a reservation button. | BRQ-3.5 | M |
| FR-SR-09 | Every search and detail page shall display the emergency notice with the hospital's emergency number and a call button. | BR-14 | M |
| FR-SR-10 | Users shall be able to search by hospital name or area text. | BRQ-3.2 | S |
| FR-SR-11 | A map view of results shall be available. | BRQ-3.6 | C |
| FR-SR-12 | The interface and search shall support English and Bengali. | BRQ-3.7 | S |

### 4.7 Reservation (public users and doctors)

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-RS-01 | Only logged-in, contact-verified users shall be able to submit a reservation; guests shall be prompted to register or log in first. | BRQ-4.1, BR-13 | M |
| FR-RS-02 | The request shall capture patient name, age or date of birth, gender, contact phone, guardian name and phone (mandatory if the patient is under 18), urgency (critical, urgent, stable) and optional condition notes. | BRQ-4.1 | M |
| FR-RS-03 | A doctor request shall additionally require a diagnosis (provisional is acceptable) and may include a referral note; the doctor's license number and verified badge shall be shown to the hospital. | BRQ-4.2, BR-6 | M |
| FR-RS-04 | On submission, in a single transaction that locks the care unit, the system shall recompute effective availability. If at least one bed is effectively available it shall create a hold (status *held*) lasting the default hold duration (15 minutes); otherwise it shall create the request as *requested* (queued) if the hospital permits queuing, or refuse with a clear message. | BRQ-4.3, BRQ-4.4, BR-7, BR-8 | M |
| FR-RS-05 | The system shall refuse a second active request for the same patient and the same unit. | BRQ-4.9, BR-9 | M |
| FR-RS-06 | A user shall have at most 3 active requests at a time (*default*). | BRQ-4.10 | S |
| FR-RS-07 | Every reservation shall receive a unique human-friendly reference code, shown on screen and sent by SMS. | BRQ-4.1 | M |
| FR-RS-08 | Requesters shall see their reservations with current status, hold countdown and a timeline of status changes. | BRQ-4.5 | M |
| FR-RS-09 | Requesters shall be able to cancel a reservation in status requested, held or confirmed, with an optional reason; the hold shall be released immediately. | BRQ-4.5 | M |
| FR-RS-10 | A scheduled job shall run at least every minute and mark expired holds as *expired*, releasing the bed and notifying the requester. | BRQ-4.8, BR-7 | M |
| FR-RS-11 | Doctors shall have a dashboard listing their reservations, filterable by status. | BRQ-4.2 | S |
| FR-RS-12 | Doctors shall be able to reuse previously entered patient details. | BRQ-4.2 | C |

### 4.8 Hospital request handling

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-RH-01 | Hospital staff shall see an inbox of requests for their hospital's units, ordered by priority score (descending) then creation time, filterable by unit, status and urgency. | BRQ-4.6 | M |
| FR-RH-02 | The request detail shall show patient information, urgency, diagnosis, requester role, verified badge and priority breakdown. | BRQ-4.6, BRQ-5.3 | M |
| FR-RH-03 | Staff shall confirm a request; the hold shall be extended to a confirmation window (*default* 60 minutes, configurable maximum) so the patient can arrive. | BRQ-4.6 | M |
| FR-RH-04 | Staff shall reject a request with a mandatory reason; the hold shall be released and the requester notified. | BRQ-4.6 | M |
| FR-RH-05 | Staff shall mark a confirmed reservation as admitted, cancelled or no-show; marking admitted shall release the hold and prompt staff to update available beds. | BRQ-4.7 | M |
| FR-RH-06 | Requests with critical urgency shall be visually highlighted and shall trigger an immediate SMS and in-app alert to hospital staff. | BRQ-6.2 | M |
| FR-RH-07 | If a request has no decision within the response window (*default* 10 minutes for critical, 30 minutes for others), the system shall notify the hospital admin and advise the requester to call the hospital or consider alternatives. | BRQ-4.6 | S |
| FR-RH-08 | Staff shall only access data of their own hospital. | BR-2, BR-11 | M |

### 4.9 Priority handling

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-PR-01 | The system shall compute a priority score at request creation using the rule in section 5.2. | BRQ-5.1, BRQ-5.2 | M |
| FR-PR-02 | Scoring weights shall be configurable by a platform admin without code changes. | BRQ-5.4 | S |
| FR-PR-03 | The score and its breakdown shall be stored with the reservation and shown to hospital staff. | BRQ-5.3 | S |
| FR-PR-04 | Priority shall only affect ordering; it shall never automatically cancel or displace an existing hold or confirmation, and the hospital shall always make the final decision. | BR-4, BR-5 | M |
| FR-PR-05 | Pending requests shall have their waiting-time component refreshed periodically (at least every 5 minutes). | BRQ-5.2 | S |

### 4.10 Notifications

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-NT-01 | The system shall notify requesters when a request is received, held, confirmed, rejected, cancelled, about to expire (5 minutes before) and expired. | BRQ-6.1 | M |
| FR-NT-02 | The system shall notify hospital staff of new requests, with immediate alerts for critical ones. | BRQ-6.2 | M |
| FR-NT-03 | Delivery shall be by SMS, with email and in-app notifications; push notifications shall be added with the mobile app. | BRQ-6.3 | M |
| FR-NT-04 | Failed deliveries shall be retried up to 3 times and the final status logged. | BRQ-6.3 | S |
| FR-NT-05 | Templates shall exist in English and Bengali, selected by the user's language preference. | NFR-9 | S |
| FR-NT-06 | Users shall not be able to disable transactional notifications about their active reservations. | BRQ-6.1 | M |

### 4.11 Administration, audit and reporting

| ID | Requirement | Trace | Pri |
| --- | --- | --- | --- |
| FR-AD-01 | A platform admin shall have queues for pending hospital and doctor verifications. | BRQ-7.1 | M |
| FR-AD-02 | A platform admin shall suspend and reactivate users, doctors and hospitals, with a recorded reason. | BRQ-7.2 | M |
| FR-AD-03 | The system shall keep an append-only audit log recording actor, action, entity, IP address, timestamp and metadata for availability changes, reservation transitions, verification decisions and every view of patient data. | BRQ-7.3, BR-11, BR-12 | M |
| FR-AD-04 | A platform admin shall see reports on availability freshness, requests per hospital, response times, outcomes, expiry and no-show rates, exportable as CSV. | BRQ-7.4 | S |
| FR-AD-05 | Users shall be able to report misuse; a platform admin shall review reports and block abusive accounts. | BRQ-7.5 | S |
| FR-AD-06 | A platform admin shall manage system parameters (hold duration, response windows, stale threshold, request cap, scoring weights) with changes audited. | BRQ-5.4 | S |

---

## 5. Business Logic Specifications

### 5.1 Effective availability

`effective_available = max(available_beds - active_holds, 0)`

where `active_holds` is the count of reservations in status *held* or *confirmed* whose hold has not expired. When staff mark a patient admitted and reduce available beds, the hold is released, so the same bed is never counted twice.

### 5.2 Priority scoring (default weights, configurable)

| Component | Rule | Points |
| --- | --- | --- |
| Verified doctor | Requester is a doctor with verified status | +40 |
| Clinical urgency | Critical / Urgent / Stable | +50 / +25 / 0 |
| Waiting time | +1 per 5 minutes waiting, capped | up to +10 |
| Public requester | Base | 0 |

- Maximum score is 100; ties are broken by earlier creation time.
- Examples: verified doctor + critical = 90; public + critical = 50; verified doctor + stable = 40; public + stable after 50 minutes = 10.
- Clinical urgency is deliberately weighted higher than the doctor bonus, so a critical public request outranks a stable doctor request.
- The score only orders the hospital's inbox. It never cancels or displaces an existing hold.

### 5.3 Reservation state transitions

| From | To | Trigger | Actor |
| --- | --- | --- | --- |
| (new) | held | Bed effectively available at submission | System |
| (new) | requested | No bed available and queuing allowed | System |
| requested | held | A bed becomes available and this request is next by priority | System |
| held | confirmed | Hospital accepts | Hospital staff |
| held | rejected | Hospital declines (reason required) | Hospital staff |
| held | expired | Hold duration elapsed | System |
| confirmed | admitted | Patient arrives and is admitted | Hospital staff |
| confirmed | no\_show | Patient did not arrive | Hospital staff |
| confirmed | expired | Confirmation window elapsed | System |
| requested / held / confirmed | cancelled | Requester or hospital cancels | Requester / staff |
| requested | rejected | Hospital declines | Hospital staff |

Terminal states: admitted, rejected, cancelled, expired, no\_show. Every transition is written to the reservation event history and the audit log.

### 5.4 Default system parameters

| Parameter | Default |
| --- | --- |
| Hold duration (awaiting hospital decision) | 15 minutes |
| Confirmation window after acceptance | 60 minutes (configurable maximum) |
| Hospital response window | 10 min (critical), 30 min (others) |
| Availability stale threshold | 6 hours |
| Limited status threshold | 20% of total beds |
| Active requests per user | 3 |
| OTP validity / attempts / resend limit | 5 min / 5 / 3 per 15 min |
| Search page size | 20 |
| Expiry job interval | 1 minute or less |
| Priority weights | As in section 5.2 |

### 5.5 Concurrency rule

Creating a hold shall lock the care unit row, recompute effective availability and insert the reservation in one database transaction, so two simultaneous requests can never take the last bed.

---

## 6. External Interface Requirements

### 6.1 User interfaces

| ID | Requirement |
| --- | --- |
| EIR-UI-01 | **Public/guest screens:** home with search bar and emergency notice, results list, unit detail, register/login, OTP verification. |
| EIR-UI-02 | **Public/doctor screens:** reservation form, my reservations with timeline and countdown, notifications, profile. |
| EIR-UI-03 | **Doctor screens:** doctor application, doctor dashboard, saved patients (could). |
| EIR-UI-04 | **Hospital screens:** quick availability board, units and facilities management, request inbox and detail, staff management, hospital profile. |
| EIR-UI-05 | **Admin screens:** verification queues, user/hospital/doctor management, facility catalog, system configuration, reports, audit log viewer. |
| EIR-UI-06 | All screens shall be responsive, support English and Bengali, and show clear loading, empty and error states. |

### 6.2 API interfaces

- REST over HTTPS, JSON payloads, versioned under `/api/v1`, documented with OpenAPI.
- Bearer-token (JWT) authentication; consistent error format with machine-readable codes.
- Pagination, filtering and sorting through query parameters.

**Endpoint outline**

| Area | Endpoints (method path) | Roles |
| --- | --- | --- |
| Auth | POST /auth/register, /auth/otp/request, /auth/otp/verify, /auth/login, /auth/refresh | Any |
| Search | GET /care-units, GET /care-units/{id}, GET /facilities | Guest+ |
| Doctor | POST /doctors/apply | Authenticated |
| Hospital | POST /hospitals, GET/PATCH /hospitals/{id}, POST /hospitals/{id}/staff | Hospital admin |
| Units | POST /hospitals/{id}/care-units, PATCH /care-units/{id}, PUT /care-units/{id}/facilities | Hospital admin |
| Availability | PATCH /care-units/{id}/availability | Hospital staff |
| Reservations | POST /reservations, GET /reservations, GET /reservations/{id}, POST /reservations/{id}/cancel | Requester |
| Hospital inbox | GET /hospital/reservations, POST /reservations/{id}/confirm, /reject, /admit, /no-show | Hospital staff |
| Notifications | GET /notifications, PATCH /notifications/{id}/read | Authenticated |
| Admin | GET /admin/verifications, POST /admin/verifications/{id}/approve and /reject, POST /admin/users/{id}/suspend, GET/PUT /admin/config, GET /admin/reports, GET /admin/audit-logs | Platform admin |
| Real-time | WebSocket or SSE channel for availability updates | Guest+ |

### 6.3 Software interfaces

| ID | Interface | Purpose |
| --- | --- | --- |
| EIR-SW-01 | SMS gateway (local provider) | OTP and notifications |
| EIR-SW-02 | Email service (SMTP/API) | Email notifications |
| EIR-SW-03 | Mapping and geocoding service | Map pin, distance, map view |
| EIR-SW-04 | S3-compatible object storage | Verification documents |
| EIR-SW-05 | Medical registry (future, optional) | Automated doctor verification |
| EIR-SW-06 | Hospital information systems (future) | Automatic availability sync |

### 6.4 Communication interfaces

- All traffic over HTTPS with TLS 1.2 or higher; HTTP redirected to HTTPS.
- WebSocket or SSE over secure channels for live updates.

---

## 7. Non-Functional Requirements

### 7.1 Performance

| ID | Requirement | Trace |
| --- | --- | --- |
| NFR-PERF-01 | Search results shall return within 2 seconds at the 95th percentile under 200 concurrent users. | NFR-2 |
| NFR-PERF-02 | An availability update shall be processed within 1 second at the 95th percentile. | NFR-3 |
| NFR-PERF-03 | Reservation creation shall complete within 3 seconds at the 95th percentile. | NFR-2 |
| NFR-PERF-04 | Initial page load for public pages shall stay under 500 KB transferred and be usable on a 3G connection. | NFR-4 |

### 7.2 Reliability and availability

| ID | Requirement | Trace |
| --- | --- | --- |
| NFR-REL-01 | Monthly availability shall be at least 99.9% (*to be confirmed*). | NFR-1 |
| NFR-REL-02 | RPO shall not exceed 15 minutes and RTO shall not exceed 1 hour. | NFR-1 |
| NFR-REL-03 | Backups shall be daily full plus continuous log archiving, stored off-server; restores shall be tested quarterly. | NFR-1 |
| NFR-REL-04 | Scheduled jobs shall be idempotent and shall catch up on missed runs after downtime. | BR-7 |
| NFR-REL-05 | If SMS delivery fails, the system shall fall back to in-app and email notification. | BRQ-6.3 |

### 7.3 Security

| ID | Requirement | Trace |
| --- | --- | --- |
| NFR-SEC-01 | TLS 1.2+ for all data in transit; disk and database encryption at rest. | NFR-5 |
| NFR-SEC-02 | Passwords shall be hashed with Argon2id or bcrypt; OTPs and tokens stored only as hashes. | NFR-5 |
| NFR-SEC-03 | Access tokens shall expire within 15 minutes; refresh tokens shall rotate and be revocable. | NFR-5 |
| NFR-SEC-04 | Sensitive patient fields (for example national ID) shall be encrypted at field level. | BR-11 |
| NFR-SEC-05 | The system shall mitigate the OWASP Top 10, including injection, XSS and CSRF, and set security headers. | NFR-5 |
| NFR-SEC-06 | OTP and reservation endpoints shall be rate-limited and protected against automated abuse (for example CAPTCHA). | R-2 |
| NFR-SEC-07 | Hospital data isolation shall be enforced at the API layer and covered by automated tests. | BR-2 |
| NFR-SEC-08 | Uploaded files shall be type-checked, size-limited and scanned for malware. | NFR-5 |
| NFR-SEC-09 | Secrets shall be kept outside source code; database accounts shall follow least privilege. | NFR-5 |
| NFR-SEC-10 | An independent security assessment shall be completed before go-live. | R-4 |

### 7.4 Privacy and compliance

| ID | Requirement | Trace |
| --- | --- | --- |
| NFR-PRIV-01 | Only data necessary for a reservation shall be collected. | NFR-6 |
| NFR-PRIV-02 | Patient data shall be visible only to the requester, authorized staff of the receiving hospital and authorized administrators. | BR-11 |
| NFR-PRIV-03 | All data shall reside on servers located in Bangladesh. | Constraint |
| NFR-PRIV-04 | A retention policy shall purge or anonymize patient data after a defined period (*to be confirmed*). | NFR-6 |
| NFR-PRIV-05 | Users shall accept terms of use and a privacy policy at registration. | NFR-6 |
| NFR-PRIV-06 | The system shall be reviewed against applicable national law before launch. | NFR-6 |

### 7.5 Usability, localization and maintainability

| ID | Requirement | Trace |
| --- | --- | --- |
| NFR-USE-01 | The web client shall target WCAG 2.1 level AA. | NFR-3 |
| NFR-USE-02 | A new user shall be able to find a unit and submit a request in under 3 minutes without training. | NFR-3 |
| NFR-LOC-01 | The interface shall support English and Bengali, the Asia/Dhaka time zone, BDT currency and +880 phone numbers. | NFR-9 |
| NFR-MNT-01 | The codebase shall be modular, linted and covered by automated tests (at least 70% on business logic). | NFR-8 |
| NFR-MNT-02 | A CI/CD pipeline shall run tests and deploy to staging and production; database changes shall use versioned migrations. | NFR-8 |
| NFR-SCL-01 | The design shall support at least 500 hospitals, 5,000 care units, 100,000 registered users and 500 concurrent users, with a stateless application tier that scales horizontally (*sizing to be confirmed*). | NFR-8 |
| NFR-OBS-01 | The system shall emit structured logs and metrics, with alerts for error rate, latency, job failures and SMS failures. | NFR-1 |

---

## 8. Data Requirements

| ID | Requirement |
| --- | --- |
| DR-01 | The logical data model shall follow the drafted schema: users, otp\_verifications, doctor\_profiles, hospitals, hospital\_staff, care\_units, facilities, care\_unit\_facilities, care\_unit\_availability\_log, patients, reservations, reservation\_events, notifications, audit\_logs, plus a system configuration table. |
| DR-02 | Timestamps shall be stored in UTC and displayed in Asia/Dhaka. |
| DR-03 | Hospitals, care units and users shall be deactivated rather than deleted so reservation history stays intact. |
| DR-04 | The database shall enforce integrity constraints: available beds not above total beds, unique active request per patient and unit, hold expiry required for held and confirmed states, and clinical fields required for doctor bookings. |
| DR-05 | Patient data shall be stored separately from account data and protected as specified in NFR-SEC-04 and NFR-PRIV-02. |
| DR-06 | Audit logs shall be append-only and shall not be editable through the application. |
| DR-07 | Availability change history shall be retained for reporting; retention periods for each data class shall be defined (*to be confirmed*). |
| DR-08 | Facility codes shall be unique and maintained only by platform admins. |

---

## 9. Traceability Matrix (BRS to SRS)

| BRS requirement | SRS requirements |
| --- | --- |
| BRQ-1.1 | FR-AUTH-01, 02, 03, 06, 07 |
| BRQ-1.2 | FR-DOC-01 to 05 |
| BRQ-1.3 | FR-HOS-01 to 03 |
| BRQ-1.4 | FR-AUTH-04 |
| BRQ-1.5 | FR-HOS-04 |
| BRQ-2.1 | FR-HOS-01, 05 |
| BRQ-2.2 | FR-CU-01, 02 |
| BRQ-2.3 | FR-CU-03 |
| BRQ-2.4 | FR-AV-01, 02, 03, 06 |
| BRQ-2.5 | FR-AV-04, 05, 07 |
| BRQ-2.6 | FR-CU-05 |
| BRQ-2.7 | FR-CU-04 |
| BRQ-3.1 to 3.7 | FR-SR-01 to 12 |
| BRQ-4.1 | FR-RS-01, 02, 07 |
| BRQ-4.2 | FR-RS-03, 11, 12 |
| BRQ-4.3, 4.4 | FR-RS-04 |
| BRQ-4.5 | FR-RS-08, 09 |
| BRQ-4.6 | FR-RH-01 to 04, 07 |
| BRQ-4.7 | FR-RH-05 |
| BRQ-4.8 | FR-RS-10 |
| BRQ-4.9 | FR-RS-05 |
| BRQ-4.10 | FR-RS-06 |
| BRQ-5.1, 5.2 | FR-PR-01, 04, 05 |
| BRQ-5.3 | FR-PR-03, FR-RH-02 |
| BRQ-5.4 | FR-PR-02, FR-AD-06 |
| BRQ-6.1 | FR-NT-01, 04, 06 |
| BRQ-6.2 | FR-NT-02, FR-RH-06 |
| BRQ-6.3 | FR-NT-03, 05 |
| BRQ-7.1 | FR-DOC-04, FR-HOS-03, FR-AD-01 |
| BRQ-7.2 | FR-DOC-05, FR-AD-02 |
| BRQ-7.3 | FR-AD-03 |
| BRQ-7.4, 7.5 | FR-AD-04, 05 |
| NFR-1 to NFR-10 | NFR-PERF, REL, SEC, PRIV, USE, LOC, MNT, SCL, OBS series |

---

## 10. Sample Acceptance Criteria

1. **Hold on last bed.** *Given* a unit with 1 effective bed, *when* two verified users submit requests at the same moment, *then* exactly one receives status *held* and the other is queued or refused with a clear message.
2. **Doctor priority.** *Given* a verified doctor's critical request and a public critical request, *when* the hospital opens its inbox, *then* the doctor's request appears first and its priority breakdown is visible.
3. **Hold expiry.** *Given* a held reservation, *when* 15 minutes pass without hospital action, *then* the status becomes *expired*, the bed returns to effective availability and the requester is notified.
4. **Stale data.** *Given* a unit not updated for more than 6 hours, *when* a user searches, *then* the result shows an outdated warning with the last-updated time.
5. **Hospital isolation.** *Given* staff of hospital A, *when* they request a reservation belonging to hospital B, *then* the system denies access and logs the attempt.
6. **Unverified hospital.** *Given* a hospital pending verification, *when* anyone searches, *then* none of its units appear.

---

## 11. Open Issues to Confirm Before Baselining

1. Decided: booking is paid at the hospital; the system takes no online payment or deposit.
2. Decided: hold duration, confirmation window and response windows are configurable by the platform admin, with the section 5.4 defaults until changed.
3. Queue policy: may hospitals disable queuing, and should the highest-priority queued request be promoted automatically when a bed is freed (assumed yes, notifying the requester)?
4. Decided: doctor verification is by manual review of documents; registry integration may follow later.
5. Decided: retention periods for patient data, audit logs and availability history are configurable.
6. Decided: the public sees bed counts and status levels.
7. Decided: Bangladesh law applies. Still to confirm: which rules cover health data and whether regulator approval is needed.
8. Choice of SMS provider, mapping service and hosting provider, and confirmation that the host meets the backup and recovery targets.
9. Decided: future scope, not in this release: inter-hospital transfer when a unit is full.
10. Dispute resolution ownership and process.
11. Final sizing assumptions in NFR-SCL-01 and the availability target in NFR-REL-01.

---

## 12. Revision History

| Version | Date | Description |
| --- | --- | --- |
| 0.1 | 2 December 2026 | Initial draft derived from BRS v0.1 |
