# Business Requirement Specification

**Project:** Critical Care Unit (ICU / CCU / NICU / PICU) Reservation System **Document type:** Business Requirement Specification (BRS) **Version:** 0.1 (Draft) **Status:** For review

---

## 1. Introduction

### 1.1 Purpose

This document states the business needs for an online platform that lets hospitals publish the availability of their critical care units, and lets the general public and doctors search for and reserve those units. It describes *what* the business needs and *why*. It is the source document from which the Software Requirement Specification (SRS) will be derived.

### 1.2 Scope

The system covers four unit types: Intensive Care Unit (ICU), Coronary Care Unit (CCU), Neonatal Intensive Care Unit (NICU) and Pediatric Intensive Care Unit (PICU).

**In scope**

- Hospital registration and care unit listing, including facilities.
- Hospital-managed availability updates.
- Search and filtering of care units by the public and by doctors.
- Reservation requests by the public and by doctors on behalf of patients.
- Priority handling of doctor-originated requests.
- Hospital review (accept/reject) of reservation requests.
- Notifications, audit trail and platform administration.

**Out of scope (for this release)**

- Clinical records, treatment, or telemedicine.
- Ambulance dispatch and routing.
- Insurance claims processing.
- General ward or OPD bed booking.
- Integration with hospital information systems (HIS), which is a future phase.

### 1.3 Definitions and abbreviations

| Term | Meaning |
| --- | --- |
| ICU | Intensive Care Unit |
| CCU | Coronary Care Unit |
| NICU | Neonatal Intensive Care Unit |
| PICU | Pediatric Intensive Care Unit |
| Care unit | A named ICU, CCU, NICU or PICU within a hospital |
| Reservation | A request to reserve a bed in a care unit for a patient |
| Hold | A temporary reservation of a bed pending hospital confirmation or patient arrival |
| Effective availability | Hospital-reported free beds minus beds currently held |
| BRS / SRS | Business / Software Requirement Specification |

---

## 2. Business Context

### 2.1 Problem statement

When a patient needs critical care, families and doctors often call hospitals one by one to find a free ICU bed. This wastes critical time, relies on outdated information, and disadvantages people without personal contacts. Hospitals have no central channel to publish real-time availability or to receive structured, prioritized requests.

### 2.2 Business opportunity

A central, searchable platform that shows trustworthy, current availability and supports structured reservation requests can shorten the time to find critical care, improve bed utilization for hospitals, and make access more transparent.

### 2.3 Business objectives

| ID | Objective |
| --- | --- |
| BO-1 | Reduce the time needed to locate an available critical care bed. |
| BO-2 | Give hospitals a single, simple channel to publish and manage availability. |
| BO-3 | Give the public equal, transparent access to critical care information. |
| BO-4 | Allow doctors to secure care for patients with appropriate priority and clinical justification. |
| BO-5 | Improve utilization of critical care beds through accurate, timely data. |
| BO-6 | Protect patient privacy and maintain accountability through audit trails. |

### 2.4 Success criteria (suggested, to be confirmed)

- Percentage of listed units whose availability was updated within the last 6 hours.
- Average time from search to a confirmed reservation.
- Share of reservation requests answered by hospitals within the agreed response window.
- Number of onboarded, verified hospitals and doctors.
- Rate of expired or no-show holds (to be minimized).

---

## 3. Stakeholders

| Stakeholder | Role / interest |
| --- | --- |
| Hospital management | Lists the hospital and units; wants better utilization and fewer inefficient phone inquiries. |
| Hospital ICU coordinators / staff | Update availability daily; review and act on requests. |
| Doctors | Need fast, reliable placement for their patients; expect priority for verified referrals. |
| General public (patients, families) | Need to find and reserve a unit quickly during emergencies. |
| Platform administrator | Verifies hospitals and doctors, resolves disputes, monitors the platform. |
| Health authority / regulator | Interest in transparency, data protection and fair access. |
| Platform owner / project sponsor | Funds and operates the system. |

---

## 4. User Classes

| User class | Description | Key needs |
| --- | --- | --- |
| Hospital Admin | Manages hospital profile, units, staff accounts. | Control over hospital data; staff management. |
| Hospital Staff (Coordinator) | Day-to-day updates and request handling. | Very fast availability updates; clear request inbox. |
| Doctor | Verified medical practitioner. | Search, book on behalf of patients, track status. |
| Public User | Patient or family member. | Simple search; easy request; status visibility. |
| Platform Admin | Operates the platform. | Verification, oversight, audit. |

---

## 5. Business Rules

| ID | Rule |
| --- | --- |
| BR-1 | Only hospitals verified by the platform administrator may appear in search results. |
| BR-2 | Only hospital staff of a hospital may change the availability and units of that hospital. |
| BR-3 | Doctors must be verified (valid medical registration number) before receiving priority treatment of their bookings. |
| BR-4 | A reservation is a request that the hospital reviews; the hospital makes the final accept/reject decision. The system does not force admission. |
| BR-5 | Bookings made by a verified doctor carry extra weight in the hospital's request queue. Weight is based on doctor verification and clinical urgency, and is visible to the hospital. |
| BR-6 | A doctor booking must include a diagnosis (or provisional diagnosis) and an urgency level. |
| BR-7 | A bed may be held for a limited time only. Holds expire automatically if not confirmed or acted upon. |
| BR-8 | The same bed must not be promised to more than one patient. Effective availability must account for active holds. |
| BR-9 | The same patient may not have more than one active request for the same care unit. |
| BR-10 | Every availability display must show when it was last updated. Data not updated within a defined period must be flagged as possibly outdated. |
| BR-11 | Patient information is confidential. It is visible only to the requester, the receiving hospital's authorized staff, and authorized administrators. |
| BR-12 | All changes to availability and all reservation status changes must be recorded with who made them and when. |
| BR-13 | Public users must verify their phone number or email before submitting a request. |
| BR-14 | The platform must display a clear notice that, in a life-threatening emergency, users should contact the hospital or emergency services directly. |

---

## 6. Business Process Overview

### 6.1 Hospital onboarding

1. Hospital submits registration with documents.
2. Platform admin reviews and verifies or rejects.
3. Hospital admin adds care units, facilities and staff accounts.

### 6.2 Availability management

1. Hospital staff update total/available beds and status for each unit.
2. System records the change and shows the new availability and timestamp to all users.

### 6.3 Search and reservation (public user)

1. User searches with criteria (unit type, location, facilities, availability, price).
2. System returns a ranked list showing effective availability and last update time.
3. User selects a unit and submits patient details and urgency.
4. System places a temporary hold if a bed is effectively available; otherwise queues the request.
5. Hospital reviews and confirms or rejects.
6. User is notified; if confirmed, the user brings the patient before the hold expires.
7. Hospital marks the patient admitted, cancelled or no-show.

### 6.4 Search and reservation (doctor)

Same as 6.3, but the doctor supplies clinical details and the request is given higher priority in the hospital's queue.

### 6.5 Reservation statuses

Requested, Held, Confirmed, Admitted, Rejected, Cancelled, Expired, No-show.

---

## 7. Business Requirements

Priority key: **M** = Must have, **S** = Should have, **C** = Could have.

### 7.1 Account and verification

| ID | Requirement | Priority |
| --- | --- | --- |
| BRQ-1.1 | The business requires public users to register and verify using phone or email. | M |
| BRQ-1.2 | The business requires doctors to register with a medical license number and be verified by the platform admin. | M |
| BRQ-1.3 | The business requires hospitals to register and be verified before being listed. | M |
| BRQ-1.4 | The business requires role-based access so each user class sees only permitted functions. | M |
| BRQ-1.5 | The business requires hospital admins to create and manage staff accounts for their hospital. | M |

### 7.2 Hospital and care unit management

| ID | Requirement | Priority |
| --- | --- | --- |
| BRQ-2.1 | Hospitals can create a profile with name, type, location, and contact and emergency numbers. | M |
| BRQ-2.2 | Hospitals can list multiple care units, each with a type (ICU, CCU, NICU, PICU), bed counts and price. | M |
| BRQ-2.3 | Hospitals can attach facilities (from a standard catalog) and quantities to each unit. | M |
| BRQ-2.4 | Hospitals can update availability (free beds and status: available, limited, full, closed) quickly, ideally in a few taps. | M |
| BRQ-2.5 | The system displays the last-updated time for each unit and flags outdated data. | M |
| BRQ-2.6 | The platform admin can maintain the master catalog of facilities. | S |
| BRQ-2.7 | Hospitals can deactivate a unit without deleting its history. | S |

### 7.3 Search and discovery

| ID | Requirement | Priority |
| --- | --- | --- |
| BRQ-3.1 | Anyone can search care units without logging in. | M |
| BRQ-3.2 | Search supports filters: unit type, location/distance, city, facilities, availability, price range, hospital type. | M |
| BRQ-3.3 | Results show hospital name, unit type, effective availability, key facilities, price, distance and last-updated time. | M |
| BRQ-3.4 | Results can be sorted by distance, availability and recency of update. | S |
| BRQ-3.5 | Users can open a detail page for a unit and see hospital contact numbers. | M |
| BRQ-3.6 | Users can use a map view of results. | C |
| BRQ-3.7 | Search supports both English and Bengali. | S |

### 7.4 Reservation

| ID | Requirement | Priority |
| --- | --- | --- |
| BRQ-4.1 | Verified public users can submit a reservation request for a patient with required patient and urgency information. | M |
| BRQ-4.2 | Verified doctors can submit a reservation on behalf of a patient with diagnosis, urgency and referral note. | M |
| BRQ-4.3 | The system places a time-limited hold when a bed is effectively available. | M |
| BRQ-4.4 | If no bed is effectively available, the request may be queued, subject to hospital policy. | S |
| BRQ-4.5 | Requesters can track the status of their reservations and cancel them. | M |
| BRQ-4.6 | Hospitals can view a prioritized inbox of requests and confirm or reject, with a reason on rejection. | M |
| BRQ-4.7 | Hospitals can mark outcomes: admitted, cancelled, no-show. | M |
| BRQ-4.8 | Holds expire automatically and release the bed. | M |
| BRQ-4.9 | The system prevents duplicate active requests by the same patient for the same unit. | M |
| BRQ-4.10 | The system limits the number of simultaneous active requests per user to reduce abuse. | S |

### 7.5 Priority handling

| ID | Requirement | Priority |
| --- | --- | --- |
| BRQ-5.1 | Doctor bookings are ranked higher than public bookings in the hospital's queue, based on a documented priority scoring rule. | M |
| BRQ-5.2 | The priority rule considers doctor verification, clinical urgency and waiting time. | M |
| BRQ-5.3 | Hospitals can see why a request received its priority. | S |
| BRQ-5.4 | The business can adjust the priority rule without major redevelopment. | S |

### 7.6 Notifications

| ID | Requirement | Priority |
| --- | --- | --- |
| BRQ-6.1 | Requesters are notified when a request is received, confirmed, rejected, cancelled or about to expire. | M |
| BRQ-6.2 | Hospital staff are notified of new requests, especially critical-urgency ones. | M |
| BRQ-6.3 | Notifications are available by SMS, and optionally email and push. | M |

### 7.7 Administration and oversight

| ID | Requirement | Priority |
| --- | --- | --- |
| BRQ-7.1 | The platform admin can approve or reject hospital and doctor verification. | M |
| BRQ-7.2 | The platform admin can suspend users, doctors or hospitals. | M |
| BRQ-7.3 | The platform keeps an audit log of availability changes, reservation actions and access to patient data. | M |
| BRQ-7.4 | The platform admin can view reports: availability freshness, requests, response times, outcomes. | S |
| BRQ-7.5 | The platform admin can handle disputes and reports of misuse. | S |

---

## 8. Non-Functional Business Requirements

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-1 | Availability | The system must be highly available since it supports emergencies; target uptime to be agreed (e.g. 99.9%). |
| NFR-2 | Performance | Search results should appear within a few seconds under normal load. |
| NFR-3 | Usability | Public flow must be usable by non-technical users under stress; hospital update flow must be completed in seconds. |
| NFR-4 | Mobile | The system must work well on low-end mobile devices and slow networks. |
| NFR-5 | Security | Role-based access, encrypted transmission and storage of sensitive data, protection against account abuse. |
| NFR-6 | Privacy | Patient data handled in line with applicable laws and the health authority's guidance. |
| NFR-7 | Auditability | All sensitive actions traceable to a user and time. |
| NFR-8 | Scalability | Must support growth in hospitals, users and concurrent searches without redesign. |
| NFR-9 | Localization | English and Bengali interface; local time zone and currency (BDT). |
| NFR-10 | Data accuracy | Mechanisms to keep availability data fresh and to flag stale data. |

---

## 9. Assumptions, Constraints and Dependencies

### 9.1 Assumptions

- Hospitals are willing and able to update availability regularly.
- Users have access to a smartphone or computer with internet.
- A reliable method exists to verify doctors' registration numbers.
- Hospitals retain final authority over admission.

### 9.2 Constraints

- Must comply with national laws on health data and electronic transactions.
- The platform does not provide medical advice or guarantee admission.
- Budget and timeline to be defined by the sponsor.

### 9.3 Dependencies

- SMS gateway and email provider.
- Map and geolocation service.
- Access to medical council registry (or manual verification process).
- Hosting with adequate security and uptime.

---

## 10. Risks

| ID | Risk | Impact | Mitigation |
| --- | --- | --- | --- |
| R-1 | Hospitals do not update availability, so data becomes stale. | High | Last-updated display, stale flags, reminders, simple update UI, onboarding support. |
| R-2 | Fake or abusive bookings block real patients. | High | OTP verification, request limits, hold expiry, penalties, doctor verification. |
| R-3 | Disputes over fairness of doctor priority. | Medium | Transparent scoring, clinical info required, hospital makes final decision. |
| R-4 | Patient data breach. | High | Encryption, access control, audit logs, minimal data collection. |
| R-5 | Users rely on the system in emergencies when it is slow or down. | High | Emergency notice with direct contact numbers, high availability design. |
| R-6 | Low hospital adoption. | High | Phased rollout, partnerships with health authority, free onboarding. |
| R-7 | Legal or liability concerns about reservations and outcomes. | Medium | Clear terms of use, legal review, disclaimers. |

---

## 11. Release Plan (suggested)

| Phase | Content |
| --- | --- |
| Phase 1 (MVP) | Hospital registration and verification, unit and facility listing, availability updates, public search. |
| Phase 2 | Reservation requests, holds, hospital inbox, notifications. |
| Phase 3 | Doctor verification and priority system. |
| Phase 4 | Real-time updates, mobile app, reports and analytics, HIS integration. |

---

## 12. Open Questions

1. Will booking be free, require a deposit, or be paid at the hospital?
2. What is the standard hold duration, and does it vary by urgency?
3. How will doctor licenses be verified (registry integration or manual review)?
4. What response time is expected from hospitals before a request escalates or expires?
5. Which regulations on health data apply, and is approval from the health authority required?
6. Should the public see exact bed counts or only status levels (available / limited / full)?
7. Is there a need to support transfers between hospitals when a unit is full?
8. Who is responsible for resolving disputes, and by what process?

---

## 13. Approval

| Name | Role | Signature | Date |
| --- | --- | --- | --- |
|  | Project Sponsor |  |  |
|  | Business Owner |  |  |
|  | Hospital Representative |  |  |
|  | Medical Advisor |  |  |

---

## 14. Mapping to the SRS

When preparing the SRS, each BRQ and BR item above should be expanded into functional requirements (FR) with inputs, outputs, validations and error handling, and each NFR into measurable system requirements. A traceability matrix linking BRQ → FR → test case is recommended. The database schema already drafted can be used as the basis of the SRS data requirements section.
