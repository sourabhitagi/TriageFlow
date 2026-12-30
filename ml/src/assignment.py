"""Developer assignment + severity impact safety check.

Assignment is a decision rule on top of the ML output (not ML itself):
module experts first, then the developer with the least open workload.
"""

DEVELOPERS = [
    {"name": "Ananya Rao", "team": "Identity Team",
     "expertise": ["Authentication", "API / Backend"], "open_bugs": 3},
    {"name": "Rohit Shetty", "team": "Payments Team",
     "expertise": ["Payment", "Database"], "open_bugs": 2},
    {"name": "Priya Nair", "team": "Platform Team",
     "expertise": ["Database", "API / Backend"], "open_bugs": 4},
    {"name": "Karan Mehta", "team": "Web Team",
     "expertise": ["User Interface", "Notifications"], "open_bugs": 1},
    {"name": "Sneha Kulkarni", "team": "Backend Team",
     "expertise": ["API / Backend", "Authentication"], "open_bugs": 2},
    {"name": "Arjun Patil", "team": "Engagement Team",
     "expertise": ["Notifications", "User Interface"], "open_bugs": 3},
    {"name": "Divya Iyer", "team": "Payments Team",
     "expertise": ["Payment", "Authentication"], "open_bugs": 5},
    {"name": "Vikram Joshi", "team": "Web Team",
     "expertise": ["User Interface", "API / Backend"], "open_bugs": 4},
]

SLA_HOURS = {"Critical": 4, "High": 24, "Medium": 72, "Low": 168}

# (phrase, points, human-readable reason)
IMPACT_SIGNALS = [
    ("data loss", 35, "possible data loss"),
    ("security breach", 40, "security issue"),
    ("hacked", 40, "security issue"),
    ("money deducted", 35, "money was deducted"),
    ("deducted", 25, "money was deducted"),
    ("charged twice", 35, "user charged twice"),
    ("production down", 40, "production is down"),
    ("crashes", 25, "crash reported"),
    ("crash", 25, "crash reported"),
    ("cannot login", 30, "users cannot log in"),
    ("can't login", 30, "users cannot log in"),
    ("unable to login", 30, "users cannot log in"),
    ("all users", 25, "affects all users"),
    ("every user", 25, "affects all users"),
    ("everyone", 20, "affects many users"),
    ("payment failed", 25, "payment is failing"),
    ("order not confirmed", 20, "order not confirmed after payment"),
    ("not working", 15, "feature not working"),
    ("broken", 15, "feature broken"),
    ("blank screen", 20, "blank screen"),
    ("500 error", 20, "server 500 error"),
    ("timeout", 15, "requests timing out"),
    ("very slow", 12, "very slow performance"),
    ("slow", 8, "slow performance"),
    ("wrong amount", 20, "wrong amount shown/charged"),
    ("otp not", 20, "OTP not arriving/working"),
    ("overlap", 6, "layout overlap"),
    ("alignment", 4, "alignment issue"),
    ("colour", 3, "cosmetic colour issue"),
    ("color", 3, "cosmetic colour issue"),
    ("spelling", 2, "spelling/cosmetic issue"),
    ("typo", 2, "spelling/cosmetic issue"),
]


def impact_score(text: str) -> dict:
    """Score business impact from signal phrases in the report."""
    lowered = " " + text.lower() + " "
    points, reasons, seen = 10, [], set()
    for phrase, pts, reason in IMPACT_SIGNALS:
        if phrase in lowered and reason not in seen:
            points += pts
            reasons.append(reason)
            seen.add(reason)
    if "workaround" in lowered or "sometimes" in lowered:
        points -= 8
        reasons.append("workaround / intermittent, so lower urgency")
    points = max(2, min(100, points))
    level = ("Critical" if points >= 70 else "High" if points >= 45
             else "Medium" if points >= 25 else "Low")
    return {"score": points, "level": level,
            "reasons": reasons or ["no strong impact signals found"]}


def final_severity(ml_severity: str, impact: dict) -> str:
    """ML prediction, with a safety check so critical bugs are never
    under-rated and cosmetic bugs are never over-rated."""
    rank = {"Low": 0, "Medium": 1, "High": 2, "Critical": 3}
    if impact["score"] >= 70:
        return "Critical"
    if impact["score"] >= 45:
        return max(ml_severity, impact["level"], key=rank.get)
    if impact["score"] < 20 and rank[ml_severity] > 1:
        return "Medium"
    return ml_severity


def assign_developer(module: str, severity: str, developers=None) -> dict:
    devs = developers or DEVELOPERS
    candidates = []
    for dev in devs:
        if module in dev["expertise"]:
            rank = dev["expertise"].index(module)  # 0 = primary expert
            score = (2 - rank) * 10 - dev["open_bugs"] * 2
            if severity in ("Critical", "High") and rank == 0:
                score += 5
            candidates.append((score, dev, rank))
    if not candidates:
        dev = min(devs, key=lambda d: d["open_bugs"])
        return {**dev, "reason": "least loaded developer (no module expert free)"}
    candidates.sort(key=lambda c: c[0], reverse=True)
    _, dev, rank = candidates[0]
    kind = "primary expert" if rank == 0 else "cross-trained"
    return {**dev, "reason": f"{kind} for {module}, "
                             f"currently has {dev['open_bugs']} open bugs"}
