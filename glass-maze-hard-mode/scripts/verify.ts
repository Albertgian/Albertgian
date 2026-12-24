// Verifies the exported MP4 with ffprobe / ffmpeg (never trusts assumptions).
import { spawnSync } from "child_process";
import * as fs from "fs";
import { loadConfig } from "../src/config";
import type { EpisodeConfig } from "../src/physics";

export function verifyVideo(file: string, cfg: EpisodeConfig) {
  const p = spawnSync("ffprobe", ["-v", "error", "-count_frames", "-show_format", "-show_streams", "-of", "json", file], { encoding: "utf8", maxBuffer: 1 << 26 });
  const j = JSON.parse(p.stdout);
  const vs = j.streams.find((s: any) => s.codec_type === "video");
  const as = j.streams.find((s: any) => s.codec_type === "audio");
  const e = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-map", "0:a", "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  const sum = e.slice(e.lastIndexOf("Summary:"));
  const head = fs.readFileSync(file).subarray(0, 64 * 1024).toString("latin1");
  const res = {
    file,
    sizeMB: +(fs.statSync(file).size / 1048576).toFixed(2),
    container: j.format.format_name,
    durationSeconds: +j.format.duration,
    fastStart: head.indexOf("moov") >= 0 && head.indexOf("moov") < (head.indexOf("mdat") < 0 ? Infinity : head.indexOf("mdat")),
    video: {
      codec: vs.codec_name, profile: vs.profile, pixFmt: vs.pix_fmt, width: vs.width, height: vs.height,
      frameRate: vs.r_frame_rate, avgFrameRate: vs.avg_frame_rate, frames: +vs.nb_read_frames, durationSeconds: +vs.duration,
      bitrateMbps: +(+vs.bit_rate / 1e6).toFixed(2), colorSpace: vs.color_space,
    },
    audio: {
      codec: as.codec_name, sampleRate: +as.sample_rate, channels: as.channels, durationSeconds: +as.duration,
      bitrateKbps: Math.round(+as.bit_rate / 1000),
      integratedLUFS: parseFloat(/I:\s+(-?[\d.]+) LUFS/.exec(sum)?.[1] ?? "NaN"),
      truePeakDBTP: parseFloat(/Peak:\s+(-?[\d.]+) dBFS/.exec(sum)?.[1] ?? "NaN"),
    },
    checks: {} as Record<string, boolean>,
  };
  const v = cfg.video;
  res.checks = {
    resolution: res.video.width === v.width && res.video.height === v.height,
    frameCount: res.video.frames === v.durationSeconds * v.fps,
    frameRate: res.video.frameRate === `${v.fps}/1` && res.video.avgFrameRate === `${v.fps}/1`,
    videoDuration: Math.abs(res.video.durationSeconds - v.durationSeconds) < 1e-3,
    audioDuration: Math.abs(res.audio.durationSeconds - v.durationSeconds) < 0.03,
    h264High: res.video.codec === "h264" && res.video.profile === "High",
    yuv420p: res.video.pixFmt === "yuv420p",
    bitrate20to30: res.video.bitrateMbps >= 20 && res.video.bitrateMbps <= 30,
    aac48kStereo: res.audio.codec === "aac" && res.audio.sampleRate === 48000 && res.audio.channels === 2,
    loudness: Math.abs(res.audio.integratedLUFS - v.targetLUFS) <= 1,
    truePeak: res.audio.truePeakDBTP <= -1,
    fastStart: res.fastStart,
  };
  return res;
}

if (require.main === module) console.log(JSON.stringify(verifyVideo(process.argv[2], loadConfig()), null, 1));
