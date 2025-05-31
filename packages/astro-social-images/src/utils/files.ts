import fs from 'fs/promises';
import path from 'path';

export async function writeFile(
	filePath: string,
	content: string | Buffer
): Promise<{ success: boolean; message: string }> {
	try {
		const dirPath = path.dirname(filePath);
		await fs.mkdir(dirPath, { recursive: true });
		await fs.writeFile(filePath, content);
		return { success: true, message: 'File written successfully' };
	} catch (error) {
		return {
			success: false,
			message: `Failed to write file: ${error}`,
		};
	}
}

export async function readImageFile(
	basePath: string
): Promise<
	| { success: true; buffer: Buffer; type: 'jpeg' | 'png' }
	| { success: false; message: string }
> {
	if (!basePath) {
		return {
			success: false,
			message: `No base path provided for image file`,
		};
	}

	const jpgPath = `${basePath}.jpg`;
	const jpegPath = `${basePath}.jpeg`;
	const pngPath = `${basePath}.png`;

	try {
		if (
			await fs
				.access(jpgPath)
				.then(() => true)
				.catch(() => false)
		) {
			return {
				success: true,
				buffer: await fs.readFile(jpgPath),
				type: 'jpeg',
			};
		} else if (
			await fs
				.access(jpegPath)
				.then(() => true)
				.catch(() => false)
		) {
			return {
				success: true,
				buffer: await fs.readFile(jpegPath),
				type: 'jpeg',
			};
		} else if (
			await fs
				.access(pngPath)
				.then(() => true)
				.catch(() => false)
		) {
			return {
				success: true,
				buffer: await fs.readFile(pngPath),
				type: 'png',
			};
		}
		return {
			success: false,
			message: `No image found at paths: ${basePath}`,
		};
	} catch (error) {
		return {
			success: false,
			message: `Failed to read image file: ${error}`,
		};
	}
}

export const loadFiles = async <T>(
	files: (string | undefined)[],
	fileType?: 'utf-8'
): Promise<{ success: boolean; data?: T; message?: string }[]> => {
	const filePromises = files.map(async (file) => {
		if (!file) return { success: false, message: 'File not found' };
		try {
			return {
				success: true,
				data: (await fs.readFile(file, fileType)) as T,
			};
		} catch (error) {
			return {
				success: false,
				message: `Failed to load file: ${file}: ${error}`,
			};
		}
	});
	return await Promise.all(filePromises);
};
