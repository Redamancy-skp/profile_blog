/**
 * 生成文章图片使用的水印素材（带圆角矩形边框的透明 PNG）。
 *
 * 用法：pnpm watermark:gen ["水印文字"]
 *
 * 为什么预先生成：构建环境（Vercel / Cloudflare 等 Linux 机器）通常没有中文字体，
 * 构建时现场渲染中文会变成方块。所以在本机（有中文字体）渲染成高分辨率 PNG 提交到仓库，
 * 构建时只需把这张图缩放后叠加到文章图片上。
 * 修改水印文字后重新运行本脚本即可；圆角、边距、颜色等样式在下方调整。
 */
import path from "node:path";
import sharp from "sharp";

const text = process.argv[2] ?? "kp随笔";
const output = path.resolve("scripts/assets/watermark.png");

const fontSize = 140;
const padX = 64;
const padY = 40;
const radius = 44;
const strokeWidth = 6;

const escapeXml = (s: string) =>
	s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

// 1. 先单独渲染文字并裁剪出精确边界，确保文字在圆角矩形内居中对称
const estWidth = Math.ceil(fontSize * text.length * 1.2) + 80;
const estHeight = Math.ceil(fontSize * 1.6) + 80;
const textSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${estWidth}" height="${estHeight}">
	<text x="40" y="${40 + fontSize}"
		font-family="PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans CJK SC, sans-serif"
		font-size="${fontSize}" font-weight="600" fill="#ffffff" fill-opacity="0.92">${escapeXml(text)}</text>
</svg>`;

const { data: textImg, info: textInfo } = await sharp(Buffer.from(textSvg))
	.trim({ threshold: 0 })
	.toBuffer({ resolveWithObject: true });

// 2. 绘制圆角矩形背景与描边，再把文字合成在正中
const boxWidth = textInfo.width + padX * 2;
const boxHeight = textInfo.height + padY * 2;
const inset = strokeWidth / 2;
const boxSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${boxWidth}" height="${boxHeight}">
	<rect x="${inset}" y="${inset}"
		width="${boxWidth - strokeWidth}" height="${boxHeight - strokeWidth}"
		rx="${radius}" ry="${radius}"
		fill="#000000" fill-opacity="0.45"
		stroke="#ffffff" stroke-opacity="0.4" stroke-width="${strokeWidth}"/>
</svg>`;

await sharp(Buffer.from(boxSvg))
	.composite([{ input: textImg, left: padX, top: padY }])
	.png()
	.toFile(output);

const meta = await sharp(output).metadata();
console.log(
	`✔ 水印已生成: ${path.relative(process.cwd(), output)} (${meta.width}x${meta.height}) 文字: ${text}`,
);
