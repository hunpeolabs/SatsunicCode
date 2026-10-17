import importlib.util
import io
from pathlib import Path
import stat
import tempfile
import unittest
import warnings
import zipfile

spec = importlib.util.spec_from_file_location("extractor", Path(__file__).parents[2] / "scripts/release/successor-extract.py")
extractor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(extractor)


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.zip = self.root / "artifact.zip"
        self.dest = self.root / "extracted"

    def archive(self, entries):
        with warnings.catch_warnings(), zipfile.ZipFile(self.zip, "w", compression=zipfile.ZIP_DEFLATED) as z:
            warnings.simplefilter("ignore")
            for name, value in entries:
                z.writestr(name, value)

    def rejected(self, entries):
        self.archive(entries)
        with self.assertRaises(Exception):
            extractor.extract(self.zip, self.dest)
        self.assertFalse(self.dest.exists())

    def test_regular_files_and_implicit_directories(self):
        self.archive([("reports/", b""), ("reports/evidence/a.json", b"{}"), (".e2e-ci-build.json", b"{}")])
        self.assertEqual(extractor.extract(self.zip, self.dest), {"files": 2, "bytes": 4})
        self.assertEqual((self.dest / "reports/evidence/a.json").read_bytes(), b"{}")
        self.assertEqual(stat.S_IMODE((self.dest / "reports/evidence/a.json").stat().st_mode), 0o600)

    def test_traversal_absolute_windows_controls(self):
        for name in ("../escape", "/escape", "a/../../escape", "C:/escape", "a\\escape", "a/./b", "a//b", "a\nb", "a./b", "a /b"):
            with self.subTest(name=name):
                self.rejected([(name, b"bad")])

    def test_duplicates_case_unicode_collisions(self):
        for entries in ([('a', b'1'), ('a', b'2')], [('A', b'1'), ('a', b'2')], [('e\u0301', b'1')]):
            with self.subTest(entries=entries): self.rejected(entries)

    def test_file_parent_collision(self):
        self.rejected([('a', b'1'), ('a/b', b'2')])

    def test_symlink_and_special_entry(self):
        for mode in (stat.S_IFLNK, stat.S_IFIFO, stat.S_IFCHR):
            info = zipfile.ZipInfo('link'); info.create_system = 3; info.external_attr = (mode | 0o777) << 16
            with self.subTest(mode=mode): self.rejected([(info, b'/tmp/outside')])

    def test_existing_destination_never_overwritten(self):
        self.archive([('sentinel', b'new')]); self.dest.mkdir(); (self.dest / 'sentinel').write_bytes(b'old')
        with self.assertRaises(FileExistsError): extractor.extract(self.zip, self.dest)
        self.assertEqual((self.dest / 'sentinel').read_bytes(), b'old')

    def test_crc_error_removes_owned_partial_output(self):
        with zipfile.ZipFile(self.zip, 'w', compression=zipfile.ZIP_STORED) as z: z.writestr('test', b'SENTINEL')
        self.zip.write_bytes(self.zip.read_bytes().replace(b'SENTINEL', b'TAMPERED'))
        with self.assertRaises(zipfile.BadZipFile): extractor.extract(self.zip, self.dest)
        self.assertFalse(self.dest.exists())

    def test_nul_name_is_rejected_before_zipfile_truncation(self):
        self.archive([('a_b', b'a')])
        self.zip.write_bytes(self.zip.read_bytes().replace(b'a_b', b'a\x00b'))
        with self.assertRaises(ValueError): extractor.extract(self.zip, self.dest)
        self.assertFalse(self.dest.exists())

    def test_limits(self):
        old_file, old_total, old_entries = extractor.MAX_FILE, extractor.MAX_TOTAL, extractor.MAX_ENTRIES
        try:
            extractor.MAX_FILE = 3; self.rejected([('a', b'1234')])
            extractor.MAX_FILE = 10; extractor.MAX_TOTAL = 3; self.rejected([('a', b'12'), ('b', b'12')])
            extractor.MAX_TOTAL = 10; extractor.MAX_ENTRIES = 1; self.rejected([('a', b'1'), ('b', b'2')])
        finally: extractor.MAX_FILE, extractor.MAX_TOTAL, extractor.MAX_ENTRIES = old_file, old_total, old_entries

    def test_checkpoint_expansion_and_member_caps_before_writing(self):
        for entries in ([('checkpoint.json', b'a' * (1536 * 1024 + 1))], [('a', b'a' * 800000), ('b', b'b' * 800000)], [(str(i), b'a') for i in range(4)]):
            with self.subTest(entries=len(entries)):
                self.archive(entries)
                with self.assertRaises(ValueError): extractor.extract(self.zip, self.dest, 'checkpoint')
                self.assertFalse(self.dest.exists())

    def test_checkpoint_profile_allows_only_three_small_files(self):
        self.archive([('checkpoint.json', b'{}'), ('intent.json', b'{}'), ('intent.signature.json', b'{}')])
        self.assertEqual(extractor.extract(self.zip, self.dest, 'checkpoint'), {'files': 3, 'bytes': 6})

    def test_unsupported_compression(self):
        with zipfile.ZipFile(self.zip, 'w', compression=zipfile.ZIP_BZIP2) as z: z.writestr('a', b'a')
        with self.assertRaises(ValueError): extractor.extract(self.zip, self.dest)
        self.assertFalse(self.dest.exists())


if __name__ == '__main__': unittest.main()
