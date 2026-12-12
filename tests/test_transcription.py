import re
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import Mock
from asr.transcription import reserve_cloud_call, transcribe_with_fallback


class TranscriptionFallbackTest(unittest.TestCase):
    def test_local_result_keeps_audio_local(self):
        cloud = Mock()
        reserve = Mock()
        result = transcribe_with_fallback(lambda: 'chai', cloud, reserve)
        self.assertEqual(result, {'text': 'chai', 'provider': 'local', 'requires_confirmation': True})
        cloud.assert_not_called()
        reserve.assert_not_called()

    def test_cloud_requires_budget_and_review(self):
        cloud = Mock(return_value='chai')
        self.assertIsNone(transcribe_with_fallback(lambda: '', cloud, lambda: False))
        cloud.assert_not_called()
        result = transcribe_with_fallback(lambda: '', cloud, lambda: True)
        self.assertEqual(result, {'text': 'chai', 'provider': 'openai',
                                 'requires_confirmation': True, 'fallback_reason': 'local_empty'})

    def test_each_limit_survives_reopening_and_concurrency(self):
        with tempfile.TemporaryDirectory() as directory:
            for name, calls, budget in [('calls', 2, 100), ('cost', 10, 25)]:
                path = Path(directory) / name
                with ThreadPoolExecutor(max_workers=4) as pool:
                    results = list(pool.map(lambda _: reserve_cloud_call(path, calls, budget, 10), range(8)))
                self.assertEqual(sum(results), 2)
                self.assertFalse(reserve_cloud_call(path, calls, budget, 10))
            self.assertFalse(reserve_cloud_call(Path(directory) / 'missing' / 'ledger', 2, 100, 10))


class PromptCatalogIndependenceTest(unittest.TestCase):
    def test_prompt_names_no_catalog_sku(self):
        source = Path(__file__).resolve().parent.parent.joinpath("asr/service.py").read_text()
        self.assertIn("TRANSCRIPTION_PROMPT", source)
        self.assertNotIn("chai or chini", source)
        self.assertIn("ordered items", source)
        # Stronger contract guard (finding 167 reconciliation): extract the
        # prompt literal itself and reject every known SKU name or input
        # synonym, so a reworded prompt cannot reintroduce stale vocabulary.
        match = re.search(r"TRANSCRIPTION_PROMPT\s*=\s*'([^']+)'", source)
        self.assertIsNotNone(match, "TRANSCRIPTION_PROMPT must stay a single-quoted literal")
        prompt = match.group(1).lower()
        for word in ("chai", "chini", "cheeni", "tea", "sugar", "shakkar",
                     "namak", "besan", "jeera", "tata", "lipton"):
            self.assertNotIn(word, prompt, f"prompt enumerates catalog vocabulary: {word}")
