"""Run: python -m integrations.gdelt.test_connection"""

from integrations.gdelt.connector import check

if __name__ == "__main__":
    print(check().line())
