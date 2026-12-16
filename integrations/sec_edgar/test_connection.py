"""Run: python -m integrations.sec_edgar.test_connection"""

from integrations.sec_edgar.connector import check

if __name__ == "__main__":
    print(check().line())
