# Masail Search

Apna masla likhein, Ayatullah Sistani ki *Islamic Laws* se ruling number ke saath jawab.

- Data: https://www.sistani.org/english/book/48/ (English) aur https://www.sistani.org/urdu/book/61/ (Urdu) — dono se ruling number ke hisaab se joda gaya.
- 2790 rulings searchable; 116 common masail ke seedhe jawab (`data/curated.json`).
- Videos: https://www.youtube.com/@ahkamseekho se topic match.
- Static site: koi framework nahi, koi database nahi. `index.json` search index hai, `sections/*.json` me pura text (on demand load hota hai).

## Build (content update)

```
python3 scrape.py        # sistani.org book 48 pages
python3 parse.py         # rulings.json
python3 scrape_urdu.py   # urdu book 61 pages
python3 build_data.py    # sections + joined.json
python3 build_index.py   # index.json
```

Note: `raw_pages.json`, `urdu_pages.json`, `joined.json` repo me nahi hain (bade hain) — scrape scripts se dobara ban jate hain.
