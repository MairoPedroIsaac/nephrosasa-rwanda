import asyncio
import httpx
import time
import statistics
import logging
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

BASE_URL = "http://127.0.0.1:8000/api"
LOGIN_URL = f"{BASE_URL}/auth/login/"
VITALS_URL = f"{BASE_URL}/vitals/log/"
BACKEND_DIR = Path(__file__).resolve().parent.parent / "backend"

sys.path.insert(0, str(BACKEND_DIR))
from config.database_guard import LOCAL_HOSTS, is_local_database


def read_env_file(path):
    """Read KEY=value lines from an env file. Returns an empty dict if there is none."""
    values = {}
    if path.exists():
        for line in path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.removeprefix("export ").split("=", 1)
                values[key.strip()] = value.strip().strip("\"'")
    return values


def check_safe_to_run(base_url, settings):
    """This test saves invented readings, so it may only ever reach a local server and database."""
    if (urlsplit(base_url).hostname or "") not in LOCAL_HOSTS:
        raise SystemExit("Refusing to run: the load test only works against a server on this computer.")
    database_url = settings.get("DATABASE_URL") or "sqlite:///db.sqlite3"
    if not is_local_database(database_url):
        raise SystemExit("Refusing to run: DATABASE_URL points to a remote database. Use a local one, see backend/.env.example.")
    if not settings.get("LOAD_TEST_EMAIL") or not settings.get("LOAD_TEST_PASSWORD"):
        raise SystemExit("Set LOAD_TEST_EMAIL and LOAD_TEST_PASSWORD in backend/.env to a local test patient.")

SAMPLE_PAYLOAD = {
    "systolic_bp": 120,
    "diastolic_bp": 80,
    "blood_sugar": 90,
    "hba1c": 5.5,
    "creatinine": 1.0,
    "gfr": 90.0,
    "bun": 15.0
}

async def get_auth_token(settings):
    async with httpx.AsyncClient() as client:
        response = await client.post(LOGIN_URL, json={"email": settings["LOAD_TEST_EMAIL"], "password": settings["LOAD_TEST_PASSWORD"]})
        if response.status_code == 200:
            return response.json().get("access")
        else:
            logging.error(f"Failed to authenticate. Status: {response.status_code}, Response: {response.text}")
            raise Exception("Authentication failed")

async def send_request(client, token):
    headers = {"Authorization": f"Bearer {token}"}
    start_time = time.perf_counter()
    response = await client.post(VITALS_URL, json=SAMPLE_PAYLOAD, headers=headers)
    end_time = time.perf_counter()
    return response.status_code, end_time - start_time

async def run_batch(token, num_requests):
    async with httpx.AsyncClient(timeout=30.0) as client:
        tasks = [send_request(client, token) for _ in range(num_requests)]
        batch_start_time = time.perf_counter()
        results = await asyncio.gather(*tasks)
        batch_end_time = time.perf_counter()
        
    return results, batch_end_time - batch_start_time

async def main():
    settings = {**read_env_file(BACKEND_DIR / ".env"), **os.environ}
    check_safe_to_run(BASE_URL, settings)
    try:
        logging.info("Obtaining JWT token...")
        token = await get_auth_token(settings)
        logging.info("Token obtained successfully.")
    except Exception as e:
        logging.error(f"Exiting due to authentication error: {e}")
        return

    batches = [10, 25, 50]
    
    print("\n" + "="*75)
    print("LOAD TEST SUMMARY")
    print("="*75)
    print(f"{'Concurrent Reqs':<18} | {'Avg Time (s)':<12} | {'p95 Time (s)':<12} | {'Error Rate':<12} | {'Total Time (s)'}")
    print("-" * 75)
    
    for batch_size in batches:
        logging.info(f"Running batch of {batch_size} concurrent requests...")
        results, batch_duration = await run_batch(token, batch_size)
        
        times = [t for status, t in results]
        errors = [status for status, t in results if not (200 <= status < 300)]
        
        avg_time = statistics.mean(times) if times else 0
        p95_time = statistics.quantiles(times, n=20)[18] if len(times) > 1 else times[0]
        error_rate = (len(errors) / batch_size) * 100
        
        print(f"{batch_size:<18} | {avg_time:<12.4f} | {p95_time:<12.4f} | {error_rate:>9.1f}%   | {batch_duration:.4f}")
        
        # Small sleep between batches to let the server recover
        await asyncio.sleep(2)

    print("=" * 75 + "\n")

if __name__ == "__main__":
    asyncio.run(main())
