import unittest
from asr.transcription import transcribe_with_fallback


class TranscriptionFallbackTest(unittest.TestCase):
    def test_empty_provider_result_uses_local_and_requires_review(self):
        result = transcribe_with_fallback(lambda: '', lambda: 'ग्राहक का नाम अनीता')
        self.assertEqual(result, {'text': 'ग्राहक का नाम अनीता', 'provider': 'local', 'requires_confirmation': True, 'fallback_reason': 'primary_empty'})

    def test_successful_provider_does_not_call_local(self):
        def fail():
            raise AssertionError('unnecessary fallback')
        self.assertEqual(transcribe_with_fallback(lambda: 'hello', fail),
                         {'text': 'hello', 'provider': 'openai', 'requires_confirmation': False})

    def test_empty_fallback_is_not_an_order(self):
        self.assertIsNone(transcribe_with_fallback(lambda: '', lambda: ''))


if __name__ == '__main__':
    unittest.main()
