## ADDED Requirements

### Requirement: User can start recording audio

The system SHALL capture audio from the user's microphone using the Web Audio API when the user clicks the record button. The system SHALL display permission request if microphone access is not yet granted and handle permission denial gracefully.

#### Scenario: User has microphone permissions

- **WHEN** user clicks the "Start Recording" button
- **THEN** the system requests audio stream from microphone and displays recording UI with active visual indicator

#### Scenario: User denies microphone permission

- **WHEN** user clicks "Start Recording" and denies permission
- **THEN** the system displays an error message: "Microphone access denied. Please enable microphone permissions to record."

#### Scenario: User's browser does not support recording

- **WHEN** user tries to access recording feature on an unsupported browser
- **THEN** the system displays a message: "Your browser does not support audio recording. Please use Chrome, Firefox, or Safari."

### Requirement: User can stop recording

The system SHALL stop capturing audio and encode the recorded audio into a WAV file when the user clicks the stop button. The recorded audio data SHALL remain in memory for upload or replay.

#### Scenario: User stops recording after 5 seconds

- **WHEN** user clicks "Stop Recording" after 5 seconds of recording
- **THEN** the system stops audio capture and creates a WAV file containing the recorded audio

#### Scenario: User stops recording immediately

- **WHEN** user clicks "Stop Recording" within 1 second of starting
- **THEN** the system shows an error: "Recording must be at least 1 second long." No file is created.

### Requirement: User can cancel recording without saving

The system SHALL discard recorded audio data without creating a file when the user clicks the cancel button during recording.

#### Scenario: User cancels active recording session

- **WHEN** user clicks "Cancel" during an active recording
- **THEN** the system stops audio capture and discards the data without creating a file

### Requirement: Real-time recording duration display

The system SHALL display the current recording duration in MM:SS format that updates every 100ms during an active recording session.

#### Scenario: Duration updates during recording

- **WHEN** recording is active for 30 seconds
- **THEN** the UI displays "00:30" and continues counting up

### Requirement: User can preview recorded audio

The system SHALL provide a playback button that plays back the recorded audio file before uploading.

#### Scenario: User plays preview of recorded audio

- **WHEN** user clicks "Preview" after stopping recording
- **THEN** audio playback begins from the start

#### Scenario: User stops preview before completion

- **WHEN** user clicks the stop/pause button during preview playback
- **THEN** audio playback stops and playback position resets to start
