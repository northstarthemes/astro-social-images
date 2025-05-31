import type { PageConfig } from '../types';
import { readImageFile } from './files';
import path from 'path';
import type { SatoriNode } from 'satori';

export const render = async (
	title: string,
	bgImage: string,
	pageConfig: PageConfig
): Promise<SatoriNode> => {
	let logoDataUri: string | null = null;
	// Read logo file
	if (pageConfig.logo?.path && pageConfig.logo?.filename) {
		const logoFileData = await readImageFile(
			path.join(pageConfig.logo?.path, pageConfig.logo?.filename)
		);
		if (logoFileData.success) {
			logoDataUri = `data:image/${logoFileData.type};base64,${logoFileData.buffer.toString('base64')}`;
		}
	}

	if (pageConfig.customRender) {
		return pageConfig.customRender(title, bgImage, logoDataUri, pageConfig);
	} else {
		return {
			type: 'div',
			height: pageConfig.output?.height || 630,
			width: pageConfig.output?.width || 1200,
			left: 0,
			top: 0,
			props: {
				style: {
					position: 'relative', // Ensure the element is positioned relatively for pseudo-element positioning
					height: '100%',
					width: '100%',
					display: 'flex',
					flexDirection: 'column',
					backgroundColor: pageConfig.background?.color || '#161618',
					color: pageConfig.title?.color || '#FFFFFF',
					fontFamily: pageConfig.title?.font,
					fontSize: pageConfig.title?.size || 24,
					alignItems: 'center',
					overflow: 'hidden', // Hide overflow if any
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
				].filter(Boolean), // Filter out null children
			},
		};
	}
};
