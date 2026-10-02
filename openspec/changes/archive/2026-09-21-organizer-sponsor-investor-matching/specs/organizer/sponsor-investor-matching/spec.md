# Spec Delta

## Purpose

Lets an organizer review and respond to investor/sponsor interest expressed in their event, replacing the cold-email grind confirmed as the current real-world default in `docs/Problem Statement.md`.

## ADDED Requirements

### Requirement: Interested-parties list
The page SHALL list every `Investment` record where `eventId` matches the current event and `status` is `"interested"`, showing the investor's firm name and the tier they expressed interest in.

#### Scenario: No interest yet
- **WHEN** no `Investment` records with `status: "interested"` exist for this event
- **THEN** the page SHALL show an empty state that nudges the organizer to share their investor QR/link (linking to `organizer/investor-qr-signup-link`), not a bare empty list

### Requirement: Accept/decline changes investment status
The organizer SHALL be able to accept (transition `status` to `"confirmed"`) or decline (remove the record, or mark it in a way that excludes it from future listings) an interested party's `Investment` record.

#### Scenario: Accepting confirms the investment
- **WHEN** the organizer accepts an interested party
- **THEN** that `Investment.status` SHALL become `"confirmed"`, and the record SHALL move out of the "interested" list into a "confirmed sponsors" section on the same page

### Requirement: Sponsorship tiers are read-only here
This page SHALL display the event's existing `sponsorshipTiers` (name, price, perks) for context but SHALL NOT allow editing them — tier editing belongs to `organizer/create-manage-event`, not duplicated here.

#### Scenario: Organizer wants to change a tier's price
- **WHEN** viewing this page
- **THEN** there SHALL be no inline edit control for `sponsorshipTiers`; a link to the event's edit page SHALL be provided instead
