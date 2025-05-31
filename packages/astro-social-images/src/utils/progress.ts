import { chalk } from './chalk';

export type ProgressBar = {
	update: (message: string) => void;
	interrupt: (text: string) => void;
};

export const createProgressBar = (
	total: number,
	verbose: boolean | undefined
): ProgressBar => {
	let current = 0;
	const barWidth = 40;
	let lastMessage = '';

	return {
		update(message: string) {
			current = Math.min(Math.max(current + 1, 0), total);
			const percentage = Math.round((current / total) * 100);
			const filled = Math.max(
				0,
				Math.min(Math.round((current / total) * barWidth), barWidth)
			);
			const empty = Math.max(0, barWidth - filled);
			const bar = '█'.repeat(filled) + '░'.repeat(empty);
			lastMessage = message;

			const progressText = `${chalk.colorize(chalk.blue, bar)} | ${percentage}% | ${message}`;

			if (verbose) {
				console.log(progressText);
			} else {
				process.stdout.clearLine(0);
				process.stdout.cursorTo(0);
				process.stdout.write(progressText);
			}
		},

		interrupt(text: string) {
			if (verbose) {
				console.log(text);
			} else {
				process.stdout.clearLine(0);
				process.stdout.cursorTo(0);

				console.log(text);

				if (current < total) {
					this.update(lastMessage);
				}
			}
		},
	};
};
