## ADDED Requirements

### Requirement: System displays list of all recorded audio records

The system SHALL query the database and display all audio recordings for the authenticated user in a table with columns for timestamp, duration, filename, and action buttons. Records SHALL be sorted by creation timestamp in descending order (newest first).

#### Scenario: User views empty recordings list

- **WHEN** a new user navigates to the records page with no recordings yet
- **THEN** the system displays message: "No recordings yet. Record your first audio file!"

#### Scenario: User views list with existing recordings

- **WHEN** user navigates to records list with 5 existing recordings
- **THEN** the system displays all 5 recordings in a table sorted newest-first with columns: Created, Duration, Filename, Actions

#### Scenario: List loads with many records

- **WHEN** user account has 100+ recordings
- **THEN** the system implements pagination, displaying 10 records per page with navigation buttons

### Requirement: User can filter recordings by date range

The system SHALL provide date range filters (from date, to date) that filter displayed recordings. Filtering SHALL update the list immediately without page reload.

#### Scenario: User filters for recordings from specific date

- **WHEN** user enters start date "2026-02-20" and end date "2026-02-26"
- **THEN** the system displays only recordings created within that date range

#### Scenario: User clears applied filters

- **WHEN** user clicks "Clear Filters"
- **THEN** the system displays all recordings again

### Requirement: User can delete individual recordings

The system SHALL allow users to delete individual recordings by clicking a delete button. Deleting SHALL remove both the metadata from database and the audio file from storage. System SHALL ask for confirmation before deletion.

### Requirement: User can download individual recordings

The system SHALL display a download button for each recording. When clicked the system SHALL generate a time‑limited signed URL and initiate a file download in the user's browser. The signed URL SHALL expire after one hour to prevent unauthorized access.

#### Scenario: User clicks download button

- **WHEN** user clicks the download button for a recording
- **THEN** the browser starts downloading the corresponding WAV file using a signed URL returned by the API

#### Scenario: Download URL expires after one hour

- **WHEN** the signed URL is used more than one hour after generation
- **THEN** the download fails with an error message like "This recording link has expired. Please reload the page."

### Requirement: Play icon triggers immediate playback

The play/stop icon shown next to each recording SHALL not merely expand a hidden player but start playback of the audio automatically. Expansion of the row may still occur, but users must hear the audio as soon as they tap the icon.

#### Scenario: Tap play icon

- **WHEN** user taps the play icon on a recording row
- **THEN** the audio begins playing immediately (row may expand to show controls)

#### Scenario: User confirms deletion of a recording

- **WHEN** user clicks delete button on a recording and confirms deletion
- **THEN** the system removes the record from the database and deletes the audio file from storage

#### Scenario: User cancels deletion

- **WHEN** user clicks delete button, sees confirmation dialog, and clicks "Cancel"
- **THEN** the recording is not deleted and dialog closes

#### Scenario: Deletion fails due to database error

- **WHEN** deletion is attempted but database connection fails
- **THEN** the system displays error: "Failed to delete recording. Please try again." The recording remains intact.

### Requirement: System loads and displays recording metadata quickly

The system SHALL fetch and display the recordings list within 2 seconds for typical user accounts (< 100 recordings).

#### Scenario: List loads with acceptable performance

- **WHEN** user with 50 recordings navigates to records page
- **THEN** the full list loads and displays within 2 seconds

### Requirement: User can search recordings by filename

The system SHALL provide a search text box that filters recordings by filename using case-insensitive substring matching.

#### Scenario: User searches for recording by partial filename

- **WHEN** user types "meeting" in search box with recordings named "Team Meeting - Feb 20", "Daily sync", "Client Meeting"
- **THEN** the system displays "Team Meeting - Feb 20" and "Client Meeting", filtering out "Daily sync"

#### Scenario: Search returns no results

- **WHEN** user searches for filename "xyz123" which doesn't exist
- **THEN** the system displays "No recordings found matching 'xyz123'"
