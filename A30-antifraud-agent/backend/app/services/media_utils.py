# -*- coding: utf-8 -*-
import contextlib
import json
import subprocess
import tempfile
import wave
from pathlib import Path


def _run_ffmpeg(args: list[str]):
    completed = subprocess.run(
        ["ffmpeg", "-y", *args],
        capture_output=True,
        text=True,
        check=False,
    )
    if completed.returncode != 0:
        error_message = completed.stderr.strip() or completed.stdout.strip() or "ffmpeg 执行失败"
        raise RuntimeError(error_message)


def normalize_audio_for_asr(audio_path: str) -> str:
    source = Path(audio_path)
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
    temp_file.close()
    output_path = Path(temp_file.name)

    _run_ffmpeg([
        "-i", str(source),
        "-ac", "1",
        "-ar", "16000",
        "-vn",
        str(output_path),
    ])
    return str(output_path)


def get_wav_duration_seconds(audio_path: str) -> float | None:
    try:
        with wave.open(audio_path, "rb") as wav_file:
            frames = wav_file.getnframes()
            frame_rate = wav_file.getframerate()
            if frame_rate <= 0:
                return None
            return round(frames / float(frame_rate), 2)
    except Exception:
        return None


def extract_video_frames(video_path: str, max_frames: int = 3) -> list[str]:
    output_dir = Path(tempfile.mkdtemp(prefix="video_frames_"))
    frame_pattern = output_dir / "frame_%02d.jpg"
    fps = f"fps=1/{max(1, 3)}"

    _run_ffmpeg([
        "-i", video_path,
        "-vf", fps,
        "-frames:v", str(max_frames),
        "-q:v", "2",
        str(frame_pattern),
    ])

    return [str(path) for path in sorted(output_dir.glob("frame_*.jpg"))]


def cleanup_paths(paths: list[str]):
    for raw_path in paths:
        path = Path(raw_path)
        if path.is_dir():
            for child in path.glob("**/*"):
                if child.is_file():
                    with contextlib.suppress(FileNotFoundError):
                        child.unlink()
            with contextlib.suppress(OSError):
                path.rmdir()
        else:
            with contextlib.suppress(FileNotFoundError):
                path.unlink()


def parse_json_payload(response: str) -> dict:
    response_clean = (response or "").strip()
    if "```json" in response_clean:
        response_clean = response_clean.split("```json", 1)[1].split("```", 1)[0].strip()
    elif "```" in response_clean:
        response_clean = response_clean.split("```", 1)[1].split("```", 1)[0].strip()

    start = response_clean.find("{")
    end = response_clean.rfind("}") + 1
    if start >= 0 and end > start:
        response_clean = response_clean[start:end]

    return json.loads(response_clean)
