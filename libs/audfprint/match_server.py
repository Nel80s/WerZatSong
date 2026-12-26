# coding=utf-8
"""
match_server.py - LOCAL ADDITION to audfprint (not upstream).

`audfprint.py match`, kept running. scripts/audfprint.js starts one of these for
each thread and hands it one database file at a time, so Python's
start-up and the imports (numpy above all) happen once per process
instead of once for each of the tens of thousands of database files of a
search.

Every file goes through the command line's own code: options are parsed with
audfprint.py's USAGE, the analyzer, matcher and reporter come from its setup_*
functions, the table is loaded with hash_table.HashTable() and the queries are
matched by audfprint.do_cmd('match', ...). So the lines written for a file are
the ones `audfprint.py match --dbase <file> <same options>` prints. The only
difference: each query fingerprint (.afpt) is read once per process instead of
once per database file, because the queries do not change during a search.
That holds for the first QUERY_CACHE_MAX_BYTES of them: a search of thousands
of fingerprints reads the others again for each database file, so that a
matcher stays within the memory werzatsong.js counts per thread
(matcherPeakBytes). Each one is read with numpy in one go (_read_hashes_fast),
which gives the same values as hashes_load() far sooner.

Usage:
    python match_server.py <audfprint.py match options, without --dbase>
    e.g. python match_server.py --min-count 5 --max-matches 75 \
             --search-depth 10000 --list temp/_afpts.txt

Protocol, one JSON object per line:
    stdin   {"dbase": "<.pklz path>", "out": "<file for a long output>"}
    stdout  {"dbase": "<same>", "ok": true, "output": "<its matches>"}
            {"dbase": "<same>", "ok": false, "error": "<one line>",
             "output": "<the matches found before the error>"}
"output" has the lines of the matches, one JSON object each. A long output, or
one that takes a while, goes into the file "out" names instead, a piece at a
time, and "output" is then null: see _Output.
When stdin ends, nothing more will be asked, or scripts/audfprint.js is gone: the
process ends at once, in the middle of a file too.

LOCAL MODIFICATION (load speed): a request may add
"trusted": [size, "mtime_ns"], what this file was when its checksum was last
verified; if it still is that, it is read without the CRC32. A reply to a file
that loaded says what was read: "size", "mtime_ns" (a string) and "verified"
(true when the checksum was checked this time and held). Every table is
inflated into the same memory, as this process holds one at a time. Both are
explained in hash_table.py (_read_pklz).

LOCAL MODIFICATION (read ahead): a request may also add
"next": "<the .pklz this matcher is asked for after this one>". A thread reads
that file into memory while this one is inflated and matched, so the next
load does not have to wait for the disk: reading and computing overlap
instead of taking turns. That matters most where a read is slow to be served
(a busy or slow drive, or a search reading at low I/O priority on Windows:
such requests are served one after the other). The bytes are the file's own,
so nothing about a table changes. Files over PREFETCH_MAX_BYTES are left to
the normal reader, which never holds a whole file: with one read ahead a
matcher holds the table, the file it is inflating and the next file, and
that has to stay within the memory werzatsong.js counts per thread
(matcherPeakBytes).

LOCAL MODIFICATION (disk priority): DISK_PRIORITY=normal in .env
makes this process read at normal I/O priority. It only matters on Windows,
when the search was started at low I/O priority (a process inherits its I/O
priority from the program that starts it). At low I/O priority requests are
served one after the other, so all matchers together get about what a single
reader gets from the drive. The CPU priority is left as it is. Without the
setting nothing changes.

Re-apply this if audfprint is ever updated from upstream.
"""
from __future__ import division, print_function

import contextlib
import gc
import io
import json
import os
import queue
import sys
import threading
import time
import traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import docopt
import numpy as np

# Importing audfprint also switches stdout/stderr to UTF-8 on Windows, as the
# command line does; requests arrive as UTF-8 too.
import audfprint
import audfprint_analyze
import hash_table
import wzs_i18n

if sys.platform == "win32":
    sys.stdin.reconfigure(encoding="utf-8")

_read_hashes = audfprint_analyze.hashes_load
_hashes_by_file = {}
# The memory the kept query fingerprints may take in one matcher, enough for
# hundreds of songs of a few minutes.
QUERY_CACHE_MAX_BYTES = 64 << 20
_cached_bytes = 0
_HASH_RECORD_BYTES = 8  # audfprint_analyze.HASH_FMT, '<2i': time and hash


def _read_hashes_fast(hashfilename):
    """The array np.asarray() makes of hashes_load()'s list, read in one go
    instead of one (time, hash) pair at a time: the same values, of the same
    type. A file that is not a fingerprint goes to hashes_load(), which
    raises its own error for it."""
    with open(hashfilename, 'rb') as f:
        data = f.read()
    magic = audfprint_analyze.HASH_MAGIC
    if data[:len(magic)] != magic:
        return np.asarray(_read_hashes(hashfilename))
    count = (len(data) - len(magic)) // _HASH_RECORD_BYTES
    if count == 0:
        return np.asarray([])
    pairs = np.frombuffer(data, dtype='<i4', count=2 * count, offset=len(magic))
    return pairs.reshape(count, 2).astype(np.int_)


def _hashes_load_once(hashfilename):
    """hashes_load() for a query fingerprint, read from disk only the first
    time while the kept ones take less than QUERY_CACHE_MAX_BYTES. Kept as the
    array numpy makes of hashes_load()'s list anyway, so the matcher sees the
    same values without converting the list on every file."""
    global _cached_bytes
    hashes = _hashes_by_file.get(hashfilename)
    if hashes is None:
        hashes = _read_hashes_fast(hashfilename)
        if _cached_bytes + hashes.nbytes <= QUERY_CACHE_MAX_BYTES:
            _hashes_by_file[hashfilename] = hashes
            _cached_bytes += hashes.nbytes
    return hashes


audfprint_analyze.hashes_load = _hashes_load_once


PREFETCH_MAX_BYTES = 96 << 20


class _ReadAhead(object):
    """ The next database file, read into memory by a thread. """

    def __init__(self):
        self._box = None
        self._thread = None

    @staticmethod
    def _read(box):
        try:
            with open(box['path'], 'rb', buffering=0) as f:
                status = os.fstat(f.fileno())
                if status.st_size > PREFETCH_MAX_BYTES:
                    return
                data = f.read()
            if len(data) == status.st_size:
                box['loaded'] = (data, (status.st_size, status.st_mtime_ns))
        except Exception:
            # The matcher reads the file itself and reports what is wrong.
            pass

    def start(self, path):
        """ Begin reading <path>; what an earlier call began is given up. """
        self._box = {'path': path, 'loaded': None}
        self._thread = threading.Thread(target=self._read, args=(self._box,))
        self._thread.daemon = True
        self._thread.start()

    def take(self, path):
        """ (bytes, (size, mtime_ns)) of <path> if it is the file being read
            ahead and it could be read; None otherwise. Waits for the read. """
        box, thread = self._box, self._thread
        self._box = self._thread = None
        if box is None or box['path'] != path:
            return None
        thread.join()
        return box['loaded']


class _Output(io.TextIOBase):
    """ What matching one database file prints. Kept in memory and sent with
        the reply, as opening a file for every database file takes longer than
        matching some of them. Once it is long, or the file has been matched for
        a while, it goes into <path> piece by piece, so little of it is lost if
        this process is stopped. """
    MAX_KEPT = 256 << 10
    MAX_SECONDS = 2.0

    def __init__(self, path):
        super(_Output, self).__init__()
        self._path = path
        self._file = None
        self._parts = []
        self._size = 0
        self._since = time.monotonic()

    def writable(self):
        return True

    def write(self, text):
        self._parts.append(text)
        self._size += len(text)
        if text.endswith('\n') and (
                self._size > self.MAX_KEPT
                or time.monotonic() - self._since > self.MAX_SECONDS):
            self._spill()
        return len(text)

    def _spill(self):
        if self._file is None:
            self._file = open(self._path, 'w', encoding='utf-8')
        self._file.write(''.join(self._parts))
        self._file.flush()
        self._parts = []
        self._size = 0
        self._since = time.monotonic()

    def finish(self):
        """ The lines of the matches, or None when they are in the file. """
        if self._file is not None:
            try:
                self._spill()
            finally:
                self._file.close()
            return None
        return ''.join(line + '\n' for line in ''.join(self._parts).split('\n')
                       if line.startswith('{'))


def _set_disk_priority():
    """ DISK_PRIORITY=normal: read at normal I/O priority (see the top). """
    if os.name != 'nt':
        return
    if os.environ.get('DISK_PRIORITY', '').strip().lower() != 'normal':
        return
    try:
        import ctypes
        kernel32 = ctypes.WinDLL('kernel32')
        ntdll = ctypes.WinDLL('ntdll')
        kernel32.GetCurrentProcess.restype = ctypes.c_void_p
        normal = ctypes.c_ulong(2)      # IoPriorityNormal
        # 33: ProcessIoPriority
        ntdll.NtSetInformationProcess(
            ctypes.c_void_p(kernel32.GetCurrentProcess()), 33,
            ctypes.byref(normal), ctypes.sizeof(normal))
    except Exception:
        # Not worth failing a search over.
        pass


_stdout = sys.stdout    # while a file is matched, sys.stdout is an _Output


def _reply(message):
    _stdout.write(json.dumps(message) + "\n")
    _stdout.flush()


def _read_requests(requests):
    """ Every line of stdin, read beside the matching. """
    for line in sys.stdin:
        if line.strip():
            requests.put(line)
    # See the top: nobody is left to read the answer, and a search started
    # since may be using temp/.
    os._exit(0)


def match_one(args, analyzer, matcher, report, dbasename, trusted=None,
              preloaded=None):
    """What audfprint.main() does for `match` with one database file.
       Returns hash_table.last_load for the file."""
    # Per-file totals, as each command-line run started from zero.
    analyzer.soundfiletotaldur = 0.0
    analyzer.soundfilecount = 0
    initticks = audfprint.time_clock()
    if args['--verbose']:
        report([time.ctime() + " " + wzs_i18n.t('py_reading_table', 'Reading hash table {file}',
                                                file=dbasename)])
    # preloaded: a list holding the file's bytes if they were read ahead.
    # Taken out of it here, so that nothing keeps them once the table is
    # loaded.
    hash_tab = hash_table.HashTable(
        dbasename, trusted=trusted,
        preloaded=preloaded.pop() if preloaded else None)
    loaded = dict(hash_table.last_load)
    try:
        if analyzer and 'samplerate' in hash_tab.params \
                and hash_tab.params['samplerate'] != analyzer.target_sr:
            print(wzs_i18n.t('py_samplerate_overridden', 'db samplerate overridden to  {rate}',
                             rate=analyzer.target_sr))
        filename_iter = audfprint.filename_list_iterator(
                args['<file>'], args['--wavdir'], args['--wavext'], args['--list'])
        audfprint.do_cmd('match', analyzer, hash_tab, filename_iter,
                         matcher, args['--precompdir'], 'hashes', report,
                         skip_existing=args['--skip-existing'],
                         strip_prefix=args['--wavdir'])
        elapsedtime = audfprint.time_clock() - initticks
        if analyzer and analyzer.soundfiletotaldur > 0.:
            print(wzs_i18n.t('py_processed',
                             'Processed {files} files ({duration} s total dur) in {elapsed} s sec = {ratio} x RT',
                             files='%d' % analyzer.soundfilecount,
                             duration='%.1f' % analyzer.soundfiletotaldur,
                             elapsed='%.1f' % elapsedtime,
                             ratio='%.3f' % (elapsedtime / analyzer.soundfiletotaldur)))
    finally:
        # Let go of the table before the next one is loaded into its memory.
        del hash_tab
    return loaded


def main(argv):
    args = docopt.docopt(audfprint.USAGE, version=audfprint.__version__,
                         argv=['match', '--dbase', 'given-per-request'] + argv[1:])
    if args["--maxtimebits"]:
        args["--maxtimebits"] = int(args["--maxtimebits"])
    else:
        args["--maxtimebits"] = hash_table._bitsfor(int(args["--maxtime"]))
    if int(args['--ncores']) > 1:
        raise ValueError(wzs_i18n.t('py_one_core',
                                    'match_server.py runs one database file at a time; leave --ncores at 1'))
    analyzer = audfprint.setup_analyzer(args)
    matcher = audfprint.setup_matcher(args)
    report = audfprint.setup_reporter(args)
    # One table at a time here, so they can all use the same memory.
    hash_table.reuse_table_memory()
    read_ahead = _ReadAhead()
    _set_disk_priority()
    requests = queue.Queue()
    threading.Thread(target=_read_requests, args=(requests,), daemon=True).start()

    while True:
        line = requests.get()
        try:
            request = json.loads(line)
            dbasename, out = request["dbase"], request["out"]
            trusted = request.get("trusted")
            following = request.get("next")
        except Exception as error:
            _reply({"dbase": None, "ok": False,
                    "error": wzs_i18n.t('py_bad_request', 'bad request: {error}', error=error)})
            continue
        # This file, if it was read ahead; then the read of the next one
        # starts, to run while this one is inflated and matched.
        preloaded = [read_ahead.take(dbasename)]
        if following:
            read_ahead.start(following)
        output = _Output(out)
        try:
            with contextlib.redirect_stdout(output):
                loaded = match_one(args, analyzer, matcher, report, dbasename,
                                   trusted, preloaded)
            matches = output.finish()
        except Exception as error:
            # One unreadable or oversized file costs that file, not the process.
            traceback.print_exc(file=sys.stderr)
            sys.stderr.flush()
            del preloaded[:]
            gc.collect()
            last = traceback.format_exception_only(type(error), error)[-1].strip()
            try:
                matches = output.finish()
            except Exception:
                matches = ''
            _reply({"dbase": dbasename, "ok": False, "error": last,
                    "output": matches})
            continue
        _reply({"dbase": dbasename, "ok": True, "output": matches,
                "verified": bool(loaded.get("verified")),
                "size": loaded.get("size"),
                "mtime_ns": str(loaded.get("mtime_ns"))})


if __name__ == "__main__":
    main(sys.argv)
