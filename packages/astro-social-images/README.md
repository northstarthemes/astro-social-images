# AstroJS Social Image Generator

A plugin by [North Star Themes](https://northstarthemes.com/) that generates images for opengraph and twitter html tags.

## Installation

```bash
npm install @northstarthemes/astro-social-images
```

## Usage

Add the plugin to your `astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import socialImages from '@northstarthemes/astro-social-images';

export default defineConfig({
	integrations: [socialImages({})],
});
```

## Configuration

The plugin accepts the following configuration options:

```ts
type IntegrationOptions = {
	// Number of images to generate concurrently
	batchSize?: number;
	cache?: {
		// Enable image caching
		enabled: boolean;
		// Cache file path
		path: string;
	};
	// Keeps all logs from the progress bar
	verbose?: boolean;
	// Directory of your site build, "dist" by default
	buildDir?: string;
	// Regex for page URL pathnames to ignore and not generate images for
	ignorePaths?: RegExp[];
	// Font name and path to font file
	fonts: { name: string; filepath: string }[];
	// Default Config for all pages
	defaultConfig?: PageConfig;
	// Config for pages that URL pathname matches the regex
	pathConfigs?: {
		// All options are optional here, as this will be deep merged with the default configuration
		pageConfig: PageConfig;
		regex?: RegExp;
	}[];
};

type PageConfig = {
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
		// Path to the image that will be used in the background
		filename: string;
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
	// Create your own render function (see below for example)
	customRender?: (
		title: string,
		bgImage: string,
		logoDataUri: string | null,
		pageConfig: PageConfig
	) => SatoriNode;
};
```

## Features

- Logo Import
- Render meta title into image
- Custom Fonts
- Path specific configuration

## Default Render Setting

```ts
{
	type: 'div',
	height: pageConfig.output?.height || 630,
	width: pageConfig.output?.width || 1200,
	left: 0,
	top: 0,
	props: {
		style: {
			position: 'relative',
			height: '100%',
			width: '100%',
			display: 'flex',
			flexDirection: 'column',
			backgroundColor: pageConfig.background?.color || '#161618',
			color: pageConfig.title?.color || '#FFFFFF',
			fontFamily: pageConfig.title?.font,
			fontSize: pageConfig.title?.size || 24,
			alignItems: 'center',
			overflow: 'hidden',
		},
		children: [
			{
				type: 'div',
				props: {
					style: {
						position: 'absolute',
						display: 'flex',
						width: '100%',
						height: '100%',
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						zIndex: -1,
					},
					children: {
						type: 'img',
						props: {
							src: bgImage,
							style: {
								width: '100%',
								height: '100%',
								objectFit:
									pageConfig.background?.size ||
									'cover',
								objectPosition: 'center',
								opacity:
									pageConfig.background?.opacity ||
									0.3,
							},
						},
					},
				},
			},
			logoDataUri && pageConfig.logo?.height
				? {
						type: 'img',
						props: {
							src: logoDataUri,
							style: {
								marginTop: 48,
								height: pageConfig.logo?.height + 'px',
								objectFit: 'contain',
							},
						},
					}
				: null,
			{
				type: 'div',
				props: {
					style: {
						marginTop: 48,
						width:
							pageConfig.title?.width !== undefined
								? pageConfig.title?.width + 'px'
								: '560px',
						textAlign: 'center',
						display: 'flex',
						justifyContent: 'center',
						alignItems: 'center',
					},
					children: title,
				},
			},
		].filter(Boolean),
	},
}
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For support, please visit [North Star Themes](https://northstarthemes.com/) or open an issue on GitHub.
