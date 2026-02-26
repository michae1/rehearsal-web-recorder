## ADDED Requirements

### Requirement: User can play stored audio recordings

The system SHALL provide a playback button for each recorded audio in the records list that opens an audio player. The player SHALL support standard playback controls (play, pause, stop) and display current time and total duration.

#### Scenario: User plays stored recording

- **WHEN** user clicks play button on a recording in the list
- **THEN** audio player opens and begins playback from start

#### Scenario: User pauses playback

- **WHEN** audio is playing and user clicks pause button
- **THEN** audio stops and can be resumed from the same position by clicking play again

#### Scenario: User stops playback

- **WHEN** user clicks stop button during playback
- **THEN** audio stops and playback position resets to start (0:00)

### Requirement: Audio player displays playback progress

The system SHALL display current playback time in MM:SS format and allow user to seek to any position by clicking on the progress bar. Total duration SHALL be displayed to the right of the progress bar.

#### Scenario: User seeks to middle of recording

- **WHEN** user clicks at 50% position on progress bar of 2-minute recording
- **THEN** playback seeks to approximately 1:00 mark and continues playing

#### Scenario: Playback reaches end of recording

- **WHEN** audio playback completes to the end
- **THEN** playback stops automatically and progress shows total duration for that recording

#### Scenario: User seeks past end of recording

- **WHEN** user attempts to seek beyond total duration
- **THEN** playback stops and progress resets to start

### Requirement: Audio player supports volume control

The system SHALL provide a volume slider that allows user to adjust playback volume from 0% (mute) to 100% (maximum).

#### Scenario: User adjusts volume to 50%

- **WHEN** user drags volume slider to middle position
- **THEN** audio playback volume is reduced to approximately 50% of system volume

#### Scenario: User mutes audio

- **WHEN** user sets volume slider to 0%
- **THEN** no sound is heard during playback

### Requirement: System generates accessible playback URL from storage

The system SHALL retrieve the stored audio file from Supabase Storage using a signed URL and stream it to the HTML5 audio element for playback. Expired URLs SHALL trigger graceful error handling.

#### Scenario: Playback URL is generated successfully

- **WHEN** user clicks play button on stored recording
- **THEN** system generates signed URL from storage and loads audio for playback

#### Scenario: Signed URL has expired

- **WHEN** playback is attempted on a recording whose signed URL expired
- **THEN** system displays error: "Unable to load audio file. Please try again." and reloads page refreshes the URL

#### Scenario: Audio file is missing from storage

- **WHEN** playback is attempted but audio file is not found in Supabase Storage
- **THEN** system displays error: "Recording file not found in storage"

### Requirement: Playback handles network interruptions gracefully

The system SHALL buffer audio data and allow playback to continue if network connection is temporarily interrupted. If connection loss exceeds buffer duration, playback shall pause with error message.

#### Scenario: Brief network interruption during playback

- **WHEN** network connection drops for 2 seconds during playback
- **THEN** audio pauses temporarily and resumes when connection is restored

#### Scenario: Prolonged network loss during playback

- **WHEN** network connection is lost for more than 10 seconds during playback
- **THEN** playback stops with error: "Connection lost. Please check your internet and try again."

### Requirement: Player closes or minimizes when not in use

The system SHALL allow user to close the audio player by clicking an X button or escape key, returning to the records list view.

#### Scenario: User closes audio player

- **WHEN** user clicks X button on audio player
- **THEN** audio playback stops and player closes, returning to records list view

#### Scenario: User presses Escape key

- **WHEN** audio player is open and user presses Escape key
- **THEN** audio playback stops and player closes
