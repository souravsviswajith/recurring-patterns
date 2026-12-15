"""Validate a local project-activity network without executing notebook code.

Structural validation only; this tool does not establish scientific conclusions.
"""
from __future__ import annotations

import argparse
import csv
from dataclasses import dataclass
from datetime import date, datetime, timezone
import hashlib
import heapq
import io
import json
import os
import platform
from pathlib import Path
import re
import sys
from typing import Any

NODE_COLUMNS = ("Task ID", "Start date ('YYYY-MM-DD')", "End date  ('YYYY-MM-DD')",
                "Start date since project start", "End date since project start")
EDGE_COLUMNS = ("From", "To")


class InputError(ValueError):
    """An input file cannot be parsed safely."""


@dataclass(frozen=True)
class Node:
    task_id: int
    start: date
    end: date
    start_offset: int
    end_offset: int


def _file_signature(path: Path) -> tuple[int, int, int, int]:
    stat = path.stat()
    return stat.st_dev, stat.st_ino, stat.st_size, stat.st_mtime_ns


def _read_dataset_snapshot(nodes_path: Path, edges_path: Path):
    """Read both input files through stable descriptors and reject observed changes.

    For strict snapshot semantics, inputs should be stored in an immutable,
    versioned directory. Local filesystem metadata checks detect ordinary
    concurrent replacements and in-place writes but are not a transactional
    filesystem snapshot guarantee.
    """
    paths = (nodes_path, edges_path)
    try:
        before = tuple(_file_signature(path) for path in paths)
        with paths[0].open("rb") as nodes_file, paths[1].open("rb") as edges_file:
            opened = tuple(
                (os.fstat(file.fileno()).st_dev, os.fstat(file.fileno()).st_ino)
                for file in (nodes_file, edges_file)
            )
            if opened != tuple((sig[0], sig[1]) for sig in before):
                raise InputError("input paths changed while opening; retry with an immutable dataset snapshot")
            node_bytes = nodes_file.read()
            edge_bytes = edges_file.read()
        after = tuple(_file_signature(path) for path in paths)
    except OSError as exc:
        raise InputError(str(exc)) from exc
    if before != after:
        raise InputError("input files changed while acquiring dataset snapshot; retry validation")
    return node_bytes, edge_bytes


def _parse_table(path: Path, data: bytes, required: tuple[str, ...]):
    try:
        reader = csv.reader(io.StringIO(data.decode("utf-8-sig"), newline=""), strict=True)
        raw_header = next(reader, None)
        if not raw_header:
            raise InputError(f"{path}: missing header")
        header = [column.strip() for column in raw_header]
        if len(header) != len(set(header)):
            raise InputError(f"{path}: duplicate column names after trimming")
        missing = sorted(set(required) - set(header))
        if missing:
            raise InputError(f"{path}: missing required columns: {', '.join(missing)}")
        rows = []
        for row in reader:
            if len(row) != len(header):
                raise InputError(f"{path}: row ending on line {reader.line_num} has {len(row)} fields; expected {len(header)}")
            rows.append(dict(zip(header, row)))
        return rows
    except InputError:
        raise
    except (UnicodeError, csv.Error) as exc:
        raise InputError(f"{path}: {exc}") from exc


def parse_integer(value: str, name: str, *, minimum: int = 0) -> int:
    value = value.strip()
    if not re.fullmatch(r"[0-9]+", value):
        raise ValueError(f"{name} must be an integer >= {minimum}")
    result = int(value)
    if result < minimum:
        raise ValueError(f"{name} must be an integer >= {minimum}")
    return result


def parse_date(value: str, name: str) -> date:
    value = value.strip()
    if len(value) >= 2 and value[0] == "'" and value[-1] == "'":
        value = value[1:-1]
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
        raise ValueError(f"{name} must be a date in YYYY-MM-DD format")
    try:
        return date.fromisoformat(value)
    except ValueError as exc:
        raise ValueError(f"{name} is not a valid calendar date") from exc


def parse_node(row: dict[str, str]) -> Node:
    return Node(
        parse_integer(row[NODE_COLUMNS[0]], "Task ID", minimum=1),
        parse_date(row[NODE_COLUMNS[1]], "start date"),
        parse_date(row[NODE_COLUMNS[2]], "end date"),
        parse_integer(row[NODE_COLUMNS[3]], "start offset"),
        parse_integer(row[NODE_COLUMNS[4]], "end offset"),
    )


def graph_metrics(nodes: dict[int, Node], edges: list[tuple[int, int]]) -> dict[str, Any]:
    """Calculate directed-graph metrics; longest path is an unweighted edge count."""
    successors = {node: [] for node in nodes}
    indegree = {node: 0 for node in nodes}
    for origin, destination in edges:
        successors[origin].append(destination)
        indegree[destination] += 1
    original_indegree = indegree.copy()
    queue = [node for node, degree in indegree.items() if degree == 0]
    heapq.heapify(queue)
    distances = {node: 0 for node in nodes}
    visited = 0
    while queue:
        node = heapq.heappop(queue)
        visited += 1
        for successor in successors[node]:
            distances[successor] = max(distances[successor], distances[node] + 1)
            indegree[successor] -= 1
            if indegree[successor] == 0:
                heapq.heappush(queue, successor)
    if visited != len(nodes):
        return {"is_directed_acyclic_graph": False}
    n = len(nodes)
    durations = [(node.end - node.start).days for node in nodes.values()]
    return {
        "is_directed_acyclic_graph": True,
        "node_count": n,
        "edge_count": len(edges),
        "density": len(edges) / (n * (n - 1)) if n > 1 else 0.0,
        "longest_path_edges": max(distances.values(), default=0),
        "max_in_degree": max(original_indegree.values(), default=0),
        "max_out_degree": max((len(v) for v in successors.values()), default=0),
        "duration_days": {"min": min(durations), "max": max(durations),
                          "mean": sum(durations) / len(durations)},
    }


def validate_network(nodes_path: Path, edges_path: Path,
                     expected_nodes_sha256: str | None = None,
                     expected_edges_sha256: str | None = None) -> dict[str, Any]:
    """Validate local CSV files; only emit graph metrics when all checks pass."""
    node_bytes, edge_bytes = _read_dataset_snapshot(nodes_path, edges_path)
    node_hash = hashlib.sha256(node_bytes).hexdigest()
    edge_hash = hashlib.sha256(edge_bytes).hexdigest()
    node_rows = _parse_table(nodes_path, node_bytes, NODE_COLUMNS)
    edge_rows = _parse_table(edges_path, edge_bytes, EDGE_COLUMNS)
    issues: list[dict[str, Any]] = []

    def issue(code: str, detail: Any) -> None:
        issues.append({"code": code, "detail": detail})

    hashes = {}
    for name, actual, expected in (("nodes", node_hash, expected_nodes_sha256),
                                   ("edges", edge_hash, expected_edges_sha256)):
        if expected is not None and not re.fullmatch(r"[0-9a-fA-F]{64}", expected):
            raise InputError(f"expected {name} SHA-256 must contain 64 hexadecimal characters")
        matched = actual == expected.lower() if expected is not None else None
        hashes[name] = {"sha256": actual, "matches_expected": matched}
        if matched is False:
            issue("checksum_mismatch", name)

    nodes: dict[int, Node] = {}
    node_ids: set[int] = set()
    invalid_node_ids = 0
    origins: dict[int, list[int]] = {}
    if not node_rows:
        issue("empty_nodes", "node table contains no rows")
    for line, row in enumerate(node_rows, 2):
        try:
            task_id = parse_integer(row[NODE_COLUMNS[0]], "Task ID", minimum=1)
        except ValueError as exc:
            invalid_node_ids += 1
            issue("invalid_node", {"row": line, "message": str(exc)})
            continue
        if task_id in node_ids:
            issue("duplicate_node_id", {"row": line, "id": task_id})
            continue
        node_ids.add(task_id)
        try:
            node = parse_node(row)
        except ValueError as exc:
            issue("invalid_node", {"row": line, "id": task_id, "message": str(exc)})
            continue
        nodes[node.task_id] = node
        origin = node.start.toordinal() - node.start_offset
        if origin < date.min.toordinal():
            issue("invalid_project_origin", {"row": line, "id": task_id})
        else:
            origins.setdefault(origin, []).append(task_id)
        if node.end < node.start or node.end_offset < node.start_offset:
            issue("invalid_temporal_sequence", {"row": line, "id": node.task_id})
        elif (node.end - node.start).days != node.end_offset - node.start_offset:
            issue("inconsistent_duration", {"row": line, "id": node.task_id})
    if len(origins) > 1:
        issue("inconsistent_project_origins", {"distinct_origins": len(origins),
                                               "task_ids_by_origin_ordinal": [ids for _, ids in sorted(origins.items())]})

    edges: list[tuple[int, int]] = []
    seen: set[tuple[int, int]] = set()
    invalid_edges = 0
    for line, row in enumerate(edge_rows, 2):
        try:
            edge = (parse_integer(row["From"], "From", minimum=1),
                    parse_integer(row["To"], "To", minimum=1))
        except ValueError as exc:
            invalid_edges += 1
            issue("invalid_edge", {"row": line, "message": str(exc)})
            continue
        if edge in seen:
            issue("duplicate_edge", {"row": line, "edge": list(edge)})
            continue
        seen.add(edge)
        edges.append(edge)
        if edge[0] == edge[1]:
            issue("self_loop", {"row": line, "id": edge[0]})
    endpoint_ids = {endpoint for edge in edges for endpoint in edge}
    missing = sorted(endpoint_ids - node_ids)
    if missing:
        issue("orphaned_edge_endpoints", missing)

    reconciliation = {
        "node_records": len(node_rows),
        "distinct_parseable_node_ids": len(node_ids),
        "nodes_with_valid_metadata": len(nodes),
        "edge_records": len(edge_rows),
        "distinct_parseable_directed_edges": len(seen),
        "distinct_parseable_edge_endpoints": len(endpoint_ids),
        "edge_endpoints_absent_from_node_ids": len(missing),
        "implied_vertex_count": len(node_ids | endpoint_ids),
        "counts_complete": invalid_node_ids == 0 and invalid_edges == 0,
        "interpretation": "Counts use parseable identifiers; implied vertices are a set union, not a validated graph or a publication comparison.",
    }

    metrics = None
    topology_can_be_checked = (
        bool(nodes) and len(nodes) == len(node_ids)
        and not missing and len(edges) == len(seen)
        and not any(i["code"] in {"invalid_edge", "duplicate_edge", "self_loop", "duplicate_node_id"}
                    for i in issues)
    )
    if topology_can_be_checked:
        topology = graph_metrics(nodes, edges)
        if not topology["is_directed_acyclic_graph"]:
            issue("cycle_detected", "dependency graph is not acyclic")
        elif not issues:
            metrics = topology

    return {
        "status": "invalid" if issues else "valid",
        "hashes": hashes,
        "input_row_counts": {"nodes": len(node_rows), "edges": len(edge_rows)},
        "reconciliation": reconciliation,
        "issues": issues,
        "metrics": metrics,
        "limitations": [
            "Structural checks do not verify source authenticity, license, scientific validity, or real-world cascades.",
            "Durations are end date minus start date in calendar days; longest path is unweighted edge count.",
        ],
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("nodes", type=Path, help="local nodes CSV")
    parser.add_argument("edges", type=Path, help="local edges CSV")
    parser.add_argument("--nodes-sha256", help="independently obtained expected SHA-256")
    parser.add_argument("--edges-sha256", help="independently obtained expected SHA-256")
    parser.add_argument("--source-url", help="source identifier supplied by the operator (not fetched or verified)")
    parser.add_argument("--source-revision", help="source version supplied by the operator (not verified)")
    args = parser.parse_args(argv)
    try:
        report = validate_network(args.nodes, args.edges, args.nodes_sha256, args.edges_sha256)
        report["source"] = {"url": args.source_url, "revision": args.source_revision,
                            "verification": "operator-supplied, not independently verified"}
        report["execution"] = {"timestamp_utc": datetime.now(timezone.utc).isoformat(),
                               "python_version": platform.python_version(),
                               "platform": platform.platform(),
                               "dependencies": "Python standard library only"}
    except InputError as exc:
        print(json.dumps({"status": "input_error", "message": str(exc)}), file=sys.stderr)
        return 2
    json.dump(report, sys.stdout, indent=2, allow_nan=False)
    print()
    return 0 if report["status"] == "valid" else 1


if __name__ == "__main__":
    raise SystemExit(main())
