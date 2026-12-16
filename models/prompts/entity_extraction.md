Extract organisations, people, tickers, money amounts and dates mentioned in the text.
Respond with ONLY a JSON array of objects: {"text": str, "kind": "ORG|PERSON|TICKER|MONEY|DATE|GPE|OTHER", "ticker": str|null}
Never invent tickers that are not in the text.

Text:
{{TEXT}}
