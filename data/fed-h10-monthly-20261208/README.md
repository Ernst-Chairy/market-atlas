# Federal Reserve H.10 monthly trade-weighted dollar indexes

Six monthly tables from the Federal Reserve Board's H.10 release, all stamped **December 8, 2026**. Retrieved January 2, 2027 (Beijing time). The fixed extract has 251 consecutive common observation months from January 2006 to November 2026, 1,506 positive, complete source values; December 2026 is absent. It contains neither estimates nor interpolated months. The source publication date, observation month, and retrieval date are distinct.

| Exact CSV column | Official table | SHA-256 of captured HTML |
|---|---|---|
| broad_nominal | [Broad nominal](https://www.federalreserve.gov/releases/h10/summary/jrxwtfb_nm.htm) | `d6502611333451966eb5410cdfb8f48014f98a1862280978a03785ef24fc4be1` |
| afe_nominal | [Advanced foreign economies nominal](https://www.federalreserve.gov/releases/h10/summary/jrxwtfn_nm.htm) | `57185e0e4ff5a64597f9e6b4de719b54a25d05db4db43d4ae8bcf96e11fc8cfc` |
| eme_nominal | [Emerging market economies nominal](https://www.federalreserve.gov/releases/h10/summary/jrxwtfo_nm.htm) | `73f5617b3f3a50765a1a63c56194d3ebba5bf71d2bc5309d3cb521ee7df28b6e` |
| broad_real | [Broad real](https://www.federalreserve.gov/releases/h10/summary/jrxwtfbc_nm.htm) | `38edc2b436b71ee2ddb8ce1da317e158ce40c60fb0a82a7161b6b02822d8c81e` |
| afe_real | [Advanced foreign economies real](https://www.federalreserve.gov/releases/h10/summary/jrxwtfnc_nm.htm) | `6066896e4e766e1dd4fa36b32ecaac39b558f237e46d69783aa5c8b4f017e853` |
| eme_real | [Emerging market economies real](https://www.federalreserve.gov/releases/h10/summary/jrxwtfoc_nm.htm) | `afd402206cdc6d4ba51b75ecbb6e5bc6b3690754ad4e4969b9bdf19a5bf098cb` |

Each column is an original published index level, January 2006 = 100, to four decimal places. The modern series uses a trade-weighting method covering goods and services rather than the old goods-only indexes. The real series adjusts using consumer price indices. AFE and EME cover subsets of the broad index, not equally-weighted constituents; the broad index is not their arithmetic mean. The Board periodically updates weights and may revise historical figures.

Primary [index definitions](https://www.federalreserve.gov/releases/H10/summary/default.htm), [technical FAQ](https://www.federalreserve.gov/releases/h10/h10_technical_qa.htm), [currency weights](https://www.federalreserve.gov/releases/h10/weights/default.htm), and [method revision](https://www.federalreserve.gov/econres/notes/feds-notes/revisions-to-the-federal-reserve-dollar-indexes-20190115.html).

The downloaded `six-monthly-indices.csv` SHA-256 is `27548f3ecd23288d4e7c248b81d9138b3407d63553ae014cdeef73006e54a844`. CSV has CRLF line endings; its public copy is byte-identical.

Run `python scripts/build_dollar_monthly.py --check` to reproduce the public module/CSV. For source reconciliation, save the six same-vintage HTML files under their mnemonic names (e.g. `jrxwtfb_nm.html`) and use `python scripts/build_dollar_monthly.py --source-dir PATH --check`; the tool rejects newer/altered tables and compares the generated CSV byte-for-byte. The public pages may update; do not treat the links as immutable vintages. This project computes only rebased series (100 × I(t)/I(base)) and cumulative change percentages (100 × (I(t)/I(base) − 1)). Neither pairwise gap nor index level is a direct inflation statistic, return, bilateral exchange quote, causal decomposition, or forecast.

Source values: Board of Governors of the Federal Reserve System. Market Atlas provides the extract, calculations and illustrations, not live market quotes or investment advice.
