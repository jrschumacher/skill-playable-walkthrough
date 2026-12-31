import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from scripts.export import export


class ExportTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.zip = Path(folder.name) / 'sample.zip'

    def test_examples_and_launch_instructions(self):
        export(Path('web'), self.zip)
        with ZipFile(self.zip) as archive:
            self.assertIsNone(archive.testzip())
            self.assertIn(b'--directory site', archive.read('START.txt'))
            for name in ('index.html', 'train.html', 'tour.html', 'palette.html', 'player/index.js', 'player/style.css'):
                self.assertEqual(archive.read('site/' + name), (Path('web') / name).read_bytes())
            self.assertNotIn('site/test.html', archive.namelist())
        with self.assertRaises(FileExistsError):
            export(Path('web'), self.zip)

    def test_refuse_links_and_private_files(self):
        root = self.zip.parent / 'demo'
        (root / 'player').mkdir(parents=True)
        for name in ('index.html', 'player/index.js', 'player/style.css'):
            (root / name).touch()
        for name in ('.env', 'private.key', 'link'):
            path = root / name
            if name == 'link':
                path.symlink_to(self.zip.parent)
            else:
                path.touch()
            with self.assertRaises(ValueError):
                export(root, self.zip)
            self.assertFalse(self.zip.exists())
            path.unlink()
