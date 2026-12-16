"""Run: python -m integrations.bls.test_connection"""

from integrations.bls.connector import check

if __name__ == "__main__":
    print(check().line())
