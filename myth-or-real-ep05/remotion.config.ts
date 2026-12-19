import {Config} from '@remotion/cli/config';
// Software WebGL (SwiftShader via ANGLE): renders on machines without a GPU.
// On a machine with a GPU you can switch to 'angle' or 'egl' for speed.
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as any) || 'swangle');
Config.setVideoImageFormat('png');
Config.setConcurrency(Number(process.env.REMOTION_CONCURRENCY || 4));
Config.setDelayRenderTimeoutInMilliseconds(180000);
if (process.env.REMOTION_BROWSER) Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
