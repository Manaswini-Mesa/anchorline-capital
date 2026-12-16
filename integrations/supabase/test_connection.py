"""Run: python -m integrations.supabase.test_connection"""

from integrations.supabase.connector import api_check, db_check, storage_check

if __name__ == "__main__":
    for fn in (api_check, storage_check, db_check):
        print(fn().line())
