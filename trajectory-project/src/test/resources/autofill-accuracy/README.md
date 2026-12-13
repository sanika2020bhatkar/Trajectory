# Auto-fill accuracy test set (NFR-15)

Made-up job postings written in the formats real sites use: HTML pages (with and without JobPosting data)
and text as copied from LinkedIn, Naukri, Indeed, Internshala and messages. The companies are invented.

`answers.json` is the answer key. For every posting, `AutofillAccuracyTest` runs Auto-fill and checks:

- A field Auto-fill leaves blank is allowed.
- A field Auto-fill fills must equal the answer key. A field whose answer is `null` must stay blank.
- An answer can be a list when more than one value is right (`["Mumbai, Maharashtra", "Mumbai"]`).
- `descriptionStarts`, when given, is how the cleaned description must begin.
- Across the whole set, at least 75% of the answers must be found (so "always blank" can't pass).

To add a real posting that went wrong: save the page (Ctrl+S, "Webpage, HTML only") or the copied text here,
replace any personal details, and add an entry to `answers.json` with what the form should say
(`url` is needed for HTML files; `.txt` files are sent as pasted text).

Run it on its own and read the table it prints:

```
.\mvnw test -Dtest=AutofillAccuracyTest
```

