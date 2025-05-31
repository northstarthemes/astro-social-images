import type { AstroIntegrationLogger } from 'astro';
import type { PageConfig, PathConfigEntry } from '../types';

export type ConfigEntry = {
	defaultConfig?: PageConfig;
	pathConfigs?: PathConfigEntry[];
};

/**
 * Represents a compiled path configuration with optional regex and page config
 */
type CompiledPathConfig = PathConfigEntry & {
	compiledRegex?: RegExp;
};

/**
 * Defines the validation rules for a path configuration
 * Must provide either a regex pattern or a validation function, or both
 */

/**
 * Manages SEO configuration rules and their application to different paths
 */
export class ConfigManager {
	private defaultConfig?: PageConfig;
	private pathConfigs: CompiledPathConfig[];
	private logger: AstroIntegrationLogger;

	/**
	 * Initializes a new ConfigManager with default configuration
	 */
	constructor(logger: AstroIntegrationLogger) {
		this.pathConfigs = [];
		this.logger = logger;
	}

	/**
	 * Validates the provided configuration
	 * @param config - The configuration to validate
	 * @returns boolean indicating if the configuration is valid
	 * @private
	 */
	#validateConfig(config: ConfigEntry): boolean {
		if (!config.defaultConfig) {
			this.logger.warn(
				'Invalid configuration: defaultConfig is required'
			);
			return false;
		}

		return true;
	}

	/**
	 * Updates the system configuration
	 * @param config - The new configuration to apply
	 * @throws Error if the provided configuration is invalid
	 */
	setConfig(config: ConfigEntry): void {
		if (!this.#validateConfig(config)) {
			throw new Error('Invalid configuration provided');
		}
		this.defaultConfig = config.defaultConfig;
		this.pathConfigs = (config.pathConfigs || []).map((config) => ({
			...config,
			compiledRegex: config.regex ? new RegExp(config.regex) : undefined,
			pageConfig: { ...config.pageConfig },
		}));
	}

	/**
	 * Retrieves the configuration for a specific path
	 * @param pathname - The path to get configuration for
	 * @returns The merged configuration for the path
	 */
	getConfigForPath(pathname: string): PageConfig | undefined {
		if (!this.defaultConfig) {
			this.logger.warn('No default config found');
			return undefined;
		}
		let finalConfig: PageConfig = { ...this.defaultConfig };

		const matchingConfig = this.pathConfigs.find((pathConfig) => {
			try {
				const regexMatch = pathConfig.compiledRegex
					? pathConfig.compiledRegex.test(pathname)
					: true;
				return regexMatch;
			} catch (e) {
				this.logger.warn(
					`Invalid path config validation: ${e instanceof Error ? e.message : String(e)}`
				);
				return false;
			}
		});

		if (matchingConfig) {
			finalConfig = this.deepMerge(
				finalConfig,
				matchingConfig.pageConfig as PageConfig
			);
		}

		return finalConfig;
	}

	/**
	 * Deep merges two objects, combining their properties recursively
	 * @param target - The target object to merge into
	 * @param source - The source object to merge from
	 * @returns A new merged object
	 * @private
	 */
	private deepMerge<T extends object>(target: T, source: Partial<T>): T {
		const output = { ...target };

		for (const key in source) {
			if (Object.prototype.hasOwnProperty.call(source, key)) {
				if (
					source[key] instanceof Object &&
					!Array.isArray(source[key])
				) {
					output[key] = this.deepMerge(
						(output[key] as object) || {},
						source[key] as object
					) as T[typeof key];
				} else {
					output[key] = source[key] as T[typeof key];
				}
			}
		}

		return output;
	}
}
