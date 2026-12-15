"""Check archival preservation without executing historical notebook content."""
import hashlib
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "research/archive/RECURRING_PATTERNS.original.ipynb.txt"
REVIEW = ROOT / "RECURRING_PATTERNS.ipynb"
ORIGINAL_BLOB = "efc78c024158f19ca76c2296954a4d33860e4ffd"


class NotebookQuarantineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.archive_bytes = ARCHIVE.read_bytes()
        cls.original = json.loads(cls.archive_bytes)
        cls.review = json.loads(REVIEW.read_text(encoding="utf-8"))

    def test_original_matches_recorded_git_blob(self):
        header = f"blob {len(self.archive_bytes)}\0".encode("ascii")
        self.assertEqual(hashlib.sha1(header + self.archive_bytes).hexdigest(), ORIGINAL_BLOB)

    def test_review_contains_no_executable_cells_or_saved_outputs(self):
        self.assertEqual(self.review["nbformat"], 4)
        for cell in self.review["cells"]:
            self.assertIn(cell["cell_type"], {"markdown", "raw"})
            self.assertNotIn("outputs", cell)
            self.assertNotIn("execution_count", cell)

    def test_historical_cell_sources_and_order_preserved(self):
        originals = self.original["cells"]
        reviewed = self.review["cells"][1:]
        self.assertEqual(len(originals), len(reviewed))
        for original, copy in zip(originals, reviewed):
            expected_type = "raw" if original["cell_type"] == "code" else original["cell_type"]
            self.assertEqual(copy["cell_type"], expected_type)
            self.assertEqual(copy["source"], original["source"])

    def test_review_starts_with_warning(self):
        first = self.review["cells"][0]
        self.assertEqual(first["cell_type"], "markdown")
        warning = "".join(first["source"]).lower()
        self.assertIn("not executable", warning)
        self.assertIn("not been validated", warning)
        self.assertIn("confidence score", warning)


if __name__ == "__main__":
    unittest.main()
