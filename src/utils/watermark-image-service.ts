/**
 * 带水印的 Astro 图片服务。
 *
 * 在 Astro 默认的 Sharp 图片服务基础上，为 src/content/posts/ 下的文章图片叠加右下角水印。
 * 原图不做任何修改，水印只出现在构建 / 开发时输出的图片中。
 *
 * 水印素材：scripts/assets/watermark.png（运行 `pnpm watermark:gen "文字"` 重新生成）
 * 开关与参数：src/config/siteConfig.ts → imageOptimization.watermark
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { ImageTransform, LocalImageService } from "astro";
import sharpService from "astro/assets/services/sharp";
import sharp from "sharp";

export interface WatermarkServiceConfig {
	/** 是否启用 */
	enable?: boolean;
	/** 水印素材路径（相对项目根目录） */
	image?: string;
	/** 需要加水印的图片所在目录（相对项目根目录） */
	include?: string[];
	/** 宽或高小于该值（px）的图片不加水印 */
	minSize?: number;
	/** 水印在网页上显示的大致高度（CSS px） */
	displayHeight?: number;
	/** 文章正文区域的大致宽度（CSS px），用于把显示尺寸换算为图片像素 */
	contentWidth?: number;
}

const DEFAULTS: Required<WatermarkServiceConfig> = {
	enable: true,
	image: "scripts/assets/watermark.png",
	include: ["src/content/posts"],
	minSize: 300,
	displayHeight: 18,
	contentWidth: 800,
};

let watermarkCache:
	| { file: string; mtimeMs: number; buffer: Buffer }
	| undefined;

function loadWatermark(file: string): Buffer | undefined {
	const abs = path.resolve(process.cwd(), file);
	if (!fs.existsSync(abs)) return undefined;
	const { mtimeMs } = fs.statSync(abs);
	if (watermarkCache?.file === abs && watermarkCache.mtimeMs === mtimeMs) {
		return watermarkCache.buffer;
	}
	watermarkCache = { file: abs, mtimeMs, buffer: fs.readFileSync(abs) };
	return watermarkCache.buffer;
}

const IMAGE_EXT = /\.(png|jpe?g|webp|avif|tiff?)$/i;
const sha1 = (data: Uint8Array): string =>
	crypto.createHash("sha1").update(data).digest("hex");

let includeHashes: { key: string; hashes: Set<string> } | undefined;

/** 递归计算 include 目录下所有图片的内容哈希（构建时图片 URL 已被替换为 /_astro/xxx.hash.png，只能按内容识别） */
function getIncludeHashes(include: string[]): Set<string> {
	const key = include.join("|");
	if (includeHashes?.key === key) return includeHashes.hashes;
	const hashes = new Set<string>();
	const walk = (dir: string) => {
		if (!fs.existsSync(dir)) return;
		for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
			const full = path.join(dir, entry.name);
			if (entry.isDirectory()) walk(full);
			else if (IMAGE_EXT.test(entry.name))
				hashes.add(sha1(fs.readFileSync(full)));
		}
	};
	for (const dir of include) walk(path.resolve(process.cwd(), dir));
	includeHashes = { key, hashes };
	return hashes;
}

/** 判断是否为需要加水印的文章图片 */
function isIncluded(
	src: ImageTransform["src"],
	input: Uint8Array,
	include: string[],
): boolean {
	// 开发模式下 src 形如 /@fs/<绝对路径>?origWidth=...，可直接按路径判断
	const srcPath = (typeof src === "string" ? src : src.src).replace(/\\/g, "/");
	if (
		include.some((dir) => srcPath.includes(`/${dir.replace(/^\/|\/$/g, "")}/`))
	)
		return true;
	return getIncludeHashes(include).has(sha1(input));
}

async function addWatermark(
	input: Buffer,
	cfg: Required<WatermarkServiceConfig>,
): Promise<Buffer | undefined> {
	const mark = loadWatermark(cfg.image);
	if (!mark) return undefined;

	// 先按 EXIF 方向摆正，保证水印落在视觉上的右下角
	const base = sharp(input, { failOn: "none" }).rotate();
	const { data: upright, info } = await base.toBuffer({
		resolveWithObject: true,
	});
	const { width, height, format } = info;
	// 动图（GIF）跳过，避免只保留第一帧
	if ((format as string) === "gif") return undefined;
	if (!width || !height || width < cfg.minSize || height < cfg.minSize / 3)
		return undefined;

	// 图片在正文中通常被缩放到 contentWidth 以内显示，按比例换算水印的像素高度
	const scale = width / Math.min(width, cfg.contentWidth);
	const markHeight = Math.max(10, Math.round(cfg.displayHeight * scale));
	const resizedMark = await sharp(mark)
		.resize({ height: markHeight })
		.toBuffer({ resolveWithObject: true });
	if (resizedMark.info.width > width * 0.5) return undefined;

	const margin = Math.round(markHeight * 0.6);
	const out = sharp(upright).composite([
		{
			input: resizedMark.data,
			left: width - resizedMark.info.width - margin,
			top: height - resizedMark.info.height - margin,
		},
	]);

	// 中间结果尽量无损，最终压缩交给 Astro 的 Sharp 服务完成
	switch (format) {
		case "jpeg":
			return out.jpeg({ quality: 98 }).toBuffer();
		case "webp":
			return out.webp({ lossless: true }).toBuffer();
		default:
			return out.png({ compressionLevel: 1 }).toBuffer();
	}
}

const HASH_PROPS = [
	"src",
	"width",
	"height",
	"format",
	"quality",
	"fit",
	"position",
	"background",
	"watermarkVersion",
];

function getConfig(
	imageConfig: Parameters<LocalImageService["transform"]>[2],
): Required<WatermarkServiceConfig> {
	return {
		...DEFAULTS,
		...(imageConfig.service.config?.watermark as
			| WatermarkServiceConfig
			| undefined),
	};
}

/** 水印素材或配置变化时改变图片缓存键，避免沿用旧的缓存图片 */
function getWatermarkVersion(cfg: Required<WatermarkServiceConfig>): string {
	if (!cfg.enable) return "off";
	const mark = loadWatermark(cfg.image);
	return sha1(
		Buffer.concat([Buffer.from(JSON.stringify(cfg)), mark ?? Buffer.alloc(0)]),
	).slice(0, 8);
}

const watermarkService: LocalImageService = {
	...sharpService,
	propertiesToHash: HASH_PROPS,
	async validateOptions(options, imageConfig, logger) {
		const validated = sharpService.validateOptions
			? await sharpService.validateOptions(options, imageConfig, logger)
			: options;
		return {
			...validated,
			watermarkVersion: getWatermarkVersion(getConfig(imageConfig)),
		};
	},
	async getURL(options, imageConfig, logger) {
		const url = await sharpService.getURL(options, imageConfig, logger);
		const version = options.watermarkVersion;
		if (typeof version === "string" && url.includes("?")) {
			return `${url}&wm=${version}`;
		}
		return url;
	},
	getHTMLAttributes(options, imageConfig, logger) {
		const { watermarkVersion: _, ...rest } = options;
		return sharpService.getHTMLAttributes
			? sharpService.getHTMLAttributes(rest, imageConfig, logger)
			: rest;
	},
	async transform(inputBuffer, transformOptions, imageConfig, logger) {
		const cfg = getConfig(imageConfig);
		const format = String(transformOptions.format ?? "");

		let buffer = inputBuffer;
		if (
			cfg.enable &&
			format !== "svg" &&
			format !== "gif" &&
			isIncluded(transformOptions.src, inputBuffer, cfg.include)
		) {
			try {
				const marked = await addWatermark(Buffer.from(inputBuffer), cfg);
				if (marked) buffer = new Uint8Array(marked);
			} catch (error) {
				logger.warn(
					`[watermark] 处理失败，已使用原图: ${transformOptions.src} (${(error as Error).message})`,
				);
			}
		}

		return sharpService.transform(
			buffer,
			transformOptions,
			imageConfig,
			logger,
		);
	},
};

export default watermarkService;
