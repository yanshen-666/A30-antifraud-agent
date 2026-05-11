# -*- coding: utf-8 -*-
"""尝试下载小红书图片 - 添加headers绕过防盗链"""
import json
import requests
from pathlib import Path
import time

# 读取数据
with open(r"C:\Users\Administrator\Desktop\诈骗数据\反诈 - 小红书.json", 'r', encoding='utf-8') as f:
    data = json.load(f)

# 创建目录
img_dir = Path("data/xhs_images")
img_dir.mkdir(parents=True, exist_ok=True)

# 模拟浏览器headers
headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Referer': 'https://www.xiaohongshu.com/',
    'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8'
}

print("尝试下载前5张图片测试...\n")

success = 0
for i, item in enumerate(data[:5]):
    url = item.get('图片', '')
    if not url:
        continue

    try:
        response = requests.get(url, headers=headers, timeout=10)
        if response.status_code == 200:
            filepath = img_dir / f"xhs_{i:04d}.jpg"
            with open(filepath, 'wb') as f:
                f.write(response.content)
            print(f"[OK] 下载成功: {filepath.name}")
            success += 1
        else:
            print(f"[FAIL] {response.status_code}: {url[:50]}")
    except Exception as e:
        print(f"[ERROR] {str(e)[:50]}")

    time.sleep(0.5)

print(f"\n成功: {success}/5")
