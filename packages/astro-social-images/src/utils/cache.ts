import crypto from 'crypto';
import { mkdirSync } from 'fs';
import fs from 'fs/promises';
import path from 'path';
import type { Cache } from '../types';
import type { AstroIntegrationLogger } from 'astro';

export const generateHash = (content: string | Buffer): string =>
	crypto.createHash('md5').update(content).digest('hex');

export class ImageCache {
	protected cacheMap: Map<string, Cache>;
	protected cacheDir: string | undefined;
	protected configHash: string | undefined;
	protected cacheFile: string | undefined;
	protected cacheExists = false;
	protected cacheDisabled = false;
	protected logger: AstroIntegrationLogger;

	constructor(cacheDir: string | undefined, logger: AstroIntegrationLogger) {
		this.cacheMap = new Map();
		this.logger = logger;
		if (!cacheDir) {
			this.cacheDisabled = true;
			logger.warn('Cache disabled due to invalid config');
		} else {
			this.cacheDir = cacheDir;
			this.cacheFile = path.join(cacheDir, `social-images-cache.json`);

			try {
				mkdirSync(this.cacheDir, { recursive: true });
				this.cacheExists = true;
			} catch (error) {
				this.logger.error(
					`Failed to create cache directory: ${error instanceof Error ? error.message : String(error)}`
				);
			}
		}
	}

	get(key: string): Cache | undefined {
		return this.cacheMap.get(key);
	}

	set(key: string, value: Cache): void {
		this.cacheMap.set(key, value);
	}

	delete(key: string): boolean {
		return this.cacheMap.delete(key);
	}

	clear(): void {
		this.cacheMap.clear();
	}

	async initialize(config: object): Promise<boolean> {
		const hash = generateHash(JSON.stringify(config));
		await this.load();
		const isNewConfig = this.configHash !== hash;
		this.configHash = hash;

		if (isNewConfig) {
			this.logger.warn('Config changed, invalidating cache');
			await this.invalidateCache();
		}

		return isNewConfig;
	}

	async invalidateCache(): Promise<void> {
		this.clear();
	}

	protected async load(): Promise<void> {
		if (!this.cacheExists || this.cacheDisabled) return;
		try {
			const data = await fs.readFile(this.cacheFile!, 'utf-8');
			const parsed = JSON.parse(data);
			this.configHash = parsed.configHash;
			this.cacheMap = new Map(Object.entries(parsed));
		} catch {
			this.logger.warn(`Failed to load cache: ${this.cacheFile}`);
		}
	}

	async save(): Promise<void> {
		if (!this.cacheExists || this.cacheDisabled) return;
		try {
			await this.deleteFile();
			const data = {
				...Object.fromEntries(this.cacheMap),
				configHash: this.configHash,
			};
			await fs.writeFile(this.cacheFile!, JSON.stringify(data), 'utf-8');
			this.logger.debug(`Saved cache to: ${this.cacheFile}`);
		} catch (error) {
			this.logger.error(
				`Failed to save cache: ${this.cacheFile}, ${error instanceof Error ? error.message : String(error)}`
			);
		}
	}

	async deleteFile(): Promise<void> {
		if (!this.cacheExists || this.cacheDisabled) return;
		try {
			await fs.rm(this.cacheFile!);
		} catch {
			this.logger.warn(
				`Failed to delete cache file, or does not exist: ${this.cacheFile}`
			);
		}
	}
}
