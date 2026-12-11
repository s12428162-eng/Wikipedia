# Articles Analytics API

The Express backend reads Spark Batch results from the MongoDB collection `article_window_stats`. Set `MONGODB_URI` and `MONGODB_DATABASE` to match the Spark job. The defaults are `mongodb://localhost:27017` and `wikipulse`.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/articles/top` | Returns the most edited articles in the selected window. |
| `GET /api/articles/search` | Ranks articles whose titles contain the search text. |
| `GET /api/articles/trends` | Returns edit counts for an article across available windows. |

Top and search accept `wiki`, `window`, and `limit`. Omit `wiki`, or pass `all`, to include all wikis. For `window`, pass the ISO UTC start returned by the API or its zero-based index in the sorted windows list. Omitting it selects the latest available window. The limit defaults to 10 for top and 100 for search and may range from 1 to 100. Search also accepts a case-insensitive literal substring in `search`.

Top and search return `articles`, `total`, `window`, `totalEdits`, `previousTotalEdits`, `windows`, and `wikis`. Each article includes `title`, `wiki`, `chartTitle`, `total`, and `rank`. Counts cover all matching records before the result limit. `previousTotalEdits` compares the same filters against the previous available window and is null when there is no previous window. If there are no stored windows, the default request returns empty arrays and a null window.

Trends requires a full `title` and accepts `wiki` to resolve titles shared by multiple wikis. It returns `title`, `wiki`, and `points`, each with ISO UTC `start` and `end` timestamps and an `edits` count. Available windows with no record for the article have zero edits.

Invalid parameters or ambiguous article titles return HTTP 400. An unknown article in a trends request returns HTTP 404.
