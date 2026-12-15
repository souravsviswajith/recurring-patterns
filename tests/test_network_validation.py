"""Regression checks using synthetic fixtures, not scientific observations."""
import csv
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from recurring_patterns import EDGE_COLUMNS, NODE_COLUMNS, InputError, validate_network

ROOT = Path(__file__).resolve().parents[1]


class NetworkValidationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.nodes = Path(self.temp.name) / "nodes.csv"
        self.edges = Path(self.temp.name) / "edges.csv"
        self.node_rows = [
            [1, "'2020-01-01'", "'2020-01-03'", 0, 2],
            [2, "2020-01-03", "2020-01-04", 2, 3],
            [3, "2020-01-04", "2020-01-04", 3, 3],
        ]
        self.edge_rows = [[1, 2], [2, 3]]
        self.write_tables()

    def write_tables(self):
        for path, header, rows in ((self.nodes, NODE_COLUMNS, self.node_rows),
                                   (self.edges, EDGE_COLUMNS, self.edge_rows)):
            with path.open("w", newline="", encoding="utf-8") as file:
                writer = csv.writer(file)
                writer.writerow(header)
                writer.writerows(rows)

    def report(self):
        self.write_tables()
        return validate_network(self.nodes, self.edges)

    def codes(self, report):
        return {issue["code"] for issue in report["issues"]}

    def test_valid_network_and_deterministic_results(self):
        report = self.report()
        self.assertEqual(report, validate_network(self.nodes, self.edges))
        self.assertEqual(report["status"], "valid")
        self.assertEqual(report["metrics"]["longest_path_edges"], 2)
        self.assertEqual(report["metrics"]["density"], 2 / 6)
        self.assertEqual(report["metrics"]["duration_days"]["mean"], 1)
        self.assertIsNone(report["hashes"]["nodes"]["matches_expected"])

    def test_orphaned_endpoint_is_detected_before_graph_construction(self):
        self.edge_rows.append([3, 4])
        report = self.report()
        self.assertEqual(report["status"], "invalid")
        self.assertEqual(next(i["detail"] for i in report["issues"] if i["code"] == "orphaned_edge_endpoints"), [4])
        self.assertIsNone(report["metrics"])
        self.assertEqual(report["reconciliation"]["implied_vertex_count"], 4)
        self.assertEqual(report["reconciliation"]["edge_endpoints_absent_from_node_ids"], 1)
        self.assertTrue(report["reconciliation"]["counts_complete"])

    def test_invalid_metadata_is_not_misreported_as_absent_identifier(self):
        self.node_rows[1][1] = "invalid date"
        report = self.report()
        self.assertIn("invalid_node", self.codes(report))
        self.assertNotIn("orphaned_edge_endpoints", self.codes(report))
        self.assertEqual(report["reconciliation"]["distinct_parseable_node_ids"], 3)
        self.assertEqual(report["reconciliation"]["nodes_with_valid_metadata"], 2)
        self.assertIsNone(report["metrics"])

    def test_inconsistent_project_origins_block_metrics(self):
        self.node_rows[1][3:] = [7, 8]
        report = self.report()
        self.assertIn("inconsistent_project_origins", self.codes(report))
        self.assertNotIn("inconsistent_duration", self.codes(report))
        self.assertIsNone(report["metrics"])

    def test_unparseable_identifiers_mark_counts_incomplete(self):
        self.node_rows[1][0] = "unknown"
        report = self.report()
        self.assertFalse(report["reconciliation"]["counts_complete"])

    def test_offsets_before_representable_calendar(self):
        self.node_rows[0][3:] = [10**9, 10**9 + 2]
        self.assertIn("invalid_project_origin", self.codes(self.report()))

    def test_duplicate_relationships_ignore_other_columns(self):
        with self.edges.open("w", newline="", encoding="utf-8") as file:
            writer = csv.writer(file)
            writer.writerow(["From", "To", "comment"])
            writer.writerows([[1, 2, "a"], [1, 2, "b"]])
        report = validate_network(self.nodes, self.edges)
        self.assertIn("duplicate_edge", self.codes(report))
        self.assertEqual(report["reconciliation"]["edge_records"], 2)
        self.assertEqual(report["reconciliation"]["distinct_parseable_directed_edges"], 1)

    def test_duplicate_nodes_edges_and_self_loop(self):
        self.node_rows.append(self.node_rows[0])
        self.edge_rows.extend([[1, 2], [1, 1]])
        self.assertTrue({"duplicate_node_id", "duplicate_edge", "self_loop"} <= self.codes(self.report()))

    def test_cycle_blocks_metrics(self):
        self.edge_rows.append([3, 1])
        report = self.report()
        self.assertIn("cycle_detected", self.codes(report))
        self.assertIsNone(report["metrics"])

    def test_cycle_reported_alongside_unrelated_metadata_issue(self):
        # A hash mismatch invalidates the report without making graph topology ambiguous.
        self.edge_rows.append([3, 1])
        self.write_tables()
        node_hash = hashlib.sha256(self.nodes.read_bytes()).hexdigest()
        report = validate_network(self.nodes, self.edges, "0" * 64, None)
        self.assertIn("checksum_mismatch", self.codes(report))
        self.assertIn("cycle_detected", self.codes(report))
        self.assertIsNone(report["metrics"])

    def test_invalid_dates_integers_and_empty_nodes(self):
        self.node_rows[0][1] = "2020-02-30"
        self.node_rows[1][3] = "1.5"
        report = self.report()
        self.assertEqual(sum(i["code"] == "invalid_node" for i in report["issues"]), 2)
        self.node_rows = []
        self.assertIn("empty_nodes", self.codes(self.report()))

    def test_duration_and_reverse_dates(self):
        self.node_rows[0][4] = 3
        self.node_rows[1][2] = "2020-01-01"
        self.assertTrue({"inconsistent_duration", "invalid_temporal_sequence"} <= self.codes(self.report()))

    def test_hash_verification_and_mismatch(self):
        digest = hashlib.sha256(self.nodes.read_bytes()).hexdigest()
        report = validate_network(self.nodes, self.edges, digest.upper(), "0" * 64)
        self.assertTrue(report["hashes"]["nodes"]["matches_expected"])
        self.assertFalse(report["hashes"]["edges"]["matches_expected"])
        self.assertIn("checksum_mismatch", self.codes(report))
        self.assertIsNone(report["metrics"])
        with self.assertRaises(InputError):
            validate_network(self.nodes, self.edges, "wrong")

    def test_invalid_csv_and_missing_column_rejected(self):
        self.edges.write_text("From,From\n1,2\n", encoding="utf-8")
        with self.assertRaisesRegex(InputError, "duplicate column"):
            validate_network(self.nodes, self.edges)
        self.edges.write_text("From,Other\n1,2\n", encoding="utf-8")
        with self.assertRaisesRegex(InputError, "missing required"):
            validate_network(self.nodes, self.edges)
        self.edges.write_text("From,To\n1\n", encoding="utf-8")
        with self.assertRaisesRegex(InputError, "expected 2"):
            validate_network(self.nodes, self.edges)

    def test_cli_success_invalid_and_input_error(self):
        command = [sys.executable, str(ROOT / "recurring_patterns.py"), str(self.nodes), str(self.edges)]
        result = subprocess.run(command, text=True, capture_output=True, check=False)
        self.assertEqual(result.returncode, 0)
        self.assertEqual(json.loads(result.stdout)["status"], "valid")
        with_source = subprocess.run(command + ["--source-url", "https://example.org/data", "--source-revision", "v1"], text=True, capture_output=True, check=False)
        with_source_report = json.loads(with_source.stdout)
        self.assertEqual(with_source_report["source"]["url"], "https://example.org/data")
        self.assertEqual(with_source_report["source"]["revision"], "v1")
        self.assertEqual(with_source_report["source"]["verification"], "operator-supplied, not independently verified")
        self.edge_rows.append([3, 4])
        self.write_tables()
        result = subprocess.run(command, text=True, capture_output=True, check=False)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(json.loads(result.stdout)["status"], "invalid")
        self.edges.unlink()
        result = subprocess.run(command, text=True, capture_output=True, check=False)
        self.assertEqual(result.returncode, 2)
        self.assertEqual(json.loads(result.stderr)["status"], "input_error")


if __name__ == "__main__":
    unittest.main()
