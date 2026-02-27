## ADDED Requirements

### Requirement: User can enable auto-record mode

The system SHALL provide a toggle switch on the main screen that enables or disables auto-record mode. The toggle state SHALL be persisted in `localStorage` so it survives page reloads.

#### Scenario: User enables auto-record mode

- **WHEN** the user taps the auto-record toggle to the ON position
- **THEN** the system requests microphone permission, begins monitoring audio level, and shows a live level indicator in the header

#### Scenario: Toggle state persists after reload

- **WHEN** the user enables auto-record mode and reloads the page
- **THEN** the toggle is shown as ON and monitoring resumes automatically

#### Scenario: User disables auto-record during monitoring

- **WHEN** the user taps the toggle to OFF while the system is monitoring (not yet recording)
- **THEN** monitoring stops, the level indicator disappears, and the system returns to manual mode

### Requirement: System automatically starts recording when instruments are detected

When auto-record mode is enabled and the system is in monitoring state (not recording), the system SHALL start recording automatically when the microphone RMS audio level exceeds the activation threshold (calibrated for instrument levels).

#### Scenario: Instrument sound level exceeds threshold

- **WHEN** auto-record is ON, monitoring is active, and the RMS level exceeds the activation threshold
- **THEN** the system starts recording immediately, the FAB changes to the stop icon, and the recording banner appears

#### Scenario: Sound detected while recording is already active

- **WHEN** instrument sound is detected while recording is already in progress
- **THEN** the system continues recording without interruption (recording is not restarted)

### Requirement: System automatically stops recording after sustained silence

When auto-record mode is enabled and recording is in progress, the system SHALL stop recording automatically after the audio level remains below the activation threshold for 5 seconds. The 5-second window prevents premature stops during typical pauses between musical phrases or takes.

#### Scenario: Band stops playing

- **WHEN** auto-record is ON, recording is active, and the RMS level stays below threshold for 5 consecutive seconds
- **THEN** the system stops recording and the stopped-recording banner is shown (Зберегти / Скасувати)

#### Scenario: Brief silence between phrases

- **WHEN** the RMS level drops below threshold for less than 5 seconds then rises again
- **THEN** recording continues uninterrupted

### Requirement: System shows live audio level indicator during monitoring

When auto-record mode is enabled and monitoring is active, the system SHALL display a real-time audio level indicator so the user can verify the microphone is picking up the room.

#### Scenario: Monitoring indicator visible

- **WHEN** auto-record is ON and monitoring is active (not recording)
- **THEN** a level bar animates in the header area reflecting the current microphone input level

#### Scenario: Indicator hidden when not monitoring

- **WHEN** auto-record is OFF
- **THEN** no level indicator is shown
