#!/usr/bin/env python3
"""部署前检查数据格式。

错误会中止部署，提醒只打印。本地也可以运行：python .github/scripts/check-data.py
"""
import json
import os
import sys
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

DATA = Path(__file__).resolve().parents[2] / "pages/lingguang/apps.json"
CATEGORY_FIELDS = {"title": str, "class": str, "apps": list, "remark": str}
APP_FIELDS = {
    "name": str, "author": str, "url": str, "star": bool,
    "note": str, "expires": str, "hidden": bool, "remark": str,
}

errors, warnings = [], []


def check_fields(where, item, fields, required):
    """检查必填字段、字段名和类型，返回是否全部正确"""
    if not isinstance(item, dict):
        errors.append(f"{where}：应为 {{...}} 格式")
        return False
    found = [f"缺少 {key}" for key in required if item.get(key) in (None, "")]
    found += [f"未知字段 {key}" for key in item if key not in fields]
    found += [f"{key} 类型不对" for key, kind in fields.items()
              if key in item and not isinstance(item[key], kind)]
    errors.extend(f"{where}：{problem}" for problem in found)
    return not found


def parse_date(text):
    try:
        day = date.fromisoformat(text)
    except ValueError:
        return None
    return day if day.isoformat() == text else None


def finish():
    for message in warnings:
        print(f"::warning::{message}")
    for message in errors:
        print(f"::error::{message}")
    sys.exit(1 if errors else 0)


sys.stdout.reconfigure(encoding="utf-8")
try:
    categories = json.loads(DATA.read_text(encoding="utf-8-sig"))
except json.JSONDecodeError as error:
    errors.append(f"apps.json 第 {error.lineno} 行附近格式错误，请检查这一行和上一行的逗号、引号（{error.msg}）")
    finish()

if not isinstance(categories, list):
    errors.append("apps.json 最外层应为 [...] 格式")
    finish()

today = datetime.now(timezone(timedelta(hours=8))).date()
names_by_url = defaultdict(list)
expired, expiring = 0, []

for index, category in enumerate(categories, 1):
    title = category.get("title") if isinstance(category, dict) else None
    title = title or f"第 {index} 个分类"
    if not check_fields(title, category, CATEGORY_FIELDS, ("title", "class", "apps")):
        continue

    for number, app in enumerate(category["apps"], 1):
        name = app.get("name") if isinstance(app, dict) else None
        where = f"{title} {name or f'第 {number} 个应用'}"
        if not check_fields(where, app, APP_FIELDS, ("name", "author", "url")):
            continue
        if not app["url"].startswith(("https://", "http://")):
            errors.append(f"{where}：url 应以 https:// 开头")

        expires = parse_date(app["expires"]) if "expires" in app else None
        if "expires" in app and not expires:
            errors.append(f"{where}：expires 应为 2027-01-06 这样的日期")
        if app.get("hidden"):
            continue

        names_by_url[app["url"]].append(name)
        if expires and expires <= today:
            expired += 1
        elif expires and expires <= today + timedelta(days=30):
            expiring.append((expires, name))
        elif "expires" not in app and "lingguang.com/share/" in app["url"]:
            warnings.append(f"{where}：分享链接没有填写 expires，到期后不会显示“已过期”")

for names in names_by_url.values():
    if len(names) > 1:
        errors.append(f"链接重复：{'、'.join(names)}")

if not errors:
    print("数据格式正确")
if not os.getenv("CI"):  # 以下供本地维护时查看，CI 中不输出
    print(f"共 {len(categories)} 个分类、{sum(map(len, names_by_url.values()))} 个应用，其中 {expired} 个已过期")
    print(f"30 天内到期 {len(expiring)} 个：" + ("、".join(f"{name}({day:%m-%d})" for day, name in sorted(expiring)) or "无"))
finish()
