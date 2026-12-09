# Project persona: owner-run kirana shopkeeper

Status: working product hypothesis, not a researched or independently interviewed person. This project-local perspective supplements the verified global engineering personas and does not claim to be a canonical registry identity.

## Grounded in the submitted idea

The intended user runs a kirana shop in Patna and wants to capture restocking needs by speaking Hindi or Hinglish while managing the counter. The prototype also has an explicitly separate customer-order option. The shopkeeper reviews a local draft; saving must not send it to a supplier or customer.

## Working assumptions to test

- Speech can be interrupted by customers or background noise, and an incorrect pack size or quantity is more harmful than a request for clarification.
- The operator needs to see what was heard, which draft is active, whether it is saved and whether anything was sent.
- A clear recovery path matters when transcription, playback, connectivity or browser storage fails.
- Names, notes and orders may be sensitive. Device-local storage can be lost or accessed by another person using the device; use of a cloud transcription provider must be visible.

## Product review questions

Can the operator distinguish a restock from a customer request? Can they correct a misheard quantity without a partial change? Can they understand that an item is missing from the catalog? Can they recover after audio, storage or network errors? Does the response make sense without reading English? Is the actual speech pleasant and intelligible at a noisy counter?

## Evidence and falsifiers

The project has synthetic transcript and device-path tests and one user-reported human transcription. It has no documented representative shopkeeper interview, noisy-counter study or independent voice-quality rating. Test these assumptions with consenting shopkeepers before treating them as validated needs or claiming usability.
