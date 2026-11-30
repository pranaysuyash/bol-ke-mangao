def transcribe_with_fallback(primary, local):
    """Retry an empty provider result locally; local guesses need user review."""
    text = primary().strip()
    if text:
        return {'text': text, 'provider': 'openai', 'requires_confirmation': False}
    text = local().strip()
    if text:
        return {'text': text, 'provider': 'local', 'requires_confirmation': True, 'fallback_reason': 'primary_empty'}
    return None
