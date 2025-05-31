import fs from 'node:fs/promises';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { unified } from 'unified';
import { visit } from 'unist-util-visit';
import rehypeParse from 'rehype-parse';
import sharp from 'sharp';
import type { MetaNode, IntegrationOptions } from './types';
import {
	chalk,
	createProgressBar,
	generateHash,
	ImageCache,
	readImageFile,
	writeFile,
	render,
	ConfigManager,
} from './utils';
import type { AstroIntegration } from 'astro';

export function createSocialImageIntegration(
	config: IntegrationOptions
): AstroIntegration {
	return {
		name: 'social-images',
		hooks: {
			'astro:build:done': async ({ pages, logger }) => {
				logger.info(
					chalk.colorize(
						chalk.blue,
						'═══════════════════════════════════════════════════'
					)
				);
				logger.info(
					chalk.colorize(
						chalk.blue,
						'North Star Themes Social Image Generator'
					)
				);
				logger.info(
					chalk.colorize(chalk.blue, `https://northstarthemes.com`)
				);
				logger.info(
					chalk.colorize(
						chalk.blue,
						'═══════════════════════════════════════════════════'
					)
				);

				if (!config) {
					logger.error('No config provided');
					return;
				}

				logger.debug('Loading Config');

				const configManager = new ConfigManager(logger);
				configManager.setConfig(config);

				logger.debug('Loading Cache');

				const cacheManager = new ImageCache(config.cache?.path, logger);

				await cacheManager.initialize(config);

				const fonts: Map<string, Buffer> = new Map();

				logger.debug('Loading Fonts');

				await Promise.all(
					config.fonts?.map(async (font) => {
						try {
							if (!font.filepath || !font.name) {
								throw new Error(
									`Font filepath or name is missing`
								);
							}
							fonts.set(
								font.name,
								await fs.readFile(font.filepath)
							);
						} catch (e) {
							logger.error(
								`Failed to load file: ${font.filepath}, ${e instanceof Error ? e.message : String(e)}`
							);
							return false;
						}
					})
				);

				const progressBar = createProgressBar(
					pages.length,
					config.verbose
				);

				const batchSize = config.batchSize || 10;

				for (let i = 0; i < pages.length; i += batchSize) {
					const batch = pages.slice(i, i + batchSize);
					await Promise.all(
						batch.map(async ({ pathname }) => {
							if (
								config.ignorePaths &&
								config.ignorePaths.some((p) => p.test(pathname))
							) {
								progressBar.update(
									chalk.colorize(
										chalk.yellow,
										`Ignoring: ${pathname}`
									)
								);
								return;
							}
							try {
								const pageConfig =
									configManager.getConfigForPath(pathname);

								if (!pageConfig) {
									progressBar.interrupt(
										chalk.colorize(
											chalk.red,
											`No config found for ${pathname}`
										)
									);
									return;
								}

								let title = pageConfig.title?.text;
								let imagePath: string | undefined =
									pageConfig.background?.path;

								let file;
								if (!pageConfig.title?.text || !imagePath) {
									try {
										if (!config.buildDir) {
											progressBar.interrupt(
												chalk.colorize(
													chalk.red,
													`No build path found for ${pathname}, needed to get title text and/or image path`
												)
											);
											return;
										}
										file = await fs.readFile(
											path.join(
												config.buildDir,
												pathname,
												'index.html'
											)
										);
										const tree = unified()
											.use(rehypeParse, {
												fragment: true,
											})
											.parse(file);

										visit(
											tree,
											'element',
											(node: MetaNode) => {
												if (
													node.tagName === 'meta' &&
													node.properties
												) {
													if (
														node.properties
															.property ===
														'og:title'
													) {
														title =
															node.properties
																.content;
													}
													if (
														node.properties
															.property ===
														'og:image'
													) {
														imagePath =
															node.properties
																.content;
													}
												}
											}
										);
									} catch {
										progressBar.interrupt(
											chalk.colorize(
												chalk.red,
												`Failed to load file: ${pathname}`
											)
										);
										return;
									}
								}

								const imageFileData = await readImageFile(
									path.join(
										pageConfig.background!.path!,
										pathname,
										pageConfig.background!.filename!
									)
								);
								if (!imageFileData.success) {
									progressBar.interrupt(
										chalk.colorize(
											chalk.red,
											imageFileData.message
										)
									);
									return;
								}

								let collapsedFileName = pathname
									.replace(/^\/|\/$/g, '')
									.replaceAll(/\//g, '-');

								if (!collapsedFileName) {
									// Home page will be index.png
									collapsedFileName = 'index';
								}

								const outputFilePath = pageConfig.output!
									.collapseDirectory
									? path.join(
											pageConfig.output!.outDir!,
											`${collapsedFileName}-${pageConfig.output!.filename!}.png`
										)
									: path.join(
											pageConfig.output!.outDir!,
											pathname,
											pageConfig.output!.filename! +
												'.png'
										);

								let needsRegeneration = false;

								if (!pageConfig.output?.outDir)
									needsRegeneration = true;
								if (!pageConfig.output?.filename)
									needsRegeneration = true;
								const entry = cacheManager.get(pathname);
								if (!entry) needsRegeneration = true;

								// Check if title has changed
								if (entry?.title !== title)
									needsRegeneration = true;

								const currentImageHash = generateHash(
									imageFileData.buffer
								);
								if (entry?.imageHash !== currentImageHash)
									needsRegeneration = true;

								// Check if output file exists in public folder
								if (
									!(await fs
										.access(outputFilePath)
										.then(() => true)
										.catch(() => false))
								)
									needsRegeneration = true;

								if (!needsRegeneration) {
									progressBar.update(
										chalk.colorize(
											chalk.green,
											`Using Cached Image for: ${pathname || '/'}`
										)
									);
									return;
								}

								// Write the rendered PNG to a temporary file
								const tempFilePath = pageConfig.output!
									.collapseDirectory
									? path.join(
											pageConfig.output!.publicDir!,
											`${collapsedFileName}-${pageConfig.output!.filename!}-temp.png`
										)
									: path.join(
											pageConfig.output!.publicDir!,
											pathname,
											pageConfig.output!.filename! +
												'-temp.png'
										);

								const publicOutputFilePath = pageConfig.output!
									.collapseDirectory
									? path.join(
											pageConfig.output!.publicDir!,
											`${collapsedFileName}-${pageConfig.output!.filename!}.png`
										)
									: path.join(
											pageConfig.output!.publicDir!,
											pathname,
											pageConfig.output!.filename! +
												'.png'
										);
								try {
									const imageBase64 =
										imageFileData?.buffer.toString(
											'base64'
										);
									const imageDataUri = `data:image/${imageFileData.type};base64,${imageBase64}`;

									const fontToUse = fonts.get(
										pageConfig.title!.font!
									);
									if (!fontToUse) {
										progressBar.interrupt(
											chalk.colorize(
												chalk.red,
												`Failed to load font: ${pageConfig.title!.font!}`
											)
										);
										return;
									}

									const svg = await satori(
										await render(
											title!,
											imageDataUri,
											pageConfig
										),
										{
											width:
												pageConfig?.output?.width ||
												1200,
											height:
												pageConfig?.output?.height ||
												630,
											fonts: [
												{
													name: pageConfig.title!
														.font!,
													data: fontToUse,
													weight:
														pageConfig.title
															?.fontWeight || 400,
													style:
														pageConfig.title
															?.fontStyle ||
														'normal',
												},
											],
										}
									);
									const resvg = new Resvg(svg, {
										fitTo: {
											mode: 'width',
											value:
												pageConfig?.output?.width ||
												1200,
										},
									});

									const pngBuffer = resvg.render().asPng();

									const writeFileResult = await writeFile(
										tempFilePath,
										pngBuffer
									);

									if (!writeFileResult.success) {
										progressBar.interrupt(
											chalk.colorize(
												chalk.red,
												writeFileResult.message
											)
										);
										return;
									}

									// Optimize the PNG using Sharp
									const img = sharp(tempFilePath).png({
										quality:
											pageConfig?.output?.quality || 80,
									});
									const outputDir =
										path.dirname(outputFilePath);
									await fs.mkdir(outputDir, {
										recursive: true,
									});
									const publicOutputDir =
										path.dirname(publicOutputFilePath);
									await fs.mkdir(publicOutputDir, {
										recursive: true,
									});

									await img.toFile(outputFilePath);
									await img.toFile(publicOutputFilePath);

									// Remove the temporary file
									await fs.unlink(tempFilePath);

									cacheManager.set(pathname, {
										title: title!,
										imageHash: generateHash(
											imageFileData.buffer
										),
										timestamp: Date.now(),
									});

									progressBar.update(
										chalk.colorize(
											chalk.green,
											`Generated: ${pathname}${pageConfig.output?.filename}`
										)
									);
								} catch (e) {
									progressBar.interrupt(
										chalk.colorize(
											chalk.yellow,
											`Generation failed: ${pathname}${pageConfig.output?.filename}, copying default image: ${e}`
										)
									);
									try {
										const img = sharp(
											pageConfig.background!.path!
										).png({
											quality:
												pageConfig?.output?.quality ||
												80,
										});
										await img.toFile(outputFilePath);
										await img.toFile(publicOutputFilePath);
									} catch (e) {
										progressBar.interrupt(
											chalk.colorize(
												chalk.red,
												`Failed to copy default image ${pathname}: ${e}`
											)
										);
									}
									progressBar.update(
										chalk.colorize(
											chalk.green,
											`Finished: ${pathname}`
										)
									);
								}
							} catch (e) {
								progressBar.interrupt(
									chalk.colorize(
										chalk.red,
										`Generation failed ${pathname}: ${e}`
									)
								);
							}
						})
					);
				}
				logger.info(`Generation Complete!`);
				await cacheManager.save();
				logger.debug(`Cache Saved!`);
			},
		},
	};
}
