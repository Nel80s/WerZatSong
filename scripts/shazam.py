import argparse
import asyncio
import io
import json
import sys
import wave
from datetime import datetime, timezone
from importlib.metadata import version

# Shazam recognizes a song from 12 seconds of it, the window its own apps send.
# Up to MAX_WINDOWS windows spread over the song are tried, from the middle
# outwards, and the song counts as found once two of them give the same track
# at places that line up: Shazam's "offset" (where the window is in its copy)
# minus where the window is in the recording comes out the same for both,
# within ALIGN_SECONDS plus ALIGN_SHARE of the distance between them (a tape
# that runs a little fast or slow drifts). Shazam can answer a single window
# with a confident match for the wrong song, and two windows rarely agree on
# the same wrong song at places that line up. A song none of the first
# GIVE_UP_AFTER windows matches is taken as one Shazam doesn't know, to keep
# the requests down: Shazam limits how many it answers.
WINDOW_SECONDS = 12
MAX_WINDOWS = 5
ALIGN_SECONDS = 3
ALIGN_SHARE = 0.03
GIVE_UP_AFTER = 3
# No limit on the skew (shazamio's max_skew): a tape or radio rip that runs a
# little fast or slow is still the same song, and a right answer can be skewed
# too.
PAUSE_SECONDS = 2
MAX_RETRY_SECONDS = 5
WINDOW_TIMEOUT_SECONDS = 30
# When Shazam limits the searches (HTTP 429) or gives no answer within
# WINDOW_TIMEOUT_SECONDS, the same window is asked again after each of these
# pauses, in seconds. Still nothing after the last one: Shazam stops for the
# rest of the run, since every later song would wait just as long. Shazam
# lets a few windows through quickly and then answers 429 until about a minute
# has gone by, so a shorter first pause mostly gets another 429.
PAUSES = [60, 120, 300]
# The time between two windows, which werzatsong.js keeps from one song to
# the next with --gap: PAUSE_SECONDS until Shazam first limits the searches,
# then LIMITED_GAP_SECONDS, and GAP_STEP_SECONDS more after each further
# limit, up to MAX_GAP_SECONDS. Windows spaced like this rarely get a 429.
LIMITED_GAP_SECONDS = 20
GAP_STEP_SECONDS = 10
MAX_GAP_SECONDS = 60
MINIMUM_SHAZAMIO = (0, 9, 0)
TOO_OLD_EXIT = 3


def windows(path):
    with wave.open(path, 'rb') as audio:
        rate = audio.getframerate()
        frames = audio.getnframes()
        size = min(frames, WINDOW_SECONDS * rate)
        count = max(1, min(MAX_WINDOWS, frames // max(1, size)))
        starts = []
        for index in range(count):
            center = (index + 0.5) * frames / count
            starts.append(int(max(0, min(frames - size, center - size / 2))))
        starts.sort(key=lambda start: abs(start + size / 2 - frames / 2))
        for start in starts:
            audio.setpos(start)
            data = audio.readframes(size)
            piece = io.BytesIO()
            with wave.open(piece, 'wb') as out:
                out.setnchannels(audio.getnchannels())
                out.setsampwidth(audio.getsampwidth())
                out.setframerate(rate)
                out.writeframes(data)
            yield count, round(start / rate), piece.getvalue()




class Blocked(Exception):
    """ Shazam still limits the searches, or still gives no answer, after every pause of PAUSES. """

    def __init__(self, reason):
        super().__init__(reason)
        self.reason = reason


def announce(entry):
    # A line werzatsong.js shows while the search goes on, before the answer.
    print(json.dumps(entry), flush=True)


def log_line(log, entry):
    # One JSON object per line. A log that can't be written never stops a search.
    if not log:
        return
    try:
        with open(log, 'a', encoding='utf-8') as out:
            out.write(json.dumps({'timestamp': datetime.now(timezone.utc).isoformat(timespec='milliseconds').replace('+00:00', 'Z'), **entry}, ensure_ascii=False) + '\n')
    except OSError:
        pass


def wider(gap):
    # The time between two windows after one more HTTP 429.
    return LIMITED_GAP_SECONDS if gap < LIMITED_GAP_SECONDS else min(MAX_GAP_SECONDS, gap + GAP_STEP_SECONDS)


async def recognize(shazam, piece, log, name, at, pace):
    from shazamio.exceptions import RateLimited
    for index, pause in enumerate([*PAUSES, None]):
        try:
            response = await asyncio.wait_for(shazam.recognize(piece), WINDOW_TIMEOUT_SECONDS)
            log_line(log, {'file': name, 'at': at, 'response': response})
            return response
        except RateLimited:
            reason = 'rate limited'
            pace['gap'] = wider(pace['gap'])
            log_line(log, {'file': name, 'at': at, 'error': 'rate limited (HTTP 429)', 'pause': pause, 'gap': pace['gap']})
        except asyncio.TimeoutError:
            reason = 'no answer'
            log_line(log, {'file': name, 'at': at, 'error': f'no answer within {WINDOW_TIMEOUT_SECONDS} seconds', 'pause': pause})
        if pause is None:
            raise Blocked(reason)
        announce({'pause': pause, 'reason': reason, 'next': PAUSES[index + 1:], 'at': at, 'timeout': WINDOW_TIMEOUT_SECONDS,
                  'gap': pace['gap'] if reason == 'rate limited' else None})
        await asyncio.sleep(pause)


async def main(path, log, name, gap):
    from aiohttp_retry import ExponentialRetry
    from shazamio import Shazam
    from shazamio.client import HTTPClient
    found = {}
    best = None
    tried = []
    count = 1
    stopped = None
    pace = {'gap': min(MAX_GAP_SECONDS, max(PAUSE_SECONDS, gap))}
    # A few quick retries when Shazam's server fails. HTTP 429 is left out, so
    # it reaches recognize() and gets a longer wait there.
    client = HTTPClient(retry_options=ExponentialRetry(attempts=4, max_timeout=10, statuses={500, 502, 503, 504}))
    async with Shazam(http_client=client) as shazam:
        for count, at, piece in windows(path):
            if not found and len(tried) >= GIVE_UP_AFTER:
                break
            if tried:
                await asyncio.sleep(pace['gap'])
            try:
                response = await recognize(shazam, piece, log, name, at, pace)
            except Blocked as blocked:
                stopped = blocked.reason
                break
            track = response.get('track') if isinstance(response, dict) else None
            match = ((response.get('matches') or [{}])[0]) if isinstance(response, dict) else {}
            skew, offset = match.get('timeskew'), match.get('offset')
            if not track:
                tried.append({'at': at, 'answer': 'no match'})
                if isinstance(response, dict) and response.get('retryms'):
                    await asyncio.sleep(min(response['retryms'] / 1000, MAX_RETRY_SECONDS))
                continue
            key = track.get('key') or track.get('title')
            text = track.get('share', {}).get('text') or f"{track.get('title')} - {track.get('subtitle')}"
            tried.append({'at': at, 'answer': text, 'key': key, 'offset': offset, 'skew': skew})
            song = found.setdefault(key, {'song': text, 'link': track.get('url') or track.get('share', {}).get('href'), 'at': [], 'skews': [], 'shifts': [], 'confirmed': False})
            shift = offset - at if isinstance(offset, (int, float)) else None
            if shift is not None and any(
                    other is not None and abs(shift - other) <= ALIGN_SECONDS + ALIGN_SHARE * abs(at - other_at)
                    for other_at, other in zip(song['at'], song['shifts'])):
                song['confirmed'] = True
            song['at'].append(at)
            song['shifts'].append(shift)
            if isinstance(skew, (int, float)):
                song['skews'].append(skew)
            # A song with only one window is confirmed by that window.
            if count == 1:
                song['confirmed'] = True
            if best is None or (song['confirmed'], len(song['at'])) > (best['confirmed'], len(best['at'])):
                best = song
            if song['confirmed']:
                break
        await client.close()
    # stopped: 'rate limited' or 'no answer' when Shazam still limited the
    # searches, or still gave no answer, after every pause, so the windows
    # after it were not tried. That is not a song Shazam doesn't know.
    answer = {'song': None, 'link': None, 'at': [], 'tried': len(tried), 'confirmed': False, 'skew': None, 'windows': tried,
              'stopped': stopped, 'waited': sum(PAUSES), 'timeout': WINDOW_TIMEOUT_SECONDS, 'gap': pace['gap']}
    if best:
        skews = best.pop('skews')
        best.pop('shifts')
        answer.update(best)
        # How far the match is from this recording in speed and pitch, as a
        # fraction (0.01 is 1%), for the log.
        answer['skew'] = round(sum(skews) / len(skews), 4) if skews else None
    print(json.dumps(answer, ensure_ascii=False))


if __name__ == '__main__':
    # WerZatSong reads the answer as UTF-8. On Windows, Python would otherwise
    # write a pipe in the system code page and break titles outside it.
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description='Search a WAV file (16 kHz, mono) on Shazam with shazamio, an unofficial Shazam client')
    parser.add_argument('file', type=str)
    parser.add_argument('--log', type=str, default=None, help='file that gets every answer from Shazam, one JSON object per line')
    parser.add_argument('--name', type=str, default=None, help='name of the song in the log')
    parser.add_argument('--gap', type=float, default=PAUSE_SECONDS, help='seconds between two windows, as the songs before this one left it')
    args = parser.parse_args()
    installed = version('shazamio')
    if tuple(int(part) for part in installed.split('.')[:3] if part.isdigit()) < MINIMUM_SHAZAMIO:
        print(installed, file=sys.stderr)
        sys.exit(TOO_OLD_EXIT)
    asyncio.run(main(args.file, args.log, args.name or args.file, args.gap))
