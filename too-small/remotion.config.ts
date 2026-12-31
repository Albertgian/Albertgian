import {Config} from '@remotion/cli/config';

// Software WebGL (SwiftShader via ANGLE) works in headless/cloud machines without a GPU.
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setConcurrency(4);
Config.setDelayRenderTimeoutInMilliseconds(120000);
// Use the pre-installed headless shell if Remotion cannot download its own.
if (process.env.REMOTION_BROWSER) {
	Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
}
