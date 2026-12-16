"""Run: python -m integrations.fred.test_connection"""

from integrations.fred.connector import check

if __name__ == "__main__":
    print(check().line())
