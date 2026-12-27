"""Offline tests for the optional Python import and translation workflow."""
import json
from pathlib import Path
from struct import pack, pack_into
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import catalog
import media
import review
import sources
import translate


class PipelineTests(unittest.TestCase):
    def test_reject_unverified_input_and_misleading_urls(self):
        with TemporaryDirectory() as tmp, patch.object(sources, "CACHE", Path(tmp)):
            path = Path(tmp) / "api/data/prompts.json"
            path.parent.mkdir(parents=True)
            path.write_bytes(b"[]")
            with self.assertRaisesRegex(ValueError, "checksum"):
                sources.fetch("api")
        for url in ("javascript:bad", "http://x.com/", "https://x.com@other.invalid", "https://x.com.invalid/"):
            with self.assertRaises(ValueError):
                catalog.checked(url, "x.com")

    def test_read_metadata_without_downloading_the_video(self):
        for version in (0, 1):
            data = bytearray(230)
            data[0:5] = b"mvhd" + bytes([version])
            pack_into(">IQ" if version else ">II", data, 24 if version else 16, 1000, 10500)
            data[80:85] = b"tkhd" + bytes([version])
            pack_into(">II", data, 172 if version else 160, 720 << 16, 1280 << 16)
            parts = {(0, 8): pack(">I4s", 2_000_000, b"mdat"),
                     (2_000_000, 8): pack(">I4s", 8 + len(data), b"moov"),
                     (2_000_008, len(data)): bytes(data)}
            with patch.object(media, "get", side_effect=lambda url, span: parts[span]):
                parsed = media.probe("fixture")
                self.assertEqual([parsed[k] for k in ("seconds", "width", "height")], [10.5, 720, 1280])
        with patch.object(media, "get", return_value=pack(">I4s", 7, b"mdat")):
            with self.assertRaises(ValueError):
                media.probe("malformed")

    def test_chunks_and_review_keep_timing_and_encoding(self):
        for s in ("camera, 0–1.5s. \n\n" * 215, "人物始终保持一致。0到1秒，画面清晰。\n" * 135):
            self.assertEqual("".join(translate.chunks(s)), s)
        self.assertEqual(review.numbers("０.５０–10秒"), review.numbers("0.5~10.0초"))
        self.assertEqual(review.numbers("②0〜3秒"), review.numbers("② 0–3초"))
        self.assertIn("numbers", review.flag("0–3 s, 24 fps", "0~3초", "ko"))
        self.assertIn("merged_paragraphs", review.flag("Breath\n\nHair", "호흡", "ko"))
        self.assertEqual(translate.film_terms("镜头1 仰拍", "카메라 1: 카메라 35mm", "ko"),
                         "숏 1: 카메라 35mm")
        self.assertEqual(translate.film_terms("SHOT 1 in a vlog", "블로그 촬영 1: 카메라 35 mm", "ko"),
                         "브이로그 숏 1: 카메라 35 mm")
        self.assertIn("source_script", review.flag("a city", "서울의 夜景", "ko"))
        self.assertEqual(translate.film_terms("暧昧", "애매한 분위기", "ko"), "묘한 설렘이 감도는 분위기")
        self.assertEqual(translate.film_terms("五官 鼻梁", "안면 구성 요소, 코골이가 곧고", "ko"),
                         "이목구비, 콧대가 곧고")

    def test_manual_edits_are_private_and_preserve_the_original(self):
        def sample():
            return iter([("a", {"original": "雨", "en": "Rain"})])
        with TemporaryDirectory() as tmp, patch.object(translate, "LOCAL", Path(tmp)), \
                patch.object(translate, "sources", sample):
            path = Path(tmp) / "edits.json"
            sources.save(path, {"a": {"original": "wrong"}})
            with self.assertRaises(ValueError):
                translate.plan()
            sources.save(path, {"a": {"ko": "비"}})
            records, jobs = translate.plan()
            self.assertEqual(jobs, {})
            translate.assemble(records)
            data = json.loads((Path(tmp) / "prompts.json").read_text("utf-8"))
            self.assertEqual(data["a"], {"original": "雨", "en": "Rain", "ko": "비"})
            sources.save(path, {"a": {"ko": "비", "en": "Rainfall"}})
            records, jobs = translate.plan()
            self.assertEqual(records["a"]["sourceEn"], "Rain")

    def test_matching_posts_share_full_translations_only(self):
        posts = {"a": {"original": "雨 10秒"}, "b": {"original": "雨\n10秒", "en": "Rain 10s"},
                 "c": {"original": "雨 11秒", "sourceEn": "Rain"}}
        with TemporaryDirectory() as tmp, patch.object(translate, "LOCAL", Path(tmp)), \
                patch.object(translate, "sources", return_value=posts.items()):
            sources.save(Path(tmp) / "edits.json", {"a": {"ko": "비 10초"}})
            records, jobs = translate.plan()
            self.assertEqual(records["a"]["en"], "Rain 10s")
            self.assertEqual(records["b"]["ko"], "비 10초")
            self.assertEqual(records["b"]["original"], "雨\n10秒")
            self.assertEqual(set(jobs.values()), {("雨 11秒", "en", "c"), ("雨 11秒", "ko", "c")})

    def test_asset_references_keep_their_exact_names_and_numbers(self):
        source = "主体 @图片1 场景 @场景1 分镜 @图3"
        for lang, text in (("ko", "@참조 이미지1 @장면 1 @그림 3"), ("en", "@Image 1 @Scene1 @Reference Figure 3")):
            value = translate.film_terms(source, text + " @image12", lang)
            self.assertEqual(value, "@图片1 @场景1 @图3 @image12")
            self.assertNotIn("source_script", review.flag(source, value, lang))
            self.assertIn("references", review.flag(source, text, lang))

    @unittest.skipUnless((sources.LOCAL / "originals.json").exists(), "run npm run analyze to verify the snapshot")
    def test_rebuild_matches_all_pinned_inputs(self):
        self.assertEqual(catalog.build(), catalog.read("catalog.json"))
        records = dict(translate.sources())
        self.assertEqual(len(records), 339)
        self.assertEqual(records, json.loads((sources.LOCAL / "originals.json").read_text("utf-8")))
        self.assertNotEqual(records["api-cafe-date"]["en"], records["api-cafe-date-short"]["en"])
        self.assertIn("MV205", records)
        self.assertIn(records["MV137"]["original"], records["MV205"]["raw"])
