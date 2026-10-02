# organizer/investor-qr-signup-link

## Purpose

Gives organizers an outbound channel to bring in sponsors themselves — a shareable QR/link that drops an outside investor straight into that event's sponsorship page, rather than the event only being discoverable from inside the app.

## Requirements

### Requirement: QR/link generation
The system SHALL generate a URL of the form `/invest/:eventId?ref=organizer` for the current event, and SHALL render it both as a copyable text link and as a scannable QR code image on the same control.

#### Scenario: Organizer copies the link
- **WHEN** the organizer clicks "copy link"
- **THEN** the exact URL SHALL be copied to the clipboard and a confirmation (toast) SHALL be shown

### Requirement: Landing page shows event context before asking for signup
Visiting `/invest/:eventId` SHALL show the target event's title and a one-line pitch before presenting the signup form, so a cold visitor understands what they're being asked to back.

#### Scenario: Invalid or missing eventId
- **WHEN** `:eventId` does not match any seeded `Event`
- **THEN** the page SHALL show a clear "event not found" state rather than a broken form bound to nothing

### Requirement: Signup creates an investor identity and expresses interest
Submitting the signup form SHALL create a new `InvestorProfile` (firm name, focus areas from the form) and a new `Investment` record for the target event with `status: "interested"`, then redirect to that event's sponsorship-tier page.

#### Scenario: Returning mock session
- **WHEN** the visitor already has an active investor session (per `src/lib/session.tsx`)
- **THEN** the system SHALL skip the signup form, reuse the existing `InvestorProfile`, create the `Investment` record for this event if one doesn't already exist, and redirect directly

### Requirement: No dashboard chrome on this route
This page SHALL render without the shared dashboard shell (nav, avatar menu) since a first-time visitor arriving via QR has no session yet — consistent with `common/dashboard-shell`'s scope only covering authenticated-session routes.

#### Scenario: Visitor has no session
- **WHEN** a brand-new visitor scans the QR code
- **THEN** the page SHALL render under the bare layout used by Landing/Role Entry, not the dashboard shell

### Requirement: Pitch, then sign up
The investor landing page SHALL present the event (organizer, city and tier, dates, registrants including the share from tier-3+ cities, needs, and the price of the cheapest package) and create the investor account in one step, with confetti, landing on the packages. It SHALL NOT express interest on the investor's behalf. The organizer's link SHALL be copyable, and its QR downloadable.

#### Scenario: New firm signs up
- **WHEN** a visitor submits a firm name
- **THEN** they land on the packages with no interest recorded yet
