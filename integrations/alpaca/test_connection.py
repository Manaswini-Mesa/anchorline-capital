"""Run: python -m integrations.alpaca.test_connection"""

from integrations.alpaca.connector import check

if __name__ == "__main__":
    print(check().line())
