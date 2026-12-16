"""Run: python -m integrations.finnhub.test_connection"""

from integrations.finnhub.connector import check

if __name__ == "__main__":
    print(check().line())
