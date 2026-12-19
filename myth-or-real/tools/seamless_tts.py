"""Exact-text Tagalog TTS with Meta SeamlessM4T v2 (open model, CC-BY-NC 4.0, runs locally on CPU).

SeamlessM4T normally "translates" Tagalog text to Tagalog before speaking, and that step rewords
lines (e.g. "nakakalinaw" -> "nakakalayas"). Here the text decoder is forced, token by token,
to emit exactly the script text, so the speech follows the script word for word.
`speaker_id` (0-199) picks one of the vocoder's voices."""
import numpy as np, torch
from transformers import AutoProcessor, SeamlessM4Tv2ForTextToSpeech

_P = _M = None


def load():
    global _P, _M
    if _M is None:
        torch.set_num_threads(4)
        _P = AutoProcessor.from_pretrained("facebook/seamless-m4t-v2-large")
        _M = SeamlessM4Tv2ForTextToSpeech.from_pretrained("facebook/seamless-m4t-v2-large").eval()
    return _P, _M


def sample_rate():
    return load()[1].config.sampling_rate  # 16000


def spoken_text(text):
    """What the forced decoder will say (round trip through the tokenizer)."""
    p, _ = load()
    ids = p(text=text, src_lang="tgl", return_tensors="pt")["input_ids"][0]
    return p.decode(ids[1:-1], skip_special_tokens=True)


def say(text, speaker_id, seed=0):
    p, m = load()
    inp = p(text=text, src_lang="tgl", return_tensors="pt")
    target = inp["input_ids"][0][1:-1].tolist()  # drop the source-language token and EOS
    eos = m.generation_config.eos_token_id
    head = None

    def allow(batch_id, ids):
        nonlocal head
        if head is None:
            head = len(ids)  # decoder start + target-language token
        k = len(ids) - head
        return [target[k]] if k < len(target) else [eos]

    torch.manual_seed(seed)
    with torch.no_grad():
        out = m.generate(**inp, tgt_lang="tgl", speaker_id=int(speaker_id),
                         text_prefix_allowed_tokens_fn=allow, text_num_beams=1,
                         return_intermediate_token_ids=True)
    said = p.decode(out.sequences[0], skip_special_tokens=True)
    w = out.waveform[0].cpu().numpy().squeeze()
    L = out.waveform_lengths
    n = int(L.reshape(-1)[0]) if L is not None else len(w)
    return w[:n].astype(np.float32), said


if __name__ == "__main__":
    import sys
    w, said = say(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 4)
    print(said, len(w) / sample_rate())
