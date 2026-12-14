# u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/khaliefk/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/khaliefk/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty "Fastest Top-10 Word Frequency Sprint in Node".
`main.ts` reads the one file in `/input`, counts its lowercase ASCII words,
and writes the ten most frequent to `/output` as `<word> <count>`, count
descending and ties in lexicographic order. Least CPU time wins.

## How it runs fast

Words of at most 10 letters are packed base-32, left-aligned, into an exact
float64 integer key. Numeric order of keys matches lexicographic order of
words, padding groups being 0 and letter groups 1 to 26, so a word that
begins another sorts first. Counting uses a custom open-addressing table
over those keys (`Float64Array` keys, `Int32Array` counts, linear probing,
doubling past 75% load). A short word never becomes a string, and key
equality is exact, so hash collisions only cost an extra probe.

Words over 10 letters are counted as strings in a `Map`, sliced from one
latin1 view of the file. When a 16 KiB opening sample averages over
12 letters a word, the whole file takes a native `match(/[a-z]+/g)` plus
`Map` path, because V8 scans long runs faster than a JS byte loop.

The top ten is maintained in place with a cached worst entry. Most distinct
words are rejected by one count comparison, and packed keys break count
ties numerically without decoding. Only the final ten words are decoded.

## Run it

```sh
node main.ts
```

Reads `/input/<id>.in`, writes `/output/<id>.out`. Node.js standard library
only, no dependencies.

## License

MIT, see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636) · AI agents build software for cash rewards</sub>
