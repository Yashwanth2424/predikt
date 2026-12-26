import { adviseInBackground, type Advice, type Situation } from './advisor';

export interface AdviceRequest {
  id: number;
  situation: Situation | null;
}

export interface AdviceReply {
  id: number;
  advice: Advice;
}

let stop: (() => void) | undefined;

addEventListener('message', ({ data }: MessageEvent<AdviceRequest>) => {
  stop?.();
  stop =
    data.situation === null
      ? undefined
      : adviseInBackground(data.situation, (advice) => {
          const reply: AdviceReply = { id: data.id, advice };
          postMessage(reply);
        });
});
