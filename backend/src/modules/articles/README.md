# Articles Analytics API

The Express backend serves all three endpoints under `/api/articles`. Responses use JSON. The development dataset contains seven finalized five-minute windows.

| Method and path | Behavior |
| --- | --- |
| `GET /api/articles/top` | Ranks articles by the number of edits in the selected window. |
| `GET /api/articles/search` | Finds articles whose titles contain `search` and returns the ranked matches. |
| `GET /api/articles/trends` | Returns the chronological edit counts for one article. |

## Query parameters

| Parameter | Endpoints | Type and default |
| --- | --- | --- |
| `wiki` | All | Optional wiki code, such as `enwiki`. Omit it, pass an empty string, or pass `all` to include all wikis. Provide a wiki code if the same title exists in multiple wikis. |
| `window` | Top, search | Zero-based integer index from `0` to `6`. Defaults to `2`, the 10:05–10:10 window. |
| `limit` | Top, search | Integer from `1` to `100`. Defaults to `10` for top and `100` for search. |
| `search` | Search | Optional title substring. An empty string or an omitted value matches all titles. |
| `title` | Trends | Required full title. |

The API trims text and matches titles, search terms, and wiki codes case-insensitively. An unknown wiki yields an empty ranking or a missing article for trends.

## Ranking response

Top and search use the same HTTP 200 response shape. Results sort by descending edits, then by title when edit counts tie. For example, `GET /api/articles/search?search=python&wiki=enwiki&window=2` returns

```json
{
  "articles": [
    {
      "title": "Python (programming language)",
      "wiki": "enwiki",
      "chartTitle": "Python (programming)",
      "total": 164,
      "rank": 1
    }
  ],
  "total": 1,
  "window": { "index": 2, "start": "10:05", "end": "10:10" },
  "totalEdits": 164,
  "previousTotalEdits": 152
}
```

Each row's `total` is its edit count in the selected window, and `rank` starts at 1. The response's `total` counts all matching articles before applying `limit`. The edit totals also cover all matches before the limit. When a request covers all wikis and titles, edit totals use the dataset's full window counts. `previousTotalEdits` is `null` for window `0`. With no matches, `articles` is empty and the selected window's edit total is zero.

## Trend response

`GET /api/articles/trends?title=Wikipedia&wiki=enwiki` returns HTTP 200 with one entry per available window.

```json
{
  "title": "Wikipedia",
  "wiki": "enwiki",
  "points": [
    { "start": "09:55", "end": "10:00", "edits": 98 },
    { "start": "10:00", "end": "10:05", "edits": 125 },
    { "start": "10:05", "end": "10:10", "edits": 142 },
    { "start": "10:10", "end": "10:15", "edits": 160 },
    { "start": "10:15", "end": "10:20", "edits": 168 },
    { "start": "10:20", "end": "10:25", "edits": 175 },
    { "start": "10:25", "end": "10:30", "edits": 166 }
  ]
}
```

## Errors

Errors use `{ "success": false, "error": "Article not found" }`, with the message determined by the request.

| Status | Cause |
| --- | --- |
| `400` | Invalid or repeated supported query parameter, missing trend title, or a trend title that needs a wiki code. |
| `404` | No article matches the trend title and wiki. |
| `500` | Unexpected server error. |
