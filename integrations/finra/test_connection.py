"""Run: python -m integrations.finra.test_connection"""

from integrations.finra.connector import check

if __name__ == "__main__":
    print(check().line())
