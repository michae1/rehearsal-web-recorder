## MODIFIED Requirements

### Requirement: User can start recording audio

The system SHALL capture audio from the user's microphone using the Web Audio API when the user clicks the record button OR when an external trigger (auto-record mode) calls the start function programmatically. The system SHALL display permission request if microphone access is not yet granted and handle permission denial gracefully.

#### Scenario: User has microphone permissions

- **WHEN** user clicks the "Start Recording" button
- **THEN** the system requests audio stream from microphone and displays recording UI with active visual indicator

#### Scenario: Recording started programmatically by auto-record mode

- **WHEN** the auto-record system calls the recorder's start function upon detecting instrument sound
- **THEN** the system begins recording exactly as if the user had tapped the record button, without any additional UI interaction required

#### Scenario: User denies microphone permission

- **WHEN** user clicks "Start Recording" and denies permission
- **THEN** the system displays an error message: "Microphone access denied. Please enable microphone permissions to record."

#### Scenario: User's browser does not support recording

- **WHEN** user tries to access recording feature on an unsupported browser
- **THEN** the system displays a message: "Your browser does not support audio recording. Please use Chrome, Firefox, or Safari."

### Requirement: User can stop recording

The system SHALL stop capturing audio and encode the recorded audio into a WAV file when the user clicks the stop button OR when an external trigger (auto-record mode) calls the stop function programmatically. The recorded audio data SHALL remain in memory for upload or replay.

#### Scenario: User stops recording after 5 seconds

- **WHEN** user clicks "Stop Recording" after 5 seconds of recording
- **THEN** the system stops audio capture and creates a WAV file containing the recorded audio

#### Scenario: Recording stopped programmatically by auto-record mode

- **WHEN** the auto-record system calls the recorder's stop function after 5 seconds of silence
- **THEN** the system stops audio capture and creates a WAV file, identical to a manual stop

#### Scenario: User stops recording immediately

- **WHEN** user clicks "Stop Recording" within 1 second of starting
- **THEN** the system shows an error: "Recording must be at least 1 second long." No file is created.
