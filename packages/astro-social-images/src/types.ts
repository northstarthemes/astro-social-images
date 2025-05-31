import type { FontStyle, FontWeight, SatoriNode } from 'satori/wasm';

type Prettify<T> = {
	[K in keyof T]: T[K];
} & {};

/** ADD YOUR OWN SELECTION OF PRIMITIVES **/
type Primitives =
	| boolean
	| number
	| bigint
	| string
	| symbol
	| void
	| null
	| undefined
	| Date
	| Buffer
	// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
	| Function
	| RegExp;

export type RecursivePartial<T> = T extends Primitives
	? T /** RESOLVE PRIMITIVE TO ITSELF */
	: T extends Array<infer U>
		? Array<RecursivePartial<U>> /** RESOLVE ARRAY */
		: T extends Map<infer K, infer V>
			? Map<RecursivePartial<K>, RecursivePartial<V>> /** RESOLVE MAP */
			: T extends WeakMap<infer K, infer V>
				? WeakMap<
						RecursivePartial<K>,
						RecursivePartial<V>
					> /** RESOLVE WEAK-MAP */
				: T extends Set<infer V>
					? Set<RecursivePartial<V>> /** RESOLVE SET */
					: T extends WeakSet<infer V>
						? WeakSet<RecursivePartial<V>> /** RESOLVE WEAK-SET */
						: T extends object
							? {
									[K in keyof T]?: RecursivePartial<
										T[K]
									> /** RESOLVES OBJECT */;
								}
							: T; /** FALLBACK TO ITSELF IF NOT HANDLED */

// Cache structure
export type Cache = {
	title: string;
	imageHash: string;
	timestamp: number;
};

export type MetaNode = {
	tagName: string;
	properties: {
		property?: string;
		content?: string;
	};
};

type RenderOptions = {
	output: {
		// Path to Astro project's public directory
		publicDir: string;
		// Directory for image output
		outDir: string;
		// File name for image output
		filename: string;
		// False: files are put into a directory that matches the URL pathname
		//True: collapses the URL pathname to be seperated by hyphens
		collapseDirectory?: boolean;
		width?: number;
		height?: number;
		quality?: number;
	};
	background: {
		filename: string;
		// Path to the image that will be used in the background if not provided, the image will be matched from og:image meta tag path
		path?: string;
		opacity?: number;
		color?: string;
		size?: 'contain' | 'cover';
	};
	logo: {
		// Path to the logo that will be used in the background
		path: string;
		filename: string;
		height?: number;
		fileType?: 'png' | 'svg';
	};
	title?: {
		// Font name
		font: string;
		fontWeight?: FontWeight;
		fontStyle?: FontStyle;
		text?: string;
		size?: number;
		color?: string;
		width?: number;
	};
};

export type PageConfig = Prettify<
	RenderOptions & {
		customRender?: (
			title: string,
			bgImage: string,
			logoDataUri: string | null,
			pageConfig: RenderOptions
		) => SatoriNode;
	}
>;

export type PathConfigEntry = {
	pageConfig: RecursivePartial<PageConfig>;
	regex?: RegExp;
};

export type IntegrationOptions = {
	batchSize?: number;
	cache?: {
		enabled: boolean;
		path: string;
	};
	verbose?: boolean;
	buildDir?: string;
	ignorePaths?: RegExp[];
	fonts: { name: string; filepath: string }[];
	defaultConfig?: PageConfig;
	pathConfigs?: PathConfigEntry[];
};
