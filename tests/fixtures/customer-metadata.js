// Noisy transcripts that each contain two candidate customer-metadata commands.
// A parser that guesses one of them would change a draft the speaker did not
// confirm. The app must leave the draft untouched and ask for a repeat.
export const noisyTranscripts = [
  "ग्राहक का नाम अनीता। धन्यवाद। नोट कल सुबह लेना है।",
  "Customer ka naam Anita. Note kal subah lena hai.",
  "ठीक है, नोट कल आना, ग्राहक का नाम रवि, धन्यवाद।",
  "hello customer ka naam Anita and note kal lena hai okay",
  "हाँ, ग्राहक का नाम अनीता, नोट कल आना, ठीक है।",
];
