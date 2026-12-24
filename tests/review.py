"""Keep the published observations and fixed camera fixtures in sync."""

import csv
import json
import runpy
import sys
from pathlib import Path
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Review(unittest.TestCase):
    def check_report(self, table, count, total, position, sources):
        path = ROOT / "tools" / f"{table}-views.json"
        shots = json.loads(path.read_text(encoding="utf-8"))
        with (ROOT / "docs" / f"Puerto-Ordaz-{count}.csv").open(
            encoding="utf-8-sig", newline=""
        ) as report:
            rows = list(csv.DictReader(report))
        self.assertEqual(len(shots), count)
        self.assertEqual(len(rows), count)
        self.assertEqual(len({row["id"] for row in rows}), count)
        self.assertCountEqual([shot[0] for shot in shots], [row["id"] for row in rows])
        for shot in shots:
            self.assertIn(len(shot), (8, 10))
            self.assertEqual(shot[1:3], [800, 480])
        for row in rows:
            with self.subTest(table=table, view=row["id"]):
                criteria = ("forma", position, "color_material", "rasgos_distintivos", "entorno")
                self.assertTrue(0 <= int(row["anterior_pct"]) <= 100)
                points = [int(row[key]) for key in criteria]
                self.assertTrue(all(0 <= value <= 20 for value in points))
                self.assertEqual(sum(points), int(row[total]))
                self.assertTrue(row["observaciones"].strip())
                for link in row[sources].split(" | "):
                    url = urlsplit(link)
                    self.assertIn(url.scheme, ("https", "http"))
                    self.assertTrue(url.hostname)
        return rows

    def test_comparison_cameras(self):
        tools = ROOT / "tools"
        sys.path.insert(0, str(tools))
        try:
            camera_set = runpy.run_path(str(tools / "loyola-review.py"))["camera_set"]
        finally:
            sys.path.pop(0)
        all_views = camera_set("all")
        keyed = {v[0]: v for v in all_views}
        self.assertEqual(len(all_views), 155)
        self.assertEqual(len(keyed), len(all_views))
        self.assertTrue({"entrada", "capilla", "patio", "campus"} <= keyed.keys())
        self.assertNotIn("208", keyed)
        self.assertNotIn("61", keyed)
        windmill = next(v for v in camera_set("extra") if v[0] == "111")
        self.assertEqual(keyed["111"], windmill)
        self.assertEqual(len(camera_set("arrivals")), 100)
        self.assertEqual(len(camera_set(None)), 4)
        education = camera_set("education")
        self.assertEqual(len(education), 20)
        self.assertEqual(len({v[0] for v in education}), 20)
        for shot in education:
            self.assertNotIn(shot[0], keyed)
            self.assertIn(len(shot), (8, 10))
            self.assertEqual(shot[1:3], [800, 480])
        facades = camera_set("facade")
        self.assertEqual(len(facades), 32)
        self.assertEqual(len({v[0] for v in facades}), len(facades))
        for key, w, h, *pose in facades:
            self.assertNotIn(key, keyed)
            self.assertEqual((w, h, len(pose)), (800, 480, 7))
        residential = camera_set("residential")
        self.assertEqual(len(residential), 6)
        self.assertEqual(len({shot[0] for shot in residential}), len(residential))
        for shot in residential:
            self.assertNotIn(shot[0], keyed)
            self.assertEqual(len(shot), 10)
            self.assertEqual(shot[1:3], [800, 480])

    def test_landmarks(self):
        rows = self.check_report("city", 100, "similitud_pct", "proporciones", "fuentes")
        guide = (ROOT / "docs/landmarks.md").read_text(encoding="utf-8")
        average = sum(int(row["similitud_pct"]) for row in rows) / len(rows)
        self.assertIn(f"**{average:.2f}**", guide)
        for row in rows:
            self.assertEqual(urlsplit(row["juego"]).fragment, "pzo-" + row["id"])
            self.assertIn(f']({row["juego"]}) | {row["similitud_pct"]}% |', guide)

    def test_districts(self):
        rows = self.check_report("district", 40, "actual_pct", "ubicacion", "fuente")
        guide = (ROOT / "docs/landmarks.md").read_text(encoding="utf-8")
        average = sum(int(row["actual_pct"]) for row in rows) / len(rows)
        self.assertIn(f"**{average:.2f}**", guide)
        self.assertEqual(len({row["sector"] for row in rows}), 7)
        self.assertEqual(sum(row["tipo"] == "Aérea" for row in rows), 20)


if __name__ == "__main__":
    unittest.main()
