# -*- coding: utf-8 -*-
"""下载小红书诈骗图片数据"""
import json
import requests
import os
from pathlib import Path
import time

# 创建图片保存目录
IMAGE_DIR = Path("data/scam_images")
IMAGE_DIR.mkdir(parents=True, exist_ok=True)

# 读取JSON数据
json_path = r"C:\Users\Administrator\Desktop\诈骗数据\反诈 - 小红书.json"
with open(json_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

print(f"总数据量: {len(data)}")

# 下载图片
downloaded = 0
failed = 0

for idx, item in enumerate(data):
    if idx >= 50:  # 先下载50张测试
        break

    img_url = item.get('图片', '')
    if not img_url:
        continue

    try:
        # 生成文件名
        filename = f"scam_{idx:04d}.jpg"
        filepath = IMAGE_DIR / filename

        # 跳过已下载
        if filepath.exists():
            print(f"[{idx+1}/{len(data)}] 已存在: {filename}")
            downloaded += 1
            continue

        # 下载图片
        response = requests.get(img_url, timeout=10)
        response.raise_for_status()

        with open(filepath, 'wb') as f:
            f.write(response.content)

        print(f"[{idx+1}/{len(data)}] 下载成功: {filename}")
        downloaded += 1
        time.sleep(0.5)  # 避免请求过快

    except Exception as e:
        print(f"[{idx+1}/{len(data)}] 下载失败: {str(e)}")
        failed += 1

print(f"\n下载完成: 成功 {downloaded}, 失败 {failed}")
