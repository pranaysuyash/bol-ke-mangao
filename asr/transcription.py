import sqlite3


def reserve_cloud_call(path, max_calls, budget, cost):
    """Reserve in integer microdollars before sending any audio."""
    if min(max_calls, budget, cost) <= 0 or cost > budget:
        return False
    try:
        with sqlite3.connect(path, isolation_level=None) as db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("CREATE TABLE IF NOT EXISTS reservations (cost INTEGER NOT NULL)")
            calls, spent = db.execute(
                "SELECT COUNT(*), COALESCE(SUM(cost), 0) FROM reservations"
            ).fetchone()
            allowed = calls < max_calls and cost <= budget - spent
            if allowed:
                db.execute("INSERT INTO reservations VALUES (?)", (cost,))
            db.commit()
            return allowed
    except sqlite3.Error:
        return False


def transcribe_with_fallback(local, cloud=None, reserve=lambda: False):
    text = local().strip()
    if text:
        return {'text': text, 'provider': 'local', 'requires_confirmation': True}
    if cloud is None or not reserve():
        return None
    text = cloud().strip()
    if text:
        return {'text': text, 'provider': 'openai', 'requires_confirmation': True,
                'fallback_reason': 'local_empty'}
    return None
