#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""从 TXT 或 YDK 按卡号下载自备图源的卡图。用法见 tools/README.md。"""
from __future__ import annotations

import argparse
import concurrent.futures
import sys
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INPUTS = [ROOT / "engine" / "pool" / name for name in ("青队·废二强化.ydk", "橙队·红莲魔强化.ydk")]
DEFAULT_OUTPUT = ROOT / "assets" / "pics"

IMAGE_KINDS = (
    (b"RIFF", ".webp"),
    (b"\xff\xd8\xff", ".jpg"),
    (b"\x89PNG\r\n\x1a\n", ".png"),
)


def read_ids(paths):
    """读取 TXT、YDK 或文件夹中的这两类文件，按出现顺序去重返回卡号。"""
    files = []
    for path in paths:
        p = Path(path)
        if p.is_dir():
            files.extend(sorted(q for q in p.iterdir() if q.is_file() and q.suffix.lower() in (".txt", ".ydk")))
        elif p.is_file():
            files.append(p)
        else:
            raise SystemExit(f"找不到输入文件: {p}")
    if not files:
        raise SystemExit("没有找到可以读取的 TXT 或 YDK 文件")
    ids, seen = [], set()
    for p in files:
        for lineno, raw in enumerate(p.read_text(encoding="utf-8-sig").splitlines(), 1):
            line = raw.strip()
            if not line or line.startswith(("#", "!")):
                continue
            if not line.isascii() or not line.isdigit() or len(line) > 10 or int(line) == 0:
                print(f"跳过非数字行 {p.name}:{lineno}: {line!r}", file=sys.stderr)
                continue
            line = str(int(line))
            if line not in seen:
                seen.add(line)
                ids.append(line)
    return ids


def sniff_image(data):
    for magic, ext in IMAGE_KINDS:
        if data.startswith(magic) and (ext != ".webp" or data[8:12] == b"WEBP"):
            return ext
    return None


def existing_file(out_dir, card_id):
    for ext in (".webp", ".jpg", ".jpeg", ".png"):
        p = out_dir / f"{card_id}{ext}"
        if p.exists() and p.stat().st_size > 0:
            return p
    return None


def fetch(url, timeout, retries, referer):
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        "Accept": "image/webp,image/*,*/*;q=0.8",
    }
    if referer:
        headers["Referer"] = referer
    last = "未知错误"
    for attempt in range(1, retries + 1):
        try:
            with urlopen(Request(url, headers=headers), timeout=timeout) as res:
                return res.read()
        except HTTPError as e:
            if 400 <= e.code < 500 and e.code not in (408, 429):
                raise RuntimeError(f"HTTP {e.code}") from None
            last = f"HTTP {e.code}"
        except Exception as e:  # 网络/读取异常统一重试
            last = str(e)
        if attempt < retries:
            time.sleep(min(2 ** (attempt - 1), 8))
    raise RuntimeError(f"重试 {retries} 次仍失败: {last}")


def download(card_id, template, out_dir, timeout, retries, referer, force):
    old = existing_file(out_dir, card_id)
    if old and not force:
        return "skip", old
    url = template.replace("{id}", card_id)
    data = fetch(url, timeout, retries, referer)
    if len(data) < 512:
        raise RuntimeError(f"响应过小 ({len(data)} 字节)，可能不是卡图")
    ext = sniff_image(data)
    if ext is None:
        raise RuntimeError("返回的不是图片（可能是错误页）")
    dest = out_dir / f"{card_id}{ext}"
    tmp = dest.with_suffix(dest.suffix + ".part")
    tmp.write_bytes(data)
    tmp.replace(dest)
    return "ok", dest


def main():
    ap = argparse.ArgumentParser(description="按卡号批量下载卡图")
    ap.add_argument("files", nargs="*", help="TXT、YDK 文件或文件夹（默认两套强化预组）")
    ap.add_argument("--url", default="", help="URL 模板，用 {id} 表示卡号")
    ap.add_argument("-o", "--out", default=str(DEFAULT_OUTPUT), help="输出目录")
    ap.add_argument("-j", "--jobs", type=int, default=2, help="并发数，默认 2")
    ap.add_argument("--timeout", type=float, default=20, help="单次请求超时秒数")
    ap.add_argument("--retries", type=int, default=3, help="每个卡号最多尝试次数")
    ap.add_argument("--referer", default="", help="部分站点需要 Referer 才能取图")
    ap.add_argument("--force", action="store_true", help="已存在的图片也重新下载")
    ap.add_argument("--dry-run", action="store_true", help="只列出卡号，不下载、不写文件")
    args = ap.parse_args()
    if args.jobs < 1 or args.timeout <= 0 or args.retries < 1:
        ap.error("并发数、超时和尝试次数必须为正数")
    ids = read_ids(args.files or DEFAULT_INPUTS)
    out_dir = Path(args.out).expanduser().resolve()
    if not ids:
        ap.error("输入为空，没有读到有效卡号")
    if args.dry_run:
        missing = [cid for cid in ids if args.force or not existing_file(out_dir, cid)]
        print(f"共 {len(ids)} 个卡号，待下载 {len(missing)}，输出到 {out_dir}")
        for cid in missing:
            print(cid)
        return 0
    if not args.url.startswith(("https://", "http://")) or "{id}" not in args.url:
        ap.error("请用 --url 指定包含 {id} 的 HTTP(S) 图源模板")
    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"共 {len(ids)} 个卡号，输出到 {out_dir}", flush=True)

    ok = skipped = 0
    failures = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, args.jobs)) as pool:
        futures = {
            pool.submit(download, cid, args.url, out_dir, args.timeout, args.retries, args.referer, args.force): cid
            for cid in ids
        }
        for done, future in enumerate(concurrent.futures.as_completed(futures), 1):
            cid = futures[future]
            try:
                status, path = future.result()
            except Exception as e:
                failures.append(cid)
                print(f"[{done}/{len(ids)}] {cid} 失败: {e}", flush=True)
            else:
                if status == "skip":
                    skipped += 1
                    print(f"[{done}/{len(ids)}] {cid} 已存在，跳过", flush=True)
                else:
                    ok += 1
                    print(f"[{done}/{len(ids)}] {cid} 已保存 {path.name}", flush=True)

    print(f"完成: 成功 {ok}，跳过 {skipped}，失败 {len(failures)}")
    if failures:
        fail_file = out_dir / "failed.txt"
        fail_file.write_text("\n".join(failures) + "\n", encoding="utf-8")
        print(f"失败卡号已写入 {fail_file}，修好网络后可用它重试")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
