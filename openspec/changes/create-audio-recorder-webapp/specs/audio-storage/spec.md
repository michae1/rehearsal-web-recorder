## ADDED Requirements

### Requirement: User can upload recorded audio to storage

The system SHALL upload the recorded WAV file to Supabase Storage when the user clicks the "Upload" button. The file path SHALL be `recordings/{timestamp}-{uuid}.wav`. The system SHALL display upload progress with a percentage indicator.

#### Scenario: Successfully upload audio file

- **WHEN** user clicks "Upload" with a valid recorded audio file
- **THEN** the file is uploaded to Supabase Storage at path `recordings/{timestamp}-{uuid}.wav` and progress indicator reaches 100%

#### Scenario: Upload fails due to network error

- **WHEN** network connection is lost during upload at 50% progress
- **THEN** the system stops upload and displays error: "Upload failed due to network error. Please try again."

#### Scenario: Upload fails due to storage quota exceeded

- **WHEN** user attempts upload but Supabase Storage quota is exceeded
- **THEN** the system displays error: "Storage quota exceeded. Please delete older recordings or upgrade your plan."

#### Scenario: Upload is retried after failure

- **WHEN** user clicks "Upload" after a previous failed upload
- **THEN** the system retries the upload completely (not resuming from previous attempt)

### Requirement: System validates audio file before upload

The system SHALL verify that the audio file is valid WAV format and contains audio data before transmitting to storage.

#### Scenario: Audio file is valid WAV format

- **WHEN** system processes recorded audio before upload
- **THEN** it confirms file format is WAV and contains audio samples

#### Scenario: Audio data appears corrupted

- **WHEN** recorded audio data cannot be validated as proper WAV format
- **THEN** the system displays error: "Recording appears corrupted. Please try recording again."

### Requirement: Uploaded files are stored with proper access controls

The system SHALL store uploaded audio files in Supabase Storage with Row Level Security (RLS) rules so files are only accessible to authenticated users who own them.

#### Scenario: Authenticated user accesses own recording

- **WHEN** authenticated user requests their own uploaded recording file
- **THEN** Supabase Storage serves the file

#### Scenario: Unauthenticated user attempts to access recording

- **WHEN** unauthenticated request attempts to download a recording from Supabase Storage
- **THEN** access is denied with 403 Forbidden

### Requirement: System generates signed URLs for playback

The system SHALL generate time-limited signed URLs for audio files to enable playback without exposing storage credentials. Signed URLs SHALL expire after 1 hour.

#### Scenario: Generate playback URL for stored recording

- **WHEN** user requests to play a stored recording
- **THEN** system generates a signed URL valid for 1 hour and uses it for playback

#### Scenario: Playback URL expires after 1 hour

- **WHEN** playback URL is used more than 1 hour after generation
- **THEN** the URL is invalid and playback fails with error: "This recording link has expired. Please reload the page."
