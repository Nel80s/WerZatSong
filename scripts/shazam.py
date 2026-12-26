import argparse
import asyncio
import io
import json
import re
import sys
import time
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
# the same wrong song at places that line up. A song too short for two
# windows side by side (under 24 seconds) can't have two windows that share
# no audio, so one window is enough there. A song none of the first
# GIVE_UP_AFTER windows matches is taken as one Shazam doesn't know, to keep
# the requests down: Shazam limits how many it answers.
WINDOW_SECONDS = 12
ALIGN_SECONDS = 3
ALIGN_SHARE = 0.03
# MAX_WINDOWS and GIVE_UP_AFTER come from the length of the song, unless
# --max-windows and --give-up-after set them (see limits_for). By default the
# windows cover the whole song: one for every WINDOW_SECONDS, and one more for
# a last stretch shorter than that, up to MAX_WINDOWS_CAP (6 minutes). Spread
# evenly over the song, they overlap when its length is not a multiple of
# WINDOW_SECONDS. GIVE_UP_AFTER is worked out the same way for
# 2 * WINDOW_SECONDS, which makes it half of the windows of a song up to 6
# minutes, rounded up, at least GIVE_UP_AFTER_MIN (every window of a song up
# to a minute) and at most GIVE_UP_AFTER_CAP.
MAX_WINDOWS_CAP = 30
GIVE_UP_AFTER_MIN = 5
GIVE_UP_AFTER_CAP = 15
# No limit on the skew (shazamio's max_skew): a tape or radio rip that runs a
# little fast or slow is still the same song, and a right answer can be skewed
# too.
PAUSE_SECONDS = 2
MAX_RETRY_SECONDS = 5
WINDOW_TIMEOUT_SECONDS = 30
YOUTUBE_TIMEOUT_SECONDS = 10
# Shazam answers about 3 windows sent close together and then limits the
# searches (HTTP 429) for a minute or so, while windows 20 seconds apart get
# through. So at most BURST windows go to Shazam in any SPAN_SECONDS, at least
# PAUSE_SECONDS apart, counting the songs and runs just before: the times of
# the last windows sent are kept in the file of --sent. A wait longer than
# ANNOUNCE_SECONDS is announced before it starts.
BURST = 3
SPAN_SECONDS = 60
ANNOUNCE_SECONDS = 5
# When Shazam still limits the searches (HTTP 429), can't be reached or gives
# no answer within WINDOW_TIMEOUT_SECONDS, the same window is asked again after
# each of these pauses, in seconds. Still nothing after the last one: Shazam
# stops for the rest of the run, since every later song would wait just as
# long. Each HTTP 429 also makes the span SPAN_STEP_SECONDS longer, up to
# MAX_SPAN_SECONDS, for the rest of the run: werzatsong.js passes it on from
# one song to the next with --span.
PAUSES = [60, 120, 300]
SPAN_STEP_SECONDS = 30
MAX_SPAN_SECONDS = 180
MINIMUM_SHAZAMIO = (0, 9, 0)
TOO_OLD_EXIT = 3


def audio_length(path):
    # The length of the song in frames, and the frames in a second.
    with wave.open(path, 'rb') as audio:
        return audio.getnframes(), audio.getframerate()


def limits_for(frames, rate):
    # The default MAX_WINDOWS and GIVE_UP_AFTER for a song of this length.
    # Counted in frames, so that a song of exactly 24 seconds gets 2 windows,
    # never 3 from a rounding error.
    window = WINDOW_SECONDS * rate
    covering = max(1, -(-frames // window))
    halves = max(1, -(-frames // (2 * window)))
    return min(MAX_WINDOWS_CAP, covering), min(GIVE_UP_AFTER_CAP, max(GIVE_UP_AFTER_MIN, halves))


def windows(path, max_windows):
    with wave.open(path, 'rb') as audio:
        rate = audio.getframerate()
        frames = audio.getnframes()
        size = min(frames, WINDOW_SECONDS * rate)
        # Enough windows to cover the whole song, at most max_windows. A song
        # shorter than a window is one window.
        count = max(1, min(max_windows, -(-frames // max(1, size))))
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
    """ Shazam still limits the searches, can't be reached or gives no answer after every pause of PAUSES. """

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


def load_sent(path):
    # The times of the last windows sent to Shazam, oldest first. A file that
    # is missing or can't be read counts as no window sent.
    try:
        with open(path, encoding='utf-8') as source:
            times = json.load(source).get('sent', [])
        return sorted(float(at) for at in times if isinstance(at, (int, float)))[-BURST:]
    except (OSError, ValueError, AttributeError, TypeError):
        return []


def note_sent(pace):
    # Called as each window goes to Shazam. A file that can't be written never
    # stops a search.
    pace['sent'] = (pace['sent'] + [time.time()])[-BURST:]
    if not pace['file']:
        return
    try:
        with open(pace['file'], 'w', encoding='utf-8') as out:
            json.dump({'sent': pace['sent']}, out)
    except OSError:
        pass


async def wait_turn(pace, at):
    # Waits until one more window may go to Shazam: PAUSE_SECONDS after the
    # last one, and SPAN_SECONDS (or the longer span after an HTTP 429) after
    # the window BURST windows back. A time ahead of the clock counts as now.
    now = time.time()
    sent = [min(sent_at, now) for sent_at in pace['sent']]
    ready = now
    if sent:
        ready = max(ready, sent[-1] + PAUSE_SECONDS)
    if len(sent) >= BURST:
        ready = max(ready, sent[-BURST] + pace['span'])
    wait = ready - now
    if wait <= 0:
        return
    if wait > ANNOUNCE_SECONDS:
        announce({'wait': round(wait), 'at': at, 'burst': BURST, 'span': pace['span']})
    await asyncio.sleep(wait)


def wider(span):
    # The span after one more HTTP 429.
    return min(MAX_SPAN_SECONDS, span + SPAN_STEP_SECONDS)


async def recognize(shazam, piece, log, name, at, pace):
    from aiohttp import ClientError
    from shazamio.exceptions import RateLimited
    await wait_turn(pace, at)
    for index, pause in enumerate([*PAUSES, None]):
        try:
            note_sent(pace)
            response = await asyncio.wait_for(shazam.recognize(piece), WINDOW_TIMEOUT_SECONDS)
            log_line(log, {'file': name, 'at': at, 'response': response})
            return response
        except RateLimited:
            reason = 'rate limited'
            pace['span'] = wider(pace['span'])
            log_line(log, {'file': name, 'at': at, 'error': 'rate limited (HTTP 429)', 'pause': pause, 'span': pace['span']})
        except asyncio.TimeoutError:
            reason = 'no answer'
            log_line(log, {'file': name, 'at': at, 'error': f'no answer within {WINDOW_TIMEOUT_SECONDS} seconds', 'pause': pause})
        except (ClientError, OSError) as error:
            # After asyncio.TimeoutError, which is an OSError too since Python 3.11.
            reason = 'unreachable'
            log_line(log, {'file': name, 'at': at, 'error': f'{type(error).__name__}: {error}', 'pause': pause})
        if pause is None:
            raise Blocked(reason)
        announce({'pause': pause, 'reason': reason, 'next': PAUSES[index + 1:], 'at': at, 'timeout': WINDOW_TIMEOUT_SECONDS,
                  'burst': BURST, 'span': pace['span'] if reason == 'rate limited' else None})
        # The pause is the wait before the same window goes again.
        await asyncio.sleep(pause)


# A link to one video and nothing else: the answer ends up in the result file,
# in the terminal and on Discord.
YOUTUBE_LINK = re.compile(r'https://(?:youtu\.be/|(?:www\.)?youtube\.com/watch\?v=)([A-Za-z0-9_-]{11})(?:[?&#].*)?')


async def youtube_video(shazam, track):
    # The YouTube video Shazam gives for a track, as { link, title }, or None.
    # Shazam looks it up by the names of the song and the artist, so it can be
    # another version or, for a name like "Untitled", another song: it is for
    # comparing by ear and says nothing about the match. Whatever goes wrong
    # here, the match itself stands.
    try:
        from shazamio import Serialize
        link = Serialize.track(track).youtube_link
        data = await asyncio.wait_for(shazam.get_youtube_data(link), YOUTUBE_TIMEOUT_SECONDS)
        # Nothing found is an empty answer (HTTP 204).
        for action in (data or {}).get('actions') or []:
            video = YOUTUBE_LINK.fullmatch(action.get('uri') or '')
            if video:
                title = re.sub(r'[\x00-\x1f\x7f-\x9f\s]+', ' ', str(data.get('caption') or '')).strip()
                return {'link': f'https://youtu.be/{video[1]}', 'title': title}
    except Exception:
        pass
    return None


async def main(path, log, name, span, sent, max_windows, give_up_after):
    from aiohttp import ClientError
    from aiohttp_retry import ExponentialRetry
    from shazamio import Shazam
    from shazamio.client import HTTPClient
    frames, rate = audio_length(path)
    default_max, default_give_up = limits_for(frames, rate)
    max_windows = max_windows or default_max
    give_up_after = give_up_after or default_give_up
    # No room for two windows side by side: one window is enough.
    alone = frames < 2 * WINDOW_SECONDS * rate
    found = {}
    best = None
    tried = []
    stopped = None
    youtube = None
    pace = {'span': min(MAX_SPAN_SECONDS, max(SPAN_SECONDS, span)), 'file': sent, 'sent': load_sent(sent) if sent else []}
    # A few quick retries when Shazam's server fails or the connection drops
    # (aiohttp_retry repeats no exception it is not given). HTTP 429 is left
    # out, so it reaches recognize() and gets a longer wait there.
    client = HTTPClient(retry_options=ExponentialRetry(attempts=4, max_timeout=10, statuses={500, 502, 503, 504}, exceptions={ClientError, OSError}))
    async with Shazam(http_client=client) as shazam:
        for count, at, piece in windows(path, max_windows):
            if not found and len(tried) >= give_up_after:
                break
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
            share = track.get('share') or {}
            text = share.get('text') or f"{track.get('title')} - {track.get('subtitle')}"
            tried.append({'at': at, 'answer': text, 'key': key, 'offset': offset, 'skew': skew})
            song = found.setdefault(key, {'song': text, 'link': track.get('url') or share.get('href'), 'at': [], 'skews': [], 'shifts': [], 'confirmed': False, 'track': track})
            shift = offset - at if isinstance(offset, (int, float)) else None
            if shift is not None and any(
                    other is not None and abs(shift - other) <= ALIGN_SECONDS + ALIGN_SHARE * abs(at - other_at)
                    for other_at, other in zip(song['at'], song['shifts'])):
                song['confirmed'] = True
            song['at'].append(at)
            song['shifts'].append(shift)
            if isinstance(skew, (int, float)):
                song['skews'].append(skew)
            # A song too short for two windows side by side is confirmed by
            # one window.
            if alone:
                song['confirmed'] = True
            if best is None or (song['confirmed'], len(song['at'])) > (best['confirmed'], len(best['at'])):
                best = song
            if song['confirmed']:
                break
        if best and not stopped:
            youtube = await youtube_video(shazam, best['track'])
        await client.close()
    # stopped: 'rate limited', 'unreachable' or 'no answer' when Shazam still
    # limited the searches, could not be reached or gave no answer after every
    # pause, so the windows after it were not tried. That is not a song Shazam
    # doesn't know.
    # seconds, max_windows and give_up_after: the length of the song and the
    # limits it was searched with, for the log.
    answer = {'song': None, 'link': None, 'youtube': youtube, 'at': [], 'tried': len(tried), 'confirmed': False, 'skew': None, 'windows': tried,
              'stopped': stopped, 'waited': sum(PAUSES), 'timeout': WINDOW_TIMEOUT_SECONDS, 'span': pace['span'],
              'seconds': round(frames / rate, 1) if rate else 0, 'max_windows': max_windows, 'give_up_after': give_up_after}
    if best:
        skews = best.pop('skews')
        best.pop('shifts')
        best.pop('track')
        answer.update(best)
        # How far the match is from this recording in speed and pitch, as a
        # fraction (0.01 is 1%), for the log.
        answer['skew'] = round(sum(skews) / len(skews), 4) if skews else None
    print(json.dumps(answer, ensure_ascii=False), flush=True)


def at_least_one(text):
    # A whole number of windows, 1 or more.
    try:
        number = int(text)
    except ValueError:
        number = 0
    if number < 1:
        raise argparse.ArgumentTypeError(f'{text!r} is not a whole number of 1 or more')
    return number


def serve(installed):
    # Stays and searches one song after the other, so that Python and shazamio
    # are only loaded once. The first line says which shazamio there is. Then
    # each line that comes in is a song, as JSON with the options below, and is
    # answered with the lines a search of that song prints. A search that fails
    # is answered with the reason, and the next song can still be asked about.
    import shazamio  # noqa: F401
    announce({'ready': installed})
    for line in sys.stdin:
        song = json.loads(line)
        try:
            asyncio.run(main(song['file'], song.get('log'), song.get('name') or song['file'], song.get('span') or SPAN_SECONDS,
                             song.get('sent'), song.get('max_windows'), song.get('give_up_after')))
        except Exception as error:
            announce({'failed': f'{type(error).__name__}: {error}'})


if __name__ == '__main__':
    # WerZatSong reads the answer as UTF-8. On Windows, Python would otherwise
    # write a pipe in the system code page and break titles outside it.
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
    sys.stdin.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser(description='Search a WAV file (16 kHz, mono) on Shazam with shazamio, an unofficial Shazam client')
    parser.add_argument('file', type=str, nargs='?')
    parser.add_argument('--serve', action='store_true', help='search the songs that come in as lines of JSON, one after the other, instead of one file')
    parser.add_argument('--log', type=str, default=None, help='file that gets every answer from Shazam, one JSON object per line')
    parser.add_argument('--name', type=str, default=None, help='name of the song in the log')
    parser.add_argument('--span', type=float, default=SPAN_SECONDS, help=f'seconds in which at most {BURST} windows go to Shazam, as the songs before this one left it')
    parser.add_argument('--sent', type=str, default=None, help='file that keeps the times of the last windows sent to Shazam, from one song and one run to the next')
    parser.add_argument('--max-windows', type=at_least_one, default=None, help='the most windows tried (MAX_WINDOWS), instead of enough to cover the song, at most 30')
    parser.add_argument('--give-up-after', type=at_least_one, default=None, help='how many windows with no match at all make the song one Shazam does not know (GIVE_UP_AFTER), instead of one for every 24 seconds of the song and one more for a shorter last stretch, at least 5 and at most 15')
    args = parser.parse_args()
    if not args.file and not args.serve:
        parser.error('a file is needed')
    installed = version('shazamio')
    if args.serve:
        serve(installed)
        sys.exit()
    if tuple(int(part) for part in installed.split('.')[:3] if part.isdigit()) < MINIMUM_SHAZAMIO:
        print(installed, file=sys.stderr)
        sys.exit(TOO_OLD_EXIT)
    asyncio.run(main(args.file, args.log, args.name or args.file, args.span, args.sent, args.max_windows, args.give_up_after))
