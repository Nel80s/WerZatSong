# coding=utf-8
"""
audfprint_match.py

Fingerprint matching code for audfprint

2014-05-26 Dan Ellis dpwe@ee.columbia.edu
"""
from __future__ import division, print_function
import os
import time
import json

import numpy as np

# LOCAL MODIFICATION (start-up): psutil, scipy.signal, matplotlib and librosa
# are imported by the functions that use them (process_info() and
# illustrate_match()). No search does, and scipy.signal alone took more than a
# second to load. Re-apply this if audfprint is ever updated from upstream.

import audfprint_analyze
import audio_read
import stft
# LOCAL ADDITION: messages in WerZatSong's language, see wzs_i18n.py
import wzs_i18n


def process_info():
    import psutil
    rss = usrtime = 0
    p = psutil.Process(os.getpid())
    if os.name == 'nt':
        rss = p.memory_info()[0]
        usrtime = p.cpu_times()[0]
    else:
        rss = p.get_memory_info()[0]
        usrtime = p.get_cpu_times()[0]
    return rss, usrtime


def log(message):
    """ log info with stats """
    print('%s physmem=%s utime=%s %s' % (time.ctime(), process_info()))


def encpowerof2(val):
    """ Return N s.t. 2^N >= val """
    return int(np.ceil(np.log(max(1, val)) / np.log(2)))


def locmax(vec, indices=False):
    """ Return a boolean vector of which points in vec are local maxima.
        End points are peaks if larger than single neighbors.
        if indices=True, return the indices of the True values instead
        of the boolean vector. (originally from audfprint.py)
    """
    # x[-1]-1 means last value can be a peak
    # nbr = np.greater_equal(np.r_[x, x[-1]-1], np.r_[x[0], x])
    # the np.r_ was killing us, so try an optimization...
    nbr = np.zeros(len(vec) + 1, dtype=bool)
    nbr[0] = True
    nbr[1:-1] = np.greater_equal(vec[1:], vec[:-1])
    maxmask = (nbr[:-1] & ~nbr[1:])
    if indices:
        return np.nonzero(maxmask)[0]
    else:
        return maxmask


# LOCAL MODIFICATION (second-best alignment). Re-apply this if audfprint is
# ever updated from upstream.
def window_sums(vec, window):
    """ Sum of vec over each run of 2 * window + 1 neighbouring bins, centred
        on each bin in turn, bins outside vec counting as zero. """
    csum = np.concatenate(([0], np.cumsum(vec, dtype=np.int64)))
    index = np.arange(len(vec))
    return (csum[np.minimum(len(vec), index + window + 1)]
            - csum[np.maximum(0, index - window)])


def _count_sorted(values):
    """ np.unique(values, return_counts=True) for a one-dimensional array
        that is not empty; <values> is sorted in place. """
    values.sort()
    first = np.empty(len(values), bool)
    first[0] = True
    np.not_equal(values[1:], values[:-1], out=first[1:])
    starts = np.flatnonzero(first)
    return values[starts], np.diff(np.append(starts, len(values)))


def keep_local_maxes(vec):
    """ Zero out values unless they are local maxima."""
    local_maxes = np.zeros(vec.shape)
    locmaxindices = locmax(vec, indices=True)
    local_maxes[locmaxindices] = vec[locmaxindices]
    return local_maxes


def find_modes(data, threshold=5, window=0):
    """ Find multiple modes in data,  Report a list of (mode, count)
        pairs for every mode greater than or equal to threshold.
        Only local maxima in counts are returned.
    """
    # TODO: Ignores window at present
    datamin = np.amin(data)
    fullvector = np.bincount(data - datamin)
    # Find local maxima
    localmaxes = np.nonzero(np.logical_and(locmax(fullvector),
                                           np.greater_equal(fullvector,
                                                            threshold)))[0]
    return localmaxes + datamin, fullvector[localmaxes]


class Matcher(object):
    """Provide matching for audfprint fingerprint queries to hash table"""

    def __init__(self):
        """Set up default object values"""
        # Tolerance window for time differences
        self.window = 1
        # Absolute minimum number of matching hashes to count as a match
        self.threshcount = 5
        # How many hits to return?
        self.max_returns = 1
        # How deep to search in return list?
        self.search_depth = 100
        # Sort those returns by time (instead of counts)?
        self.sort_by_time = False
        # Verbose reporting?
        self.verbose = False
        # Do illustration?
        self.illustrate = False
        # Careful counts?
        self.exact_count = False
        # Search for time range?
        self.find_time_range = False
        # Quantile of time range to report.
        self.time_quantile = 0.02
        # Display pre-emphasized spectrogram in illustrate_match?
        self.illustrate_hpf = False
        # If there are a lot of matches within a single track at different
        # alignments, stop looking after a while.
        self.max_alignments_per_id = 100

    def _best_count_ids(self, hits, ht):
        """ Return the indexes for the ids with the best counts.
            hits is a matrix as returned by hash_table.get_hits()
            with rows of consisting of [id dtime hash otime] """
        return self._best_counts(hits[:, 0], ht)

    def _best_counts(self, allids, ht):
        """ _best_count_ids() from the hits' ids alone. """
        # LOCAL MODIFICATION (scan speed): the ids present are read off the
        # counts instead of np.unique() sorting or hashing every hit a second
        # time. Same two arrays: the ids in
        # ascending order with the hits' own dtype, and their counts.
        # Re-apply this if audfprint is ever updated from upstream.
        allcounts = np.bincount(allids)
        ids = np.flatnonzero(allcounts).astype(allids.dtype)
        # rawcounts = np.sum(np.equal.outer(ids, allids), axis=1)
        # much faster, and doesn't explode memory
        rawcounts = allcounts[ids]
        # Divide the raw counts by the total number of hashes stored
        # for the ref track, to downweight large numbers of chance
        # matches against longer reference tracks.
        wtdcounts = rawcounts / (ht.hashesperid[ids].astype(float))

        # Find all the actual hits for a the most popular ids
        bestcountsixs = np.argsort(wtdcounts)[::-1]
        # We will examine however many hits have rawcounts above threshold
        # up to a maximum of search_depth.
        maxdepth = np.minimum(np.count_nonzero(np.greater(rawcounts,
                                                          self.threshcount)),
                              self.search_depth)
        # Return the ids to check
        bestcountsixs = bestcountsixs[:maxdepth]
        return ids[bestcountsixs], rawcounts[bestcountsixs]

    def _unique_match_hashes(self, id, hits, mode):
        """ Return the list of unique matching hashes.  Split out so
            we can recover the actual matching hashes for the best
            match if required. """
        allids = hits[:, 0]
        alltimes = hits[:, 1]
        allhashes = hits[:, 2].astype(np.int64)
        allotimes = hits[:, 3]
        timebits = max(1, encpowerof2(np.amax(allotimes)))
        # matchhashes may include repeats because multiple
        # ref hashes may match a single query hash under window.
        # Uniqify:
        # matchhashes = sorted(list(set(matchhashes)))
        # much, much faster:
        matchix = np.nonzero(
                np.logical_and(allids == id, np.less_equal(np.abs(alltimes - mode),
                                                           self.window)))[0]
        matchhasheshash = np.unique(allotimes[matchix]
                                    + (allhashes[matchix] << timebits))
        timemask = (1 << timebits) - 1
        matchhashes = np.c_[matchhasheshash & timemask,
                            matchhasheshash >> timebits]
        return matchhashes

    def _calculate_time_ranges(self, hits, id, mode):
        """Given the id and mode, return the actual time support.
           hits is an np.array of id, skew_time, hash, orig_time
           which must be sorted in orig_time order."""
        minoffset = mode - self.window
        maxoffset = mode + self.window
        # match_times = sorted(hits[row, 3]
        #                     for row in np.nonzero(hits[:, 0]==id)[0]
        #                     if mode - self.window <= hits[row, 1]
        #                     and hits[row, 1] <= mode + self.window)
        match_times = hits[np.logical_and.reduce([
            hits[:, 1] >= minoffset,
            hits[:, 1] <= maxoffset,
            hits[:, 0] == id
        ]), 3]
        min_time = match_times[int(len(match_times) * self.time_quantile)]
        max_time = match_times[int(len(match_times) * (1.0 - self.time_quantile)) - 1]
        # log("_calc_time_ranges: len(hits)={:d} id={:d} mode={:d} matches={:d} min={:d} max={:d}".format(
        #    len(hits), id, mode, np.sum(np.logical_and(hits[:, 1] >= minoffset,
        #                                               hits[:, 1] <= maxoffset)),
        #    min_time, max_time))
        return min_time, max_time

    def _exact_match_counts(self, hits, ids, rawcounts, hashesfor=None):
        """Find the number of "filtered" (time-consistent) matching hashes
            for each of the promising ids in <ids>.  Return an
            np.array whose rows are [id, filtered_count,
            modal_time_skew, unfiltered_count, original_rank,
            min_time, max_time].  Results are sorted by original rank
            (but will not in general include all the the original
            IDs).  There can be multiple rows for a single ID, if
            there are several distinct time_skews giving good
            matches.
        """
        # Sort hits into time_in_original order - needed for _calc_time_range
        sorted_hits = hits[hits[:, 3].argsort()]
        # Slower, old process for exact match counts
        allids = sorted_hits[:, 0]
        alltimes = sorted_hits[:, 1]
        allhashes = sorted_hits[:, 2]
        # allotimes = sorted_hits[:, 3]
        # Allocate enough space initially for 4 modes per hit
        maxnresults = len(ids) * 4
        results = np.zeros((maxnresults, 7), np.int32)
        nresults = 0
        min_time = 0
        max_time = 0
        for urank, (id, rawcount) in enumerate(zip(ids, rawcounts)):
            modes, counts = find_modes(alltimes[np.nonzero(allids == id)[0]],
                                       window=self.window,
                                       threshold=self.threshcount)
            for mode in modes:
                matchhashes = self._unique_match_hashes(id, sorted_hits, mode)
                # Now we get the exact count
                filtcount = len(matchhashes)
                if filtcount >= self.threshcount:
                    if nresults == maxnresults:
                        # Extend array
                        maxnresults *= 2
                        results.resize((maxnresults, results.shape[1]))
                    if self.find_time_range:
                        min_time, max_time = self._calculate_time_ranges(
                                sorted_hits, id, mode)
                    results[nresults, :] = [id, filtcount, mode, rawcount,
                                            urank, min_time, max_time]
                    nresults += 1
        return results[:nresults, :]

    def _approx_match_counts(self, hits, ids, rawcounts):
        """ Quick and slightly inaccurate routine to count time-aligned hits.

        LOCAL MODIFICATION (scan speed). Same rows as
        _approx_match_counts_by_time() below, which is the upstream routine
        and still does the work when the time range is wanted
        (--find-time-range needs the hits in time order). Without it, the
        order of the hits changes nothing: each id's skew histogram is all
        that is read. So, unlike upstream, the hits are not sorted by time
        and copied, and the histogram of an id is not rebuilt by scanning
        every hit for it (twice): one sort of (id, skew) pairs gives the bins
        of every id, and each id the loop reaches is cut out of that. Only hits of the
        ids to check take part. The rows, their order and their values are
        the same.
        Re-apply this if audfprint is ever updated from upstream.

        Args, Returns: see _approx_match_counts_by_time().
        """
        if self.find_time_range:
            return self._approx_match_counts_by_time(hits, ids, rawcounts)
        # LOCAL MODIFICATION (second-best alignment): an eighth column, see
        # below.
        results = np.zeros((len(ids), 8), np.int32)
        if not hits.size:
            # No hits found, return empty results
            return results
        return self._count_alignments(hits[:, 0].astype(np.int64),
                                      hits[:, 1].astype(np.int64),
                                      ids, rawcounts)

    def _count_alignments(self, allids, alltimes, ids, rawcounts):
        """ The rows of _approx_match_counts() from each hit's id and skew,
            two int64 arrays (alltimes is changed). """
        results = np.zeros((len(ids), 8), np.int32)
        if not len(allids):
            return results
        # Make sure every value in alltimes is >=0 for bincount
        mintime = np.amin(alltimes)
        alltimes -= mintime
        span = int(alltimes.max()) + 1
        ids_to_check = np.asarray(ids).astype(np.int64)
        # LOCAL MODIFICATION (match speed): nearly every id is there by
        # chance, a hit or two at each skew. Sorting all their (id, skew) pairs
        # to see that was most of the time a query took. So the pairs are
        # first counted in a small table many pairs share a place in: where a
        # place holds threshcount hits or fewer, so does each pair in it, and
        # no id needs those. The pairs that are left, a few in a hundred, are
        # counted exactly, and only the ids with a bin over the threshold
        # have all their hits sorted below. The rows are the same.
        pairs = allids * span
        pairs += alltimes
        places = (1 << max(12, min(22, len(pairs).bit_length() - 1))) - 1
        place = pairs & places
        crowded = np.bincount(place, minlength=places + 1) > self.threshcount
        left = pairs[crowded[place]]
        # An id whose fullest (id, skew) bin holds threshcount hits or fewer
        # leaves the loop on its first check without a row: keep_local_maxes()
        # never raises a bin.
        has_bin_over_threshold = np.zeros(
            int(max(allids.max(), ids_to_check.max() if len(ids_to_check) else 0, 0)) + 1, bool)
        if len(left):
            left, left_counts = _count_sorted(left)
            has_bin_over_threshold[left[left_counts > self.threshcount] // span] = True
        # Hits of the ids that get a histogram; no other id is looked at.
        wanted = np.zeros(len(has_bin_over_threshold), bool)
        wanted[ids_to_check[ids_to_check >= 0]] = True
        wanted &= has_bin_over_threshold
        if not wanted.any():
            return results[:0, :]
        # Each distinct (id, skew) pair once, with how many hits fell on it:
        # what np.unique(..., return_counts=True) returns.
        idskew, idskew_counts = _count_sorted(pairs[wanted[allids]])
        nresults = 0
        min_time = 0
        max_time = 0
        for urank in np.flatnonzero(has_bin_over_threshold[np.maximum(ids_to_check, 0)]
                                    & (ids_to_check >= 0)).tolist():
            id = int(ids_to_check[urank])
            rawcount = rawcounts[urank]
            # This id's skew histogram, as np.bincount() of its hits' skews
            # gives it: one bin per skew from 0 to its largest.
            low = np.searchsorted(idskew, id * span)
            high = np.searchsorted(idskew, (id + 1) * span)
            skews = idskew[low:high] - id * span
            bincounts = np.zeros(int(skews[-1]) + 1, np.intp)
            bincounts[skews] = idskew_counts[low:high]
            still_looking = True
            # Only consider legit local maxima in bincounts.
            filtered_bincounts = keep_local_maxes(bincounts)
            found_this_id = 0
            # LOCAL MODIFICATION (second-best alignment): each row also gets
            # the hashes of the id's strongest other alignment, the largest
            # window sum centred more than 2 * window + 2 skews from the
            # row's mode, so the two windows share no skew and two skews lie
            # between them. before[i] is the largest window sum centred at i
            # or earlier, after[i] the largest centred at i or later. Re-apply
            # this if audfprint is ever updated from upstream.
            sums = window_sums(bincounts, self.window)
            before = np.maximum.accumulate(sums)
            after = np.maximum.accumulate(sums[::-1])[::-1]
            clear = 2 * self.window + 2
            while still_looking:
                mode = np.argmax(filtered_bincounts)
                if filtered_bincounts[mode] <= self.threshcount:
                    # Too few - skip to the next id
                    still_looking = False
                    continue
                count = np.sum(bincounts[max(0, mode - self.window):
                                         (mode + self.window + 1)])
                second = max(
                    before[mode - clear - 1] if mode > clear else 0,
                    after[mode + clear + 1] if mode + clear + 1 < len(sums) else 0)
                results[nresults, :] = [id, count, mode + mintime, rawcount,
                                        urank, min_time, max_time, second]
                nresults += 1
                if nresults >= results.shape[0]:
                    results = np.vstack([results, np.zeros(results.shape,
                                                           np.int32)])
                # Clear this hit to find next largest.
                filtered_bincounts[max(0, mode - self.window):
                                   (mode + self.window + 1)] = 0
                found_this_id += 1
                if found_this_id > self.max_alignments_per_id:
                    still_looking = False
        return results[:nresults, :]

    def _approx_match_counts_by_time(self, hits, ids, rawcounts):
        """ Quick and slightly inaccurate routine to count time-aligned hits.

        Only considers largest mode for reference ID match.

        Args:
          hits: np.array of hash matches, each row consists of
            <track_id, skew_time, hash, orig_time>.
          ids: list of the IDs to check, based on raw match count.
          rawcounts: list giving the actual raw counts for each id to try.

        Returns:
            Rows of [id, filt_count, time_skew, raw_count, orig_rank,
            min_time, max_time].
            Ids occur in the same order as the input list, but ordering
            of (potentially multiple) hits within each track may not be
            sorted (they are sorted by the largest single count value, not
            the total count integrated over -window:+window bins).
        """
        # In fact, the counts should be the same as exact_match_counts
        # *but* some matches may be pruned because we don't bother to
        # apply the window (allowable drift in time alignment) unless
        # there are more than threshcount matches at the single best time skew.
        # Note: now we allow multiple matches per ID, this may need to grow
        # so it can grow inside the loop.
        results = np.zeros((len(ids), 7), np.int32)
        if not hits.size:
            # No hits found, return empty results
            return results
        # Sort hits into time_in_original order - needed for _calc_time_range
        sorted_hits = hits[hits[:, 3].argsort()]
        allids = sorted_hits[:, 0].astype(int)
        alltimes = sorted_hits[:, 1].astype(int)
        # Make sure every value in alltimes is >=0 for bincount
        mintime = np.amin(alltimes)
        alltimes -= mintime
        # LOCAL MODIFICATION (not upstream audfprint): skip ids that cannot
        # produce a row. The loop below rebuilds one id's skew histogram per
        # pass over every hit, for up to --search-depth (10000) ids, and an id
        # whose fullest (id, skew) bin holds threshcount hits or fewer leaves
        # it on the first check without a row: keep_local_maxes() never raises
        # a bin. Finding those ids with one sort over all hits gives the same
        # rows in the same order, in a fraction of the time on a table of
        # many short tracks.
        # Re-apply this if audfprint is ever updated from upstream.
        span = int(alltimes.max()) + 1
        idskew, idskew_counts = np.unique(allids.astype(np.int64) * span + alltimes,
                                          return_counts=True)
        ids_with_a_bin_over_threshold = set(
            (idskew[idskew_counts > self.threshcount] // span).tolist())
        nresults = 0
        min_time = 0
        max_time = 0
        for urank, (id, rawcount) in enumerate(zip(ids, rawcounts)):
            # Make sure id is an int64 before shifting it up.
            id = int(id)
            if id not in ids_with_a_bin_over_threshold:
                continue
            # Select the subrange of bincounts corresponding to this id
            bincounts = np.bincount(alltimes[allids == id])
            still_looking = True
            # Only consider legit local maxima in bincounts.
            filtered_bincounts = keep_local_maxes(bincounts)
            found_this_id = 0
            while still_looking:
                mode = np.argmax(filtered_bincounts)
                if filtered_bincounts[mode] <= self.threshcount:
                    # Too few - skip to the next id
                    still_looking = False
                    continue
                count = np.sum(bincounts[max(0, mode - self.window):
                                         (mode + self.window + 1)])
                if self.find_time_range:
                    min_time, max_time = self._calculate_time_ranges(
                            sorted_hits, id, mode + mintime)
                results[nresults, :] = [id, count, mode + mintime, rawcount,
                                        urank, min_time, max_time]
                nresults += 1
                if nresults >= results.shape[0]:
                    results = np.vstack([results, np.zeros(results.shape,
                                                           np.int32)])
                # Clear this hit to find next largest.
                filtered_bincounts[max(0, mode - self.window):
                                   (mode + self.window + 1)] = 0
                found_this_id += 1
                if found_this_id > self.max_alignments_per_id:
                    still_looking = False
        return results[:nresults, :]

    def match_hashes(self, ht, hashes, hashesfor=None):
        """ Match audio against fingerprint hash table.
            Return top N matches as (id, filteredmatches, timoffs, rawmatches,
            origrank, mintime, maxtime)
            If hashesfor specified, return the actual matching hashes for that
            hit (0=top hit).
        """
        # find the implicated id, time pairs from hash table
        # log("nhashes=%d" % np.shape(hashes)[0])
        if self.exact_count or self.find_time_range or hashesfor is not None:
            hits = ht.get_hits(hashes)

            bestids, rawcounts = self._best_count_ids(hits, ht)

            # log("len(rawcounts)=%d max(rawcounts)=%d" %
            #    (len(rawcounts), max(rawcounts)))
            if not self.exact_count:
                results = self._approx_match_counts(hits, bestids, rawcounts)
            else:
                results = self._exact_match_counts(hits, bestids, rawcounts,
                                                   hashesfor)
        else:
            # LOCAL MODIFICATION (match speed): the default counting reads
            # nothing but each hit's id and skew, so only those are made.
            allids, allskews = ht.get_id_skews(hashes)
            bestids, rawcounts = self._best_counts(allids, ht)
            results = self._count_alignments(allids, allskews, bestids,
                                             rawcounts)
        # Sort results by filtered count, descending
        results = results[(-results[:, 1]).argsort(),]
        # Where was our best hit in the unfiltered count ranking?
        # (4th column is rank in original list; look at top hit)
        # if np.shape(results)[0] > 0:
        #    bestpos = results[0, 4]
        #    print "bestpos =", bestpos
        # Could use to collect stats on best search-depth to use...

        # Now strip the final column (original raw-count-based rank)
        # results = results[:, :4]

        if hashesfor is None:
            return results
        else:
            id = results[hashesfor, 0]
            mode = results[hashesfor, 2]
            hashesforhashes = self._unique_match_hashes(id, hits, mode)
            return results, hashesforhashes

    def match_file(self, analyzer, ht, filename, number=None):
        """ Read in an audio file, calculate its landmarks, query against
            hash table.  Return top N matches as (id, filterdmatchcount,
            timeoffs, rawmatchcount), also length of input file in sec,
            and count of raw query hashes extracted
        """
        q_hashes = analyzer.wavfile2hashes(filename)
        # Fake durations as largest hash time
        if len(q_hashes) == 0:
            durd = 0.0
        else:
            durd = analyzer.n_hop * q_hashes[-1][0] / analyzer.target_sr
        if self.verbose:
            if number is not None:
                numberstring = "#%d" % number
            else:
                numberstring = ""
            print(time.ctime(), wzs_i18n.t('py_analyzed', 'Analyzed {number} {file} of {seconds} s to {count} hashes',
                                           number=numberstring, file=filename,
                                           seconds='%.3f' % durd, count=len(q_hashes)))
        # Run query
        rslts = self.match_hashes(ht, q_hashes)
        # Post filtering
        if self.sort_by_time:
            rslts = rslts[(-rslts[:, 2]).argsort(), :]
        return rslts[:self.max_returns, :], durd, len(q_hashes)

    def file_match_to_msgs(self, analyzer, ht, qry, number=None):
        """ Perform a match on a single input file, return list
            of message strings """
        rslts, dur, nhash = self.match_file(analyzer, ht, qry, number)
        t_hop = analyzer.n_hop / analyzer.target_sr
        if self.verbose:
            qrymsg = qry + (' %.1f ' % dur) + "sec " + str(nhash) + " raw hashes"
        else:
            qrymsg = qry

        msgrslt = []
        if len(rslts) == 0:
            # No matches returned at all
            nhashaligned = 0
            if self.verbose:
                msgrslt.append("NOMATCH " + qrymsg)
            else:
                msgrslt.append(qrymsg + "\t")
        else:
            for row in rslts:
                (tophitid, nhashaligned, aligntime, nhashraw, rank,
                 min_time, max_time) = row[:7]
                # figure the number of raw and aligned matches for top hit
                if self.verbose:
                    match_result = {
                        "input_file": qry,
                        "matched_file": ht.names[tophitid],
                        "match_time": f"{float(aligntime * t_hop):.2f}s",
                        "common_hashes": int(nhashaligned),
                        "total_hashes": int(nhashraw),
                        "rank_position": f"#{int(rank)}"
                    }
                    # LOCAL MODIFICATION (second-best alignment), see
                    # _approx_match_counts().
                    if len(row) >= 8:
                        match_result["second_hashes"] = int(row[7])
                    msgrslt.append(json.dumps(match_result, ensure_ascii=False))
                else:
                    msgrslt.append(qrymsg + "\t" + ht.names[tophitid])
                if self.illustrate:
                    self.illustrate_match(analyzer, ht, qry)
        return msgrslt

    def illustrate_match(self, analyzer, ht, filename):
        """ Show the query fingerprints and the matching ones
            plotted over a spectrogram """
        import librosa.display
        import matplotlib.pyplot as plt
        import scipy.signal
        # Make the spectrogram
        # d, sr = librosa.load(filename, sr=analyzer.target_sr)
        d, sr = audio_read.audio_read(filename, sr=analyzer.target_sr, channels=1)
        sgram = np.abs(stft.stft(d, n_fft=analyzer.n_fft,
                                 hop_length=analyzer.n_hop,
                                 window=np.hanning(analyzer.n_fft + 2)[1:-1]))
        sgram = 20.0 * np.log10(np.maximum(sgram, np.max(sgram) / 1e6))
        sgram = sgram - np.mean(sgram)
        # High-pass filter onset emphasis
        # [:-1,] discards top bin (nyquist) of sgram so bins fit in 8 bits
        # spectrogram enhancement
        if self.illustrate_hpf:
            HPF_POLE = 0.98
            sgram = np.array([scipy.signal.lfilter([1, -1],
                                                   [1, -HPF_POLE], s_row)
                              for s_row in sgram])[:-1, ]
        sgram = sgram - np.max(sgram)
        librosa.display.specshow(sgram, sr=sr, hop_length=analyzer.n_hop,
                                 y_axis='linear', x_axis='time',
                                 cmap='gray_r', vmin=-80.0, vmax=0)
        # Do the match?
        q_hashes = analyzer.wavfile2hashes(filename)
        # Run query, get back the hashes for match zero
        results, matchhashes = self.match_hashes(ht, q_hashes, hashesfor=0)
        if self.sort_by_time:
            results = sorted(results, key=lambda x: -x[2])
        # Convert the hashes to landmarks
        lms = audfprint_analyze.hashes2landmarks(q_hashes)
        mlms = audfprint_analyze.hashes2landmarks(matchhashes)
        # Overplot on the spectrogram
        time_scale = analyzer.n_hop / float(sr)
        freq_scale = float(sr)/analyzer.n_fft
        plt.plot(time_scale * np.array([[x[0], x[0] + x[3]] for x in lms]).T,
                 freq_scale * np.array([[x[1], x[2]] for x in lms]).T,
                 '.-g')
        plt.plot(time_scale * np.array([[x[0], x[0] + x[3]] for x in mlms]).T,
                 freq_scale * np.array([[x[1], x[2]] for x in mlms]).T,
                 '.-r')
        # Add title
        plt.title(filename + " : Matched as " + ht.names[results[0][0]]
                  + (" with %d of %d hashes" % (len(matchhashes),
                                                len(q_hashes))))
        # Display
        plt.show()
        # Return
        return results
