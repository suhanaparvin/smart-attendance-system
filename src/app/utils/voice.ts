// Voice feedback utility using Web Speech API
export function speak(text: string): void {
  if (typeof window === "undefined") {
    return;
  }

  if (!("speechSynthesis" in window)) {
    console.warn("Speech synthesis not supported in this browser");
    return;
  }

  try {
    const synth = window.speechSynthesis;
    if (synth.speaking) {
      synth.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onerror = (event) => {
      console.warn("SpeechSynthesisUtterance error", event.error);
    };

    synth.speak(utterance);
  } catch (error) {
    console.warn("Speak fallback, unable to synthesize speech", error);
  }
}

// Pre-defined voice messages
export const VoiceMessages = {
  userRegistered: (name: string) => `User ${name} registered successfully`,
  attendanceMarked: (name: string, status: string) =>
    `Attendance marked for ${name} as ${status}`,
  faceDetected: "Face detected, please hold still",
  registrationComplete: "Registration complete with 100 frames captured",
  gpsValidated: "GPS location validated, you are within campus",
  gpsError: "GPS validation failed, you are outside campus area",
  userDeleted: (name: string) => `User ${name} deleted successfully`,
  error: "An error occurred, please try again",
};
