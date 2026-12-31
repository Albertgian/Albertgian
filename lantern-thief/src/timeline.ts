/** The two cuts: the full story in landscape, and the teaser in portrait. */
import story from './Story.json';
import short from './Short.json';

export const SPECS = {
	Story: {width: 1920, height: 1080, duration: Math.ceil(story.duration + 6), lines: story.lines},
	Short: {width: 1080, height: 1920, duration: Math.ceil(short.duration + 3), lines: short.lines},
};
